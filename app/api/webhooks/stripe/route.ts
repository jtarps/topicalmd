import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { getStripe } from "@/lib/stripe"
import { getSupabaseAdmin, isSupabaseConfigured, type OrderItemRow, type OrderRow } from "@/lib/supabase-admin"
import { sendFulfillmentAlert, sendOrderConfirmation } from "@/lib/email"
import { sendSupplierPO, suppliersNeedingPO } from "@/lib/supplier-po"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Stripe → order record → emails.
 * Idempotent: a session that already produced an order is ignored.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) return NextResponse.json({ error: "STRIPE_WEBHOOK_SECRET not set" }, { status: 503 })

  const sig = req.headers.get("stripe-signature")
  const raw = await req.text()
  const stripe = getStripe()

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(raw, sig || "", secret)
  } catch (err: any) {
    console.error("Stripe signature verification failed:", err?.message)
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  }

  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return NextResponse.json({ received: true, ignored: event.type })
  }

  const sessionLite = event.data.object as Stripe.Checkout.Session
  if (sessionLite.payment_status !== "paid") {
    return NextResponse.json({ received: true, pending: true })
  }

  if (!isSupabaseConfigured()) {
    console.error("Supabase not configured; order %s not recorded", sessionLite.id)
    return NextResponse.json({ error: "Order store not configured" }, { status: 503 })
  }

  const supabase = getSupabaseAdmin()

  // Idempotency on event id and on session id
  const { error: evErr } = await supabase.from("stripe_events").insert({ id: event.id, type: event.type, payload: event as any })
  if (evErr && (evErr as any).code === "23505") {
    return NextResponse.json({ received: true, duplicate: true })
  }
  const { data: existing } = await supabase.from("orders").select("id").eq("stripe_session_id", sessionLite.id).maybeSingle()
  if (existing) return NextResponse.json({ received: true, duplicate: true })

  const session = await stripe.checkout.sessions.retrieve(sessionLite.id, {
    expand: ["line_items.data.price.product", "payment_intent"],
  })

  const shipping: any = (session as any).collected_information?.shipping_details ?? (session as any).shipping_details ?? null
  const customer = session.customer_details

  const order: Omit<OrderRow, "id" | "order_number" | "created_at" | "updated_at"> = {
    status: "paid",
    stripe_session_id: session.id,
    stripe_payment_intent: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null,
    customer_email: customer?.email || session.customer_email || "unknown@unknown",
    customer_name: shipping?.name || customer?.name || null,
    customer_phone: customer?.phone || shipping?.phone || null,
    shipping_address: shipping?.address || null,
    subtotal_cents: session.amount_subtotal ?? 0,
    shipping_cents: session.total_details?.amount_shipping ?? 0,
    tax_cents: session.total_details?.amount_tax ?? 0,
    total_cents: session.amount_total ?? 0,
    currency: session.currency || "cad",
    supplier_order_ref: null,
    supplier_ordered_at: null,
    supplier_cost_cents: null,
    carrier: null,
    tracking_number: null,
    shipped_at: null,
    notes: null,
  }

  const items: Omit<OrderItemRow, "id" | "order_id">[] = (session.line_items?.data || []).map((li) => {
    const product = li.price?.product as Stripe.Product | undefined
    const md = (product?.metadata || {}) as Record<string, string>
    return {
      product_id: md.productId || product?.id || "unknown",
      sku: md.sku || null,
      name: li.description || product?.name || "Item",
      quantity: li.quantity || 1,
      unit_price_cents: li.price?.unit_amount ?? Math.round((li.amount_subtotal || 0) / (li.quantity || 1)),
      supplier: md.supplier || null,
      supplier_sku: md.supplierSku || null,
      supplier_url: md.supplierUrl || null,
      supplier_cost_cents: md.supplierCostCents ? Number(md.supplierCostCents) : null,
    }
  })
  order.supplier_cost_cents = items.reduce((n, i) => n + (i.supplier_cost_cents || 0) * i.quantity, 0) || null

  const { data: inserted, error: orderErr } = await supabase.from("orders").insert(order).select("*").single()
  if (orderErr || !inserted) {
    console.error("Failed to insert order:", orderErr)
    return NextResponse.json({ error: "Failed to record order" }, { status: 500 })
  }

  const { data: insertedItems, error: itemsErr } = await supabase
    .from("order_items")
    .insert(items.map((i) => ({ ...i, order_id: inserted.id })))
    .select("*")
  if (itemsErr) console.error("Failed to insert order items:", itemsErr)

  const fullItems = (insertedItems || []) as OrderItemRow[]
  let orderRow = inserted as OrderRow

  // Optionally email the purchase order straight to the supplier contact (e.g. Dylon at Vitality Depot)
  const poResults: Array<{ supplier: string; to?: string; error?: string }> = []
  if (process.env.SUPPLIER_PO_AUTOSEND === "true") {
    for (const supplier of suppliersNeedingPO(fullItems)) {
      try {
        const sent = await sendSupplierPO(orderRow, fullItems, supplier)
        poResults.push({ supplier, to: sent.to })
        const { data: updated } = await supabase
          .from("orders")
          .update({ supplier_po_sent_at: new Date().toISOString(), supplier_po_to: sent.to, supplier_po_message_id: sent.id || null })
          .eq("id", orderRow.id)
          .select("*")
          .single()
        if (updated) orderRow = updated as OrderRow
      } catch (err: any) {
        console.error("Supplier PO email failed for %s: %s", supplier, err?.message || err)
        poResults.push({ supplier, error: err?.message || String(err) })
      }
    }
  }

  await Promise.allSettled([sendOrderConfirmation(orderRow, fullItems), sendFulfillmentAlert(orderRow, fullItems, poResults)])

  return NextResponse.json({ received: true, orderId: inserted.id, supplierPO: poResults })
}

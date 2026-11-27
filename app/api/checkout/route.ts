import { NextResponse } from "next/server"
import { getStripe, isStripeConfigured } from "@/lib/stripe"
import { getProductsForCheckout } from "@/lib/sanity"
import { STORE, shippingFor, toCents } from "@/lib/store-config"
import { productImageUrl } from "@/lib/product-image"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type CartLine = { productId: string; quantity: number }

function siteUrl(req: Request): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")
  const url = new URL(req.url)
  return `${url.protocol}//${url.host}`
}

/**
 * Creates a Stripe Checkout Session from the cart.
 * Prices come from Sanity, never from the client. Ships to Canada only.
 */
export async function POST(req: Request) {
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Checkout is not configured yet. Please try again later." }, { status: 503 })
  }

  let lines: CartLine[]
  try {
    const body = await req.json()
    lines = Array.isArray(body?.items) ? body.items : []
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }

  lines = lines
    .filter((l) => typeof l?.productId === "string" && Number.isFinite(l?.quantity))
    .map((l) => ({ productId: l.productId, quantity: Math.max(1, Math.min(10, Math.floor(l.quantity))) }))
  if (!lines.length) return NextResponse.json({ error: "Your cart is empty" }, { status: 400 })

  const products = await getProductsForCheckout(lines.map((l) => l.productId))
  const byId = new Map<string, any>(products.map((p: any) => [p._id, p]))

  const unavailable: string[] = []
  const lineItems: any[] = []
  let subtotal = 0

  for (const line of lines) {
    const p = byId.get(line.productId)
    if (!p || !p.priceCad) {
      unavailable.push(line.productId)
      continue
    }
    if (p.inStock === false) {
      unavailable.push(p.name)
      continue
    }
    subtotal += p.priceCad * line.quantity
    const image = productImageUrl(p, 600, 600)
    lineItems.push({
      quantity: line.quantity,
      price_data: {
        currency: "cad",
        unit_amount: toCents(p.priceCad),
        product_data: {
          name: p.name,
          images: image.startsWith("http") ? [image] : undefined,
          metadata: {
            productId: p._id,
            slug: p.slug || "",
            sku: p.sku || "",
            supplier: p.supplier || "",
            supplierSku: p.supplierSku || "",
            supplierUrl: p.supplierUrl || "",
            supplierCostCents: p.supplierCostCad ? String(toCents(p.supplierCostCad)) : "",
          },
        },
      },
    })
  }

  if (unavailable.length) {
    return NextResponse.json(
      { error: `Some items are no longer available: ${unavailable.join(", ")}. Please remove them and try again.` },
      { status: 409 },
    )
  }

  const shipping = shippingFor(subtotal)
  const base = siteUrl(req)
  const stripe = getStripe()

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      currency: "cad",
      shipping_address_collection: { allowed_countries: [...STORE.shipsTo] },
      phone_number_collection: { enabled: true },
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            display_name: shipping === 0 ? "Free shipping" : "Standard shipping",
            fixed_amount: { amount: toCents(shipping), currency: "cad" },
            delivery_estimate: {
              minimum: { unit: "business_day", value: 3 },
              maximum: { unit: "business_day", value: 7 },
            },
          },
        },
      ],
      automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === "true" },
      allow_promotion_codes: true,
      customer_creation: "if_required",
      billing_address_collection: "auto",
      success_url: `${base}/order/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/cart`,
      metadata: {
        source: "topicalmd-web",
        items: lines.map((l) => `${l.productId}:${l.quantity}`).join(","),
      },
    })
    return NextResponse.json({ url: session.url })
  } catch (err: any) {
    console.error("Stripe checkout session error:", err?.message || err)
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 502 })
  }
}

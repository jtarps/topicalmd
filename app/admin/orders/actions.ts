"use server"

import { revalidatePath } from "next/cache"
import { getSupabaseAdmin, type OrderItemRow, type OrderRow } from "@/lib/supabase-admin"
import { sendShippingNotification } from "@/lib/email"
import { sendSupplierPO, suppliersNeedingPO } from "@/lib/supplier-po"

async function loadOrder(orderId: string): Promise<{ order: OrderRow; items: OrderItemRow[] }> {
  const supabase = getSupabaseAdmin()
  const { data: order, error } = await supabase.from("orders").select("*").eq("id", orderId).single()
  if (error || !order) throw new Error("Order not found")
  const { data: items } = await supabase.from("order_items").select("*").eq("order_id", orderId)
  return { order: order as OrderRow, items: (items || []) as OrderItemRow[] }
}

export async function markOrderedWithSupplier(formData: FormData) {
  const orderId = String(formData.get("orderId") || "")
  const ref = String(formData.get("supplierOrderRef") || "").trim()
  const costRaw = String(formData.get("supplierCost") || "").trim()
  if (!orderId) return
  const supabase = getSupabaseAdmin()
  const update: Partial<OrderRow> = {
    status: "ordered_with_supplier",
    supplier_order_ref: ref || null,
    supplier_ordered_at: new Date().toISOString(),
  }
  if (costRaw) update.supplier_cost_cents = Math.round(Number(costRaw) * 100)
  await supabase.from("orders").update(update).eq("id", orderId)
  revalidatePath("/admin/orders")
}

export async function markShipped(formData: FormData) {
  const orderId = String(formData.get("orderId") || "")
  const carrier = String(formData.get("carrier") || "").trim()
  const tracking = String(formData.get("trackingNumber") || "").trim()
  if (!orderId) return
  const supabase = getSupabaseAdmin()
  await supabase
    .from("orders")
    .update({ status: "shipped", carrier: carrier || null, tracking_number: tracking || null, shipped_at: new Date().toISOString() })
    .eq("id", orderId)
  try {
    const { order, items } = await loadOrder(orderId)
    await sendShippingNotification(order, items)
  } catch (err) {
    console.error("Shipping notification failed:", err)
  }
  revalidatePath("/admin/orders")
}

export async function setStatus(formData: FormData) {
  const orderId = String(formData.get("orderId") || "")
  const status = String(formData.get("status") || "") as OrderRow["status"]
  const allowed: OrderRow["status"][] = ["paid", "ordered_with_supplier", "shipped", "delivered", "cancelled", "refunded", "problem"]
  if (!orderId || !allowed.includes(status)) return
  const supabase = getSupabaseAdmin()
  await supabase.from("orders").update({ status }).eq("id", orderId)
  revalidatePath("/admin/orders")
}

export async function saveNotes(formData: FormData) {
  const orderId = String(formData.get("orderId") || "")
  const notes = String(formData.get("notes") || "")
  if (!orderId) return
  const supabase = getSupabaseAdmin()
  await supabase.from("orders").update({ notes }).eq("id", orderId)
  revalidatePath("/admin/orders")
}

export async function emailSupplierPO(formData: FormData) {
  const orderId = String(formData.get("orderId") || "")
  const supplier = String(formData.get("supplier") || "")
  if (!orderId) return
  const supabase = getSupabaseAdmin()
  const { order, items } = await loadOrder(orderId)
  const targets = supplier ? [supplier] : suppliersNeedingPO(items)
  for (const key of targets) {
    try {
      const sent = await sendSupplierPO(order, items, key)
      await supabase
        .from("orders")
        .update({ supplier_po_sent_at: new Date().toISOString(), supplier_po_to: sent.to, supplier_po_message_id: sent.id || null })
        .eq("id", orderId)
    } catch (err) {
      console.error("PO email failed:", err)
      await supabase.from("orders").update({ notes: `${order.notes ? order.notes + "\n" : ""}PO email to ${key} failed: ${(err as Error).message}` }).eq("id", orderId)
    }
  }
  revalidatePath("/admin/orders")
}

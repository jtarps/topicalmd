import "server-only"
import { Resend } from "resend"
import contacts from "@/data/suppliers/contacts.json"
import { formatCad } from "@/lib/store-config"
import type { OrderItemRow, OrderRow } from "@/lib/supabase-admin"

export type SupplierContact = {
  contact_name: string
  to: string
  account_name?: string
  subject_prefix?: string
  instructions?: string[]
  free_shipping_threshold_cad?: number
}

const CONTACTS = contacts as unknown as Record<string, SupplierContact | null>
const SIGNATURE = process.env.PO_SIGNATURE_NAME || "Jaydee"

export function supplierContact(supplierKey: string | null | undefined): SupplierContact | null {
  if (!supplierKey) return null
  const c = CONTACTS[supplierKey]
  return c && c.to ? c : null
}

export function suppliersNeedingPO(items: OrderItemRow[]): string[] {
  const keys = new Set<string>()
  for (const it of items) if (it.supplier && supplierContact(it.supplier)) keys.add(it.supplier)
  return [...keys]
}

function addressLines(order: OrderRow): string[] {
  const a = order.shipping_address || {}
  const lines = [
    order.customer_name || "",
    a.line1 || "",
    a.line2 || "",
    [a.city, a.state].filter(Boolean).join(", "),
    [a.postal_code, a.country === "CA" ? "Canada" : a.country].filter(Boolean).join(", "),
  ].filter((l) => l && l.trim())
  if (order.customer_phone) lines.push(order.customer_phone)
  return lines
}

/**
 * Builds the purchase-order email in the same shape as the ones historically sent by hand:
 * greeting, customer shipping block, numbered item list with supplier links, standing instructions.
 */
export function buildSupplierPO(order: OrderRow, items: OrderItemRow[], supplierKey: string) {
  const c = supplierContact(supplierKey)
  if (!c) throw new Error(`No contact configured for supplier ${supplierKey}`)
  const mine = items.filter((i) => i.supplier === supplierKey)
  const subtotal = mine.reduce((n, i) => n + (i.supplier_cost_cents || 0) * i.quantity, 0) / 100

  const itemLines = mine.map((i, idx) => {
    const sku = i.supplier_sku ? ` (SKU ${i.supplier_sku})` : ""
    const link = i.supplier_url ? `\n   ${i.supplier_url}` : ""
    return `${idx + 1}. ${i.quantity} x ${i.name}${sku}${link}`
  })

  const notes = [...(c.instructions || [])]
  if (c.free_shipping_threshold_cad && subtotal > 0 && subtotal < c.free_shipping_threshold_cad) {
    notes.push(`This order is under the ${formatCad(c.free_shipping_threshold_cad)} free-shipping threshold; please add standard shipping to the invoice.`)
  }

  const text = [
    `Hi ${c.contact_name},`,
    ``,
    `Here is a new order for ${c.account_name || "our account"} (our ref #${order.order_number}).`,
    ``,
    `Customer shipping information:`,
    ``,
    ...addressLines(order),
    ``,
    `Items:`,
    ...itemLines,
    ``,
    ...notes.map((n) => `- ${n}`),
    ``,
    `Thank you,`,
    SIGNATURE,
  ].join("\n")

  const esc = (s: string) => s.replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch] as string)
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;white-space:pre-wrap">${esc(text).replace(
    /(https?:\/\/\S+)/g,
    '<a href="$1">$1</a>',
  )}</div>`

  const subject = `${c.subject_prefix || "New Order"} - #${order.order_number}`
  return { to: c.to, subject, text, html, contact: c }
}

export async function sendSupplierPO(order: OrderRow, items: OrderItemRow[], supplierKey: string): Promise<{ to: string; id?: string }> {
  const key = process.env.RESEND_API_KEY
  if (!key) throw new Error("RESEND_API_KEY is not set")
  const from = process.env.ORDER_FROM_EMAIL || "TopicalMD Orders <orders@topicalmd.com>"
  const replyTo = process.env.PO_REPLY_TO || process.env.FULFILLMENT_EMAIL
  const cc = process.env.FULFILLMENT_EMAIL ? [process.env.FULFILLMENT_EMAIL] : undefined
  const po = buildSupplierPO(order, items, supplierKey)
  const resend = new Resend(key)
  const { data, error } = await resend.emails.send({
    from,
    to: po.to,
    cc,
    replyTo,
    subject: po.subject,
    text: po.text,
    html: po.html,
  })
  if (error) throw new Error(error.message)
  return { to: po.to, id: data?.id }
}

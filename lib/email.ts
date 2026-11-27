import "server-only"
import { Resend } from "resend"
import { STORE, formatCad } from "@/lib/store-config"
import type { OrderItemRow, OrderRow } from "@/lib/supabase-admin"

function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY
  if (!key) return null
  return new Resend(key)
}

const FROM = process.env.ORDER_FROM_EMAIL || "TopicalMD Orders <orders@topicalmd.com>"
const FULFILLMENT_TO = process.env.FULFILLMENT_EMAIL

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string)
}

function addressHtml(addr: Record<string, any> | null | undefined, name?: string | null): string {
  if (!addr) return ""
  const lines = [name, addr.line1, addr.line2, [addr.city, addr.state, addr.postal_code].filter(Boolean).join(", "), addr.country]
    .filter(Boolean)
    .map((l) => escapeHtml(String(l)))
  return lines.join("<br/>")
}

function itemsTable(items: OrderItemRow[], includeSupplier = false): string {
  const rows = items
    .map(
      (i) => `<tr>
        <td style="padding:6px 8px;border-bottom:1px solid #eee">${escapeHtml(i.name)}${i.sku ? `<br/><span style="color:#777;font-size:12px">SKU ${escapeHtml(i.sku)}</span>` : ""}
        ${includeSupplier && i.supplier ? `<br/><span style="color:#777;font-size:12px">Supplier: ${escapeHtml(i.supplier)} ${i.supplier_sku ? `· ${escapeHtml(i.supplier_sku)}` : ""} ${i.supplier_url ? `· <a href="${escapeHtml(i.supplier_url)}">order link</a>` : ""}</span>` : ""}</td>
        <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:center">${i.quantity}</td>
        <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right">${formatCad((i.unit_price_cents * i.quantity) / 100)}</td>
      </tr>`,
    )
    .join("")
  return `<table style="width:100%;border-collapse:collapse;font-size:14px">
    <thead><tr><th align="left" style="padding:6px 8px">Item</th><th style="padding:6px 8px">Qty</th><th align="right" style="padding:6px 8px">Total</th></tr></thead>
    <tbody>${rows}</tbody></table>`
}

function totals(order: OrderRow): string {
  return `<table style="font-size:14px;margin-top:12px;margin-left:auto">
    <tr><td style="padding:2px 8px">Subtotal</td><td align="right" style="padding:2px 8px">${formatCad(order.subtotal_cents / 100)}</td></tr>
    <tr><td style="padding:2px 8px">Shipping</td><td align="right" style="padding:2px 8px">${order.shipping_cents ? formatCad(order.shipping_cents / 100) : "Free"}</td></tr>
    ${order.tax_cents ? `<tr><td style="padding:2px 8px">Tax</td><td align="right" style="padding:2px 8px">${formatCad(order.tax_cents / 100)}</td></tr>` : ""}
    <tr><td style="padding:2px 8px;font-weight:bold">Total</td><td align="right" style="padding:2px 8px;font-weight:bold">${formatCad(order.total_cents / 100)} ${order.currency.toUpperCase()}</td></tr>
  </table>`
}

function poStatusHtml(poResults: Array<{ supplier: string; to?: string; error?: string }>): string {
  if (!poResults.length) return ""
  return poResults
    .map((r) =>
      r.to
        ? `<p style="background:#ecfdf5;border-left:4px solid #10b981;padding:8px 12px">Purchase order emailed to <strong>${escapeHtml(r.to)}</strong> (${escapeHtml(r.supplier)}).</p>`
        : `<p style="background:#fef2f2;border-left:4px solid #ef4444;padding:8px 12px">Purchase order to ${escapeHtml(r.supplier)} FAILED: ${escapeHtml(r.error || "unknown error")}. Please order manually.</p>`,
    )
    .join("")
}

function wrap(title: string, body: string): string {
  return `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#222">
    <h2 style="color:#1d4ed8">${escapeHtml(title)}</h2>
    ${body}
    <p style="margin-top:24px;font-size:12px;color:#777">${escapeHtml(STORE.name)} · ${escapeHtml(STORE.supportEmail)}</p>
  </div>`
}

export async function sendOrderConfirmation(order: OrderRow, items: OrderItemRow[]): Promise<void> {
  const resend = getResend()
  if (!resend) {
    console.warn("RESEND_API_KEY not set; skipping order confirmation email")
    return
  }
  const html = wrap(
    `Thanks for your order #${order.order_number}`,
    `<p>Hi ${escapeHtml(order.customer_name || "there")}, we've received your order and will ship it within ${STORE.handlingDays}. Delivery is typically ${STORE.deliveryEstimate}.</p>
     ${itemsTable(items)}
     ${totals(order)}
     <h3 style="margin-top:20px">Shipping to</h3><p>${addressHtml(order.shipping_address, order.customer_name)}</p>
     <p>We'll email you a tracking number as soon as your parcel is on its way. Questions? Reply to this email.</p>`,
  )
  await resend.emails.send({
    from: FROM,
    to: order.customer_email,
    subject: `Your TopicalMD order #${order.order_number} is confirmed`,
    html,
  })
}

export async function sendFulfillmentAlert(
  order: OrderRow,
  items: OrderItemRow[],
  poResults: Array<{ supplier: string; to?: string; error?: string }> = [],
): Promise<void> {
  const resend = getResend()
  if (!resend || !FULFILLMENT_TO) {
    console.warn("RESEND_API_KEY or FULFILLMENT_EMAIL not set; skipping fulfillment alert")
    return
  }
  const cost = items.reduce((n, i) => n + (i.supplier_cost_cents || 0) * i.quantity, 0)
  const margin = order.subtotal_cents - cost
  const html = wrap(
    `New order #${order.order_number} to place with supplier`,
    `${poStatusHtml(poResults)}
     <p><strong>Action:</strong> ${
       poResults.some((r) => r.to)
         ? `the purchase order has been emailed to the supplier. When they reply with an order number, enter it under <strong>Mark ordered</strong> in the <a href="${STORE.siteUrl}/admin/orders">admin queue</a>.`
         : `place this order with the supplier(s) below (or click <strong>Email PO</strong> in the <a href="${STORE.siteUrl}/admin/orders">admin queue</a>), shipping directly to the customer, then mark it as ordered.`
     }</p>
     ${itemsTable(items, true)}
     ${totals(order)}
     <p style="font-size:13px;color:#555">Estimated supplier cost: ${formatCad(cost / 100)} · Estimated gross margin: ${formatCad(margin / 100)}</p>
     <h3>Ship to</h3><p>${addressHtml(order.shipping_address, order.customer_name)}<br/>${escapeHtml(order.customer_email)}${order.customer_phone ? `<br/>${escapeHtml(order.customer_phone)}` : ""}</p>`,
  )
  await resend.emails.send({
    from: FROM,
    to: FULFILLMENT_TO,
    subject: `[Fulfil] Order #${order.order_number} · ${formatCad(order.total_cents / 100)}`,
    html,
  })
}

export async function sendShippingNotification(order: OrderRow, items: OrderItemRow[]): Promise<void> {
  const resend = getResend()
  if (!resend) {
    console.warn("RESEND_API_KEY not set; skipping shipping notification")
    return
  }
  const tracking = order.tracking_number
    ? `<p><strong>Carrier:</strong> ${escapeHtml(order.carrier || "")}<br/><strong>Tracking number:</strong> ${escapeHtml(order.tracking_number)}</p>`
    : ""
  const html = wrap(
    `Your order #${order.order_number} has shipped`,
    `<p>Hi ${escapeHtml(order.customer_name || "there")}, good news: your order is on its way.</p>
     ${tracking}
     ${itemsTable(items)}
     <p>Delivery is typically ${STORE.deliveryEstimate}. Reply to this email if anything looks off.</p>`,
  )
  await resend.emails.send({
    from: FROM,
    to: order.customer_email,
    subject: `Your TopicalMD order #${order.order_number} has shipped`,
    html,
  })
}

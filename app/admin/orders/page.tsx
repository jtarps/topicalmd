import type { Metadata } from "next"
import { getSupabaseAdmin, isSupabaseConfigured, type OrderItemRow, type OrderRow } from "@/lib/supabase-admin"
import { formatCad } from "@/lib/store-config"
import { emailSupplierPO, markOrderedWithSupplier, markShipped, saveNotes, setStatus } from "./actions"
import { suppliersNeedingPO } from "@/lib/supplier-po"

export const metadata: Metadata = { title: "Orders · Admin", robots: { index: false, follow: false } }
export const dynamic = "force-dynamic"

const STATUS_LABEL: Record<OrderRow["status"], string> = {
  paid: "Paid · needs supplier order",
  ordered_with_supplier: "Ordered with supplier · awaiting tracking",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  problem: "Problem",
}

const STATUS_COLOR: Record<OrderRow["status"], string> = {
  paid: "bg-amber-100 text-amber-800",
  ordered_with_supplier: "bg-blue-100 text-blue-800",
  shipped: "bg-green-100 text-green-800",
  delivered: "bg-gray-100 text-gray-700",
  cancelled: "bg-gray-100 text-gray-500",
  refunded: "bg-gray-100 text-gray-500",
  problem: "bg-red-100 text-red-800",
}

function address(a: Record<string, any> | null) {
  if (!a) return "—"
  return [a.line1, a.line2, [a.city, a.state, a.postal_code].filter(Boolean).join(" "), a.country].filter(Boolean).join(", ")
}

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view = "open" } = await searchParams

  if (!isSupabaseConfigured()) {
    return (
      <div className="container mx-auto px-4 py-12">
        <h1 className="text-2xl font-bold mb-4">Orders</h1>
        <p className="medical-warning">Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.</p>
      </div>
    )
  }

  const supabase = getSupabaseAdmin()
  let query = supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(200)
  if (view === "open") query = query.in("status", ["paid", "ordered_with_supplier", "problem"])
  const { data: orders, error } = await query
  const orderIds = (orders || []).map((o) => o.id)
  const { data: items } = orderIds.length
    ? await supabase.from("order_items").select("*").in("order_id", orderIds)
    : { data: [] as OrderItemRow[] }
  const itemsByOrder = new Map<string, OrderItemRow[]>()
  for (const it of (items || []) as OrderItemRow[]) {
    itemsByOrder.set(it.order_id, [...(itemsByOrder.get(it.order_id) || []), it])
  }

  const open = (orders || []).filter((o) => o.status === "paid").length

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">Order queue</h1>
          <p className="text-sm text-gray-600">{open} order{open === 1 ? "" : "s"} waiting to be placed with a supplier.</p>
        </div>
        <nav className="flex gap-2 text-sm">
          <a href="/admin/orders?view=open" className={`px-3 py-1.5 rounded border ${view === "open" ? "bg-primary text-white" : "bg-white"}`}>
            Open
          </a>
          <a href="/admin/orders?view=all" className={`px-3 py-1.5 rounded border ${view === "all" ? "bg-primary text-white" : "bg-white"}`}>
            All
          </a>
        </nav>
      </div>

      {error && <p className="medical-danger mb-6">Could not load orders: {error.message}</p>}
      {!orders?.length && <p className="text-gray-600">Nothing here. 🎉</p>}

      <div className="space-y-6">
        {(orders as OrderRow[] | null)?.map((o) => {
          const its = itemsByOrder.get(o.id) || []
          const cost = its.reduce((n, i) => n + (i.supplier_cost_cents || 0) * i.quantity, 0)
          return (
            <article key={o.id} className="medical-card p-5">
              <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">
                    Order #{o.order_number}{" "}
                    <span className={`ml-2 align-middle text-xs px-2 py-0.5 rounded-full ${STATUS_COLOR[o.status]}`}>{STATUS_LABEL[o.status]}</span>
                  </h2>
                  <p className="text-sm text-gray-600">
                    {new Date(o.created_at).toLocaleString("en-CA")} · {o.customer_name || "—"} · {o.customer_email}
                    {o.customer_phone ? ` · ${o.customer_phone}` : ""}
                  </p>
                  <p className="text-sm text-gray-700 mt-1">Ship to: {address(o.shipping_address)}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold">{formatCad(o.total_cents / 100)}</p>
                  <p className="text-gray-500">
                    items {formatCad(o.subtotal_cents / 100)} · ship {formatCad(o.shipping_cents / 100)}
                    {o.tax_cents ? ` · tax ${formatCad(o.tax_cents / 100)}` : ""}
                  </p>
                  {cost > 0 && <p className="text-gray-500">est. cost {formatCad(cost / 100)} · margin {formatCad((o.subtotal_cents - cost) / 100)}</p>}
                </div>
              </header>

              <table className="w-full text-sm mt-4">
                <thead>
                  <tr className="text-left text-gray-500 border-b">
                    <th className="py-1">Item</th>
                    <th className="py-1">Supplier</th>
                    <th className="py-1 text-center">Qty</th>
                    <th className="py-1 text-right">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {its.map((i) => (
                    <tr key={i.id} className="border-b last:border-0">
                      <td className="py-1.5">
                        {i.name}
                        {i.sku && <span className="text-gray-400"> · {i.sku}</span>}
                      </td>
                      <td className="py-1.5">
                        {i.supplier || "—"}
                        {i.supplier_sku && <span className="text-gray-400"> · {i.supplier_sku}</span>}
                        {i.supplier_url && (
                          <>
                            {" "}
                            <a href={i.supplier_url} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                              open
                            </a>
                          </>
                        )}
                      </td>
                      <td className="py-1.5 text-center">{i.quantity}</td>
                      <td className="py-1.5 text-right">{formatCad((i.unit_price_cents * i.quantity) / 100)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {o.status === "paid" && suppliersNeedingPO(its).length > 0 && (
                <div className="mt-4 rounded border p-3 bg-emerald-50/50 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm">
                    {o.supplier_po_sent_at ? (
                      <>
                        Purchase order emailed to <strong>{o.supplier_po_to}</strong> on {new Date(o.supplier_po_sent_at).toLocaleString("en-CA")}. Waiting for their order number.
                      </>
                    ) : (
                      <>Purchase order not sent yet.</>
                    )}
                  </p>
                  <form action={emailSupplierPO}>
                    <input type="hidden" name="orderId" value={o.id} />
                    <button className="rounded bg-emerald-600 text-white px-3 py-1.5 text-sm">
                      {o.supplier_po_sent_at ? "Re-send PO email" : `Email PO to ${suppliersNeedingPO(its).join(", ")}`}
                    </button>
                  </form>
                </div>
              )}

              <div className="grid md:grid-cols-3 gap-4 mt-5">
                {o.status === "paid" && (
                  <form action={markOrderedWithSupplier} className="space-y-2 rounded border p-3 bg-amber-50/40">
                    <input type="hidden" name="orderId" value={o.id} />
                    <p className="text-sm font-medium">1. Placed with supplier</p>
                    <input name="supplierOrderRef" placeholder="Supplier order # (optional)" className="w-full rounded border px-2 py-1 text-sm" />
                    <input name="supplierCost" placeholder="Actual cost CAD (optional)" inputMode="decimal" className="w-full rounded border px-2 py-1 text-sm" />
                    <button className="w-full rounded bg-primary text-white py-1.5 text-sm">Mark ordered</button>
                  </form>
                )}
                {(o.status === "paid" || o.status === "ordered_with_supplier") && (
                  <form action={markShipped} className="space-y-2 rounded border p-3 bg-blue-50/40">
                    <input type="hidden" name="orderId" value={o.id} />
                    <p className="text-sm font-medium">2. Shipped (emails customer)</p>
                    <input name="carrier" placeholder="Carrier (Canada Post, Purolator…)" className="w-full rounded border px-2 py-1 text-sm" />
                    <input name="trackingNumber" placeholder="Tracking number" className="w-full rounded border px-2 py-1 text-sm" />
                    <button className="w-full rounded bg-primary text-white py-1.5 text-sm">Mark shipped</button>
                  </form>
                )}
                <div className="space-y-2 rounded border p-3">
                  <form action={setStatus} className="flex gap-2 items-center">
                    <input type="hidden" name="orderId" value={o.id} />
                    <select name="status" defaultValue={o.status} className="flex-1 rounded border px-2 py-1 text-sm">
                      {Object.entries(STATUS_LABEL).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                    <button className="rounded border px-3 py-1 text-sm">Set</button>
                  </form>
                  <form action={saveNotes} className="space-y-1">
                    <input type="hidden" name="orderId" value={o.id} />
                    <textarea name="notes" defaultValue={o.notes || ""} placeholder="Internal notes" rows={2} className="w-full rounded border px-2 py-1 text-sm" />
                    <button className="rounded border px-3 py-1 text-sm">Save notes</button>
                  </form>
                  {o.supplier_order_ref && <p className="text-xs text-gray-500">Supplier ref: {o.supplier_order_ref}</p>}
                  {o.tracking_number && (
                    <p className="text-xs text-gray-500">
                      {o.carrier} {o.tracking_number}
                    </p>
                  )}
                  <p className="text-xs text-gray-400">Stripe: {o.stripe_payment_intent || o.stripe_session_id}</p>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

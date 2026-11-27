import Link from "next/link"
import type { Metadata } from "next"
import { CheckCircle } from "lucide-react"
import { getStripe, isStripeConfigured } from "@/lib/stripe"
import { formatCad, STORE } from "@/lib/store-config"
import ClearCart from "@/components/store/clear-cart"

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } }
export const dynamic = "force-dynamic"

export default async function OrderSuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams
  let summary: { email?: string | null; total?: number; items: Array<{ name: string; qty: number }> } | null = null

  if (session_id && isStripeConfigured()) {
    try {
      const session = await getStripe().checkout.sessions.retrieve(session_id, { expand: ["line_items"] })
      if (session.payment_status === "paid" || session.status === "complete") {
        summary = {
          email: session.customer_details?.email,
          total: (session.amount_total ?? 0) / 100,
          items: (session.line_items?.data || []).map((li) => ({ name: li.description || "Item", qty: li.quantity || 1 })),
        }
      }
    } catch (err) {
      console.error("Could not load checkout session:", err)
    }
  }

  return (
    <div className="container mx-auto px-4 py-16 max-w-2xl text-center">
      <ClearCart />
      <CheckCircle className="h-14 w-14 text-green-600 mx-auto mb-4" />
      <h1 className="text-3xl font-bold mb-3">Thank you, your order is confirmed</h1>
      <p className="text-gray-700">
        {summary?.email ? `A receipt is on its way to ${summary.email}. ` : "A receipt has been emailed to you. "}
        We ship within {STORE.handlingDays}, and you&apos;ll get a tracking number as soon as it leaves the warehouse.
      </p>

      {summary && (
        <div className="medical-card p-6 mt-8 text-left">
          <h2 className="font-bold mb-3">Order summary</h2>
          <ul className="space-y-1 text-sm">
            {summary.items.map((i, idx) => (
              <li key={idx} className="flex justify-between">
                <span>{i.name}</span>
                <span className="text-gray-600">× {i.qty}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t pt-3 font-semibold flex justify-between">
            <span>Total paid</span>
            <span>{formatCad(summary.total)} CAD</span>
          </p>
        </div>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="bg-primary text-white px-6 py-3 rounded-lg font-medium hover:opacity-90">
          Continue shopping
        </Link>
        <Link href="/best-for" className="border px-6 py-3 rounded-lg font-medium hover:bg-gray-50">
          Read usage guides
        </Link>
      </div>
      <p className="mt-8 text-sm text-gray-500">
        Questions about your order? Email{" "}
        <a href={`mailto:${STORE.supportEmail}`} className="underline">
          {STORE.supportEmail}
        </a>
        .
      </p>
    </div>
  )
}

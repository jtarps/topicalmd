"use client"

import { useState } from "react"
import Link from "next/link"
import { Trash2, Lock } from "lucide-react"
import { useCart } from "./cart-provider"
import { STORE, formatCad, shippingFor } from "@/lib/store-config"

export default function CartView() {
  const { items, subtotal, setQuantity, remove, hydrated } = useCart()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!hydrated) return <p className="text-gray-500">Loading your cart…</p>

  if (items.length === 0) {
    return (
      <div className="text-center py-16 bg-gray-50 rounded-lg">
        <p className="text-xl text-gray-600">Your cart is empty.</p>
        <Link href="/shop" className="inline-block mt-4 bg-primary text-white px-6 py-3 rounded-lg font-medium hover:opacity-90">
          Browse the store
        </Link>
      </div>
    )
  }

  const shipping = shippingFor(subtotal)
  const remaining = STORE.freeShippingThresholdCad - subtotal

  async function checkout() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })) }),
      })
      const data = await res.json()
      if (!res.ok || !data.url) throw new Error(data.error || "Checkout failed")
      window.location.href = data.url
    } catch (e: any) {
      setError(e.message || "Something went wrong")
      setLoading(false)
    }
  }

  return (
    <div className="grid lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-4">
        {items.map((item) => (
          <div key={item.productId} className="medical-card p-4 flex gap-4 items-center">
            <div className="h-20 w-20 flex-shrink-0 bg-white rounded border overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.imageUrl || "/placeholder.svg"} alt={item.name} className="h-full w-full object-contain p-1" />
            </div>
            <div className="flex-1">
              <Link href={`/shop/${item.slug}`} className="font-medium hover:text-primary">
                {item.name}
              </Link>
              <p className="text-sm text-gray-600">{formatCad(item.priceCad)} each</p>
            </div>
            <select
              aria-label={`Quantity for ${item.name}`}
              value={item.quantity}
              onChange={(e) => setQuantity(item.productId, Number(e.target.value))}
              className="rounded-md border border-gray-300 px-2 py-1 text-sm"
            >
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <p className="w-24 text-right font-medium">{formatCad(item.priceCad * item.quantity)}</p>
            <button type="button" onClick={() => remove(item.productId)} aria-label={`Remove ${item.name}`} className="text-gray-400 hover:text-red-600">
              <Trash2 className="h-5 w-5" />
            </button>
          </div>
        ))}
      </div>

      <aside className="medical-card p-6 h-fit">
        <h2 className="text-lg font-bold mb-4">Order summary</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatCad(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Shipping to {STORE.shipsToLabel}</dt>
            <dd>{shipping === 0 ? "Free" : formatCad(shipping)}</dd>
          </div>
          <div className="flex justify-between border-t pt-2 font-semibold text-base">
            <dt>Total before tax</dt>
            <dd>{formatCad(subtotal + shipping)} CAD</dd>
          </div>
        </dl>
        {remaining > 0 && <p className="mt-3 text-xs text-gray-600">Add {formatCad(remaining)} more for free shipping.</p>}
        <p className="mt-2 text-xs text-gray-500">Taxes, if applicable, are calculated at checkout.</p>

        <button
          type="button"
          onClick={checkout}
          disabled={loading}
          className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-md bg-primary text-white py-3 font-medium hover:bg-primary/90 disabled:opacity-60"
        >
          <Lock className="h-4 w-4" />
          {loading ? "Redirecting to secure checkout…" : "Checkout"}
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <p className="mt-3 text-xs text-gray-500 text-center">Payment handled by Stripe. We never see your card number.</p>
        <Link href="/shop" className="block mt-4 text-center text-sm text-primary hover:underline">
          Continue shopping
        </Link>
      </aside>
    </div>
  )
}

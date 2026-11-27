"use client"

import { useState } from "react"
import { Truck, ShieldCheck, Clock } from "lucide-react"
import Price from "./price"
import AddToCartButton from "./add-to-cart-button"
import { STORE, formatCad } from "@/lib/store-config"

type Props = {
  product: {
    _id: string
    slug: string
    name: string
    priceCad?: number | null
    compareAtPriceCad?: number | null
    inStock?: boolean | null
    sku?: string | null
    imageUrl?: string
  }
}

export default function BuyBox({ product }: Props) {
  const [qty, setQty] = useState(1)
  return (
    <div className="medical-card p-6">
      <Price priceCad={product.priceCad} compareAtPriceCad={product.compareAtPriceCad} size="lg" />
      <p className="mt-1 text-sm text-gray-600">
        {product.inStock === false ? "Currently out of stock" : "In stock · ships from Canada"}
      </p>

      <div className="mt-4 flex items-center gap-3">
        <label htmlFor="qty" className="text-sm font-medium text-gray-700">
          Qty
        </label>
        <select
          id="qty"
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
        >
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <AddToCartButton product={product} quantity={qty} size="lg" className="flex-1" />
      </div>

      <ul className="mt-5 space-y-2 text-sm text-gray-700">
        <li className="flex items-start gap-2">
          <Truck className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
          <span>
            {formatCad(STORE.flatShippingCad)} flat-rate shipping across {STORE.shipsToLabel}. Free over{" "}
            {formatCad(STORE.freeShippingThresholdCad)}.
          </span>
        </li>
        <li className="flex items-start gap-2">
          <Clock className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
          <span>
            Ships in {STORE.handlingDays}. Delivery {STORE.deliveryEstimate}.
          </span>
        </li>
        <li className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
          <span>Secure checkout by Stripe. Sealed, genuine product sourced from licensed Canadian distributors.</span>
        </li>
      </ul>
      {product.sku && <p className="mt-4 text-xs text-gray-400">SKU {product.sku}</p>}
    </div>
  )
}

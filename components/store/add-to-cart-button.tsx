"use client"

import { useState } from "react"
import { ShoppingCart, Check } from "lucide-react"
import { useCart } from "./cart-provider"

type Props = {
  product: {
    _id: string
    slug: string
    name: string
    priceCad?: number | null
    inStock?: boolean | null
    imageUrl?: string
  }
  quantity?: number
  size?: "sm" | "md" | "lg"
  className?: string
}

export default function AddToCartButton({ product, quantity = 1, size = "md", className = "" }: Props) {
  const { add } = useCart()
  const [added, setAdded] = useState(false)

  const available = Boolean(product.priceCad) && product.inStock !== false
  const padding = size === "lg" ? "px-6 py-3 text-base" : size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"

  if (!available) {
    return (
      <button
        type="button"
        disabled
        className={`inline-flex items-center justify-center gap-2 rounded-md bg-gray-200 text-gray-500 ${padding} ${className}`}
      >
        Out of stock
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={() => {
        add(
          {
            productId: product._id,
            slug: product.slug,
            name: product.name,
            priceCad: product.priceCad as number,
            imageUrl: product.imageUrl,
          },
          quantity,
        )
        setAdded(true)
        window.setTimeout(() => setAdded(false), 1800)
      }}
      className={`inline-flex items-center justify-center gap-2 rounded-md bg-primary text-white transition-colors hover:bg-primary/90 ${padding} ${className}`}
      aria-live="polite"
    >
      {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
      {added ? "Added to cart" : "Add to cart"}
    </button>
  )
}

"use client"

import Link from "next/link"
import { ShoppingBag } from "lucide-react"
import { useCart } from "./cart-provider"

export default function CartLink({ className = "" }: { className?: string }) {
  const { count, hydrated } = useCart()
  return (
    <Link href="/cart" className={`relative inline-flex items-center text-gray-700 hover:text-primary ${className}`} aria-label="Cart">
      <ShoppingBag className="h-6 w-6" />
      {hydrated && count > 0 && (
        <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-white">
          {count}
        </span>
      )}
    </Link>
  )
}

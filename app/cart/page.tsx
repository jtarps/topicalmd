import type { Metadata } from "next"
import CartView from "@/components/store/cart-view"

export const metadata: Metadata = { title: "Your Cart", robots: { index: false } }

export default function CartPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6 text-primary">Your cart</h1>
      <CartView />
    </div>
  )
}

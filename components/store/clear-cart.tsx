"use client"

import { useEffect } from "react"
import { useCart } from "./cart-provider"

/** Empties the cart once a successful checkout page is shown. */
export default function ClearCart() {
  const { clear, hydrated } = useCart()
  useEffect(() => {
    if (hydrated) clear()
  }, [hydrated, clear])
  return null
}

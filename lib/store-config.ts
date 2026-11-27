/**
 * Store-wide configuration. Everything here is safe to import from client components.
 * Values that must stay secret live in server-only modules (lib/stripe.ts, lib/supabase-admin.ts).
 */

export const STORE = {
  name: "TopicalMD",
  currency: "CAD" as const,
  /** Countries we currently ship to. Stripe Checkout enforces this list. */
  shipsTo: ["CA"] as const,
  shipsToLabel: "Canada",
  /** Flat shipping rate in CAD; free above the threshold. Overridable via env at build time. */
  flatShippingCad: Number(process.env.NEXT_PUBLIC_SHIPPING_FLAT_RATE_CAD ?? 9.95),
  freeShippingThresholdCad: Number(process.env.NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD_CAD ?? 75),
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "support@topicalmd.com",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://topicalmd.com",
  /** Typical handling time we promise customers. Orders are placed with the supplier within this window. */
  handlingDays: "1–2 business days",
  deliveryEstimate: "3–7 business days across Canada",
}

export function formatCad(amount?: number | null): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return ""
  return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(amount)
}

export function shippingFor(subtotalCad: number): number {
  if (subtotalCad <= 0) return 0
  return subtotalCad >= STORE.freeShippingThresholdCad ? 0 : STORE.flatShippingCad
}

export function toCents(amount: number): number {
  return Math.round(amount * 100)
}

import "server-only"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"

let _client: SupabaseClient | null = null

/**
 * Service-role Supabase client for server code only (webhooks, admin pages).
 * Never import this from a client component.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (_client) return _client
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set")
  _client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  return _client
}

export function isSupabaseConfigured(): boolean {
  return Boolean((process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) && process.env.SUPABASE_SERVICE_ROLE_KEY)
}

export type OrderStatus = "paid" | "ordered_with_supplier" | "shipped" | "delivered" | "cancelled" | "refunded" | "problem"

export type OrderRow = {
  id: string
  order_number: number
  created_at: string
  updated_at: string
  status: OrderStatus
  stripe_session_id: string
  stripe_payment_intent: string | null
  customer_email: string
  customer_name: string | null
  customer_phone: string | null
  shipping_address: Record<string, any> | null
  subtotal_cents: number
  shipping_cents: number
  tax_cents: number
  total_cents: number
  currency: string
  supplier_order_ref: string | null
  supplier_ordered_at: string | null
  supplier_cost_cents: number | null
  carrier: string | null
  tracking_number: string | null
  shipped_at: string | null
  notes: string | null
  supplier_po_sent_at?: string | null
  supplier_po_to?: string | null
  supplier_po_message_id?: string | null
}

export type OrderItemRow = {
  id: string
  order_id: string
  product_id: string
  sku: string | null
  name: string
  quantity: number
  unit_price_cents: number
  supplier: string | null
  supplier_sku: string | null
  supplier_url: string | null
  supplier_cost_cents: number | null
}

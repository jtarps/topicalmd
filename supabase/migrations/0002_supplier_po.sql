-- Track purchase-order emails sent to suppliers
alter table public.orders
  add column if not exists supplier_po_sent_at timestamptz,
  add column if not exists supplier_po_to text,
  add column if not exists supplier_po_message_id text;

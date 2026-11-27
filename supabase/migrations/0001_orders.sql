-- TopicalMD order pipeline
-- Run in the Supabase SQL editor (or `supabase db push`). Service-role access only; no public policies.

create extension if not exists "pgcrypto";

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'paid'
    check (status in ('paid','ordered_with_supplier','shipped','delivered','cancelled','refunded','problem')),
  stripe_session_id text not null unique,
  stripe_payment_intent text,
  customer_email text not null,
  customer_name text,
  customer_phone text,
  shipping_address jsonb,
  subtotal_cents integer not null default 0,
  shipping_cents integer not null default 0,
  tax_cents integer not null default 0,
  total_cents integer not null default 0,
  currency text not null default 'cad',
  supplier_order_ref text,
  supplier_ordered_at timestamptz,
  supplier_cost_cents integer,
  carrier text,
  tracking_number text,
  shipped_at timestamptz,
  notes text
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null,
  sku text,
  name text not null,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null,
  supplier text,
  supplier_sku text,
  supplier_url text,
  supplier_cost_cents integer
);

create index if not exists orders_status_created_idx on public.orders (status, created_at desc);
create index if not exists order_items_order_idx on public.order_items (order_id);

-- Keep updated_at fresh
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

-- Lock the tables down: only the service role (used by the Next.js server) can read or write.
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Event log for webhook idempotency and debugging
create table if not exists public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now(),
  payload jsonb
);
alter table public.stripe_events enable row level security;

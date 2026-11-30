-- Persistent cart and compare lists for signed-in customers.
create extension if not exists "uuid-ossp";

create table if not exists public.cart_items (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null default 'One size',
  quantity integer not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, product_id, size)
);

create table if not exists public.compare_items (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (customer_id, product_id)
);

alter table public.cart_items enable row level security;
alter table public.compare_items enable row level security;

grant insert, select, update, delete on public.cart_items to authenticated;
grant insert, select, delete on public.compare_items to authenticated;

drop policy if exists "Customers manage their cart" on public.cart_items;
create policy "Customers manage their cart" on public.cart_items
  for all using (customer_id = auth.uid())
  with check (customer_id = auth.uid() and public.current_user_role() = 'customer');

drop policy if exists "Customers manage their compare list" on public.compare_items;
create policy "Customers manage their compare list" on public.compare_items
  for all using (customer_id = auth.uid())
  with check (customer_id = auth.uid() and public.current_user_role() = 'customer');

-- VizBuy orders and seller sales migration.
-- Run this once in the Supabase SQL Editor after schema.sql.

create table if not exists public.orders (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled')),
  payment_method text not null default 'cod' check (payment_method in ('cod', 'simulated')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  payment_reference text,
  total_amount numeric(12,2) not null default 0 check (total_amount >= 0),
  shipping_name text not null,
  shipping_contact text not null,
  shipping_address text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  seller_id uuid references public.profiles(id) on delete set null,
  product_name text not null,
  unit_price numeric(12,2) not null check (unit_price >= 0),
  size text not null default 'One size',
  quantity integer not null default 1 check (quantity > 0),
  image_url text,
  created_at timestamptz not null default now()
);

create index if not exists orders_customer_id_idx on public.orders(customer_id, created_at desc);
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create index if not exists order_items_seller_id_idx on public.order_items(seller_id, created_at desc);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

grant select on public.orders, public.order_items to authenticated;

-- Security-definer helpers prevent orders/order_items policies from calling
-- each other recursively while still enforcing the current user's ownership.
create or replace function public.is_order_customer(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.orders
    where id = p_order_id and customer_id = auth.uid()
  );
$$;

create or replace function public.is_order_seller(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.order_items
    where order_id = p_order_id and seller_id = auth.uid()
  );
$$;

grant execute on function public.is_order_customer(uuid) to authenticated;
grant execute on function public.is_order_seller(uuid) to authenticated;

drop policy if exists "Customers can view their orders" on public.orders;
create policy "Customers can view their orders"
on public.orders for select
using (customer_id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists "Customers can view their order items" on public.order_items;
create policy "Customers can view their order items"
on public.order_items for select
using (
  public.is_order_customer(order_id)
  or public.current_user_role() = 'admin'
);

drop policy if exists "Sellers can view their order items" on public.order_items;
create policy "Sellers can view their order items"
on public.order_items for select
using (seller_id = auth.uid() and public.current_user_role() = 'seller');

drop policy if exists "Sellers can view orders containing their items" on public.orders;
create policy "Sellers can view orders containing their items"
on public.orders for select
using (
  public.current_user_role() = 'seller'
  and exists (select 1 from public.order_items oi where oi.order_id = id and oi.seller_id = auth.uid())
);

drop policy if exists "Customers can update their order status" on public.orders;
drop policy if exists "Sellers can update order status" on public.orders;
create policy "Sellers can update order status"
on public.orders for update
using (
  public.current_user_role() = 'seller'
  and public.is_order_seller(id)
)
with check (
  public.current_user_role() = 'seller'
  and public.is_order_seller(id)
);

create or replace function public.create_order(
  p_shipping_name text,
  p_shipping_contact text,
  p_shipping_address text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_item jsonb;
  v_product public.products%rowtype;
  v_quantity integer;
  v_size text;
  v_total numeric(12,2) := 0;
begin
  if auth.uid() is null or public.current_user_role() <> 'customer' then
    raise exception 'Only customers can place orders';
  end if;

  if coalesce(jsonb_array_length(p_items), 0) = 0 then
    raise exception 'Your cart is empty';
  end if;

  insert into public.orders (customer_id, shipping_name, shipping_contact, shipping_address)
  values (auth.uid(), trim(p_shipping_name), trim(p_shipping_contact), trim(p_shipping_address))
  returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid
      and status = 'approved';

    if not found then
      raise exception 'One of the selected products is no longer available';
    end if;

    v_quantity := greatest(1, least(100, coalesce((v_item ->> 'quantity')::integer, 1)));
    v_size := coalesce(nullif(trim(v_item ->> 'size'), ''), 'One size');
    v_total := v_total + (v_product.price * v_quantity);

    insert into public.order_items (order_id, product_id, seller_id, product_name, unit_price, size, quantity, image_url)
    values (v_order_id, v_product.id, v_product.seller_id, v_product.name, v_product.price, v_size, v_quantity, v_product.images[1]);
  end loop;

  update public.orders
  set total_amount = v_total, updated_at = now()
  where id = v_order_id;

  return v_order_id;
end;
$$;

grant execute on function public.create_order(text, text, text, jsonb) to authenticated;

-- Make the new tables visible to Supabase's REST API immediately.
notify pgrst, 'reload schema';

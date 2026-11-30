-- VizBuy inventory management migration.
-- Run this once after orders.sql.

alter table public.products
  add column if not exists stock_quantity integer not null default 10;

do $$ begin
  alter table public.products add constraint products_stock_quantity_check check (stock_quantity >= 0);
exception when duplicate_object then null;
end $$;

create index if not exists products_stock_quantity_idx on public.products(stock_quantity);

-- Replace the order function so checkout validates and atomically decreases stock.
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
      and status = 'approved'
    for update;

    if not found then
      raise exception 'One of the selected products is no longer available';
    end if;

    v_quantity := greatest(1, least(100, coalesce((v_item ->> 'quantity')::integer, 1)));
    if v_product.stock_quantity < v_quantity then
      raise exception 'Not enough stock for %', v_product.name;
    end if;

    v_size := coalesce(nullif(trim(v_item ->> 'size'), ''), 'One size');
    v_total := v_total + (v_product.price * v_quantity);

    insert into public.order_items (order_id, product_id, seller_id, product_name, unit_price, size, quantity, image_url)
    values (v_order_id, v_product.id, v_product.seller_id, v_product.name, v_product.price, v_size, v_quantity, v_product.images[1]);

    update public.products
    set stock_quantity = stock_quantity - v_quantity, updated_at = now()
    where id = v_product.id;
  end loop;

  update public.orders
  set total_amount = v_total, updated_at = now()
  where id = v_order_id;

  return v_order_id;
end;
$$;

grant execute on function public.create_order(text, text, text, jsonb) to authenticated;

notify pgrst, 'reload schema';

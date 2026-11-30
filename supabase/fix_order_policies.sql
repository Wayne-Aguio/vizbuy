-- Fix infinite-recursion RLS policies for an existing VizBuy project.
-- Run this once if Sales shows: 42P17 infinite recursion detected in policy.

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

drop policy if exists "Customers can view their order items" on public.order_items;
create policy "Customers can view their order items"
on public.order_items for select
using (
  public.is_order_customer(order_id)
  or public.current_user_role() = 'admin'
);

drop policy if exists "Sellers can view orders containing their items" on public.orders;
create policy "Sellers can view orders containing their items"
on public.orders for select
using (
  public.current_user_role() = 'seller'
  and public.is_order_seller(id)
);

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

notify pgrst, 'reload schema';

-- Secure seller product updates for existing VizBuy projects.
-- Run this once in the Supabase SQL Editor after schema.sql.
--
-- Sellers may edit product details and stock for their own products, but only
-- administrators may change product ownership or moderation status.

create or replace function public.enforce_seller_product_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and public.current_user_role() = 'seller' then
    if new.seller_id is distinct from old.seller_id then
      raise exception 'Sellers cannot change product ownership';
    end if;

    if new.status is distinct from old.status then
      raise exception 'Only administrators can change product approval status';
    end if;

    if new.seller_name is distinct from old.seller_name and pg_trigger_depth() = 0 then
      raise exception 'Seller labels are managed from the account profile';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_seller_product_updates on public.products;
create trigger enforce_seller_product_updates
before update on public.products
for each row execute function public.enforce_seller_product_updates();

drop policy if exists "Sellers can update their products" on public.products;
create policy "Sellers can update their products"
on public.products
for update
using (
  (seller_id = auth.uid() and public.current_user_role() = 'seller')
  or public.current_user_role() = 'admin'
)
with check (
  (seller_id = auth.uid() and public.current_user_role() = 'seller')
  or public.current_user_role() = 'admin'
);

notify pgrst, 'reload schema';

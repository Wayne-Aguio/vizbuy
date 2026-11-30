-- Add a safe seller label to products for customer-facing screens.
-- Run this once in Supabase SQL Editor after schema.sql.
-- This exposes only the seller's profile name, never their email.

alter table public.products
  add column if not exists seller_name text;

create or replace function public.sync_product_seller_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.seller_name := coalesce(
    nullif(trim((select full_name from public.profiles where id = new.seller_id)), ''),
    'VizBuy seller'
  );
  return new;
end;
$$;

drop trigger if exists sync_product_seller_name on public.products;
create trigger sync_product_seller_name
before insert or update of seller_id on public.products
for each row execute function public.sync_product_seller_name();

create or replace function public.sync_seller_name_on_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.full_name is distinct from old.full_name then
    update public.products
    set seller_name = coalesce(nullif(trim(new.full_name), ''), 'VizBuy seller'),
        updated_at = now()
    where seller_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_seller_name_on_profile_update on public.profiles;
create trigger sync_seller_name_on_profile_update
after update of full_name on public.profiles
for each row execute function public.sync_seller_name_on_profile_update();

update public.products as products
set seller_name = coalesce(nullif(trim(profiles.full_name), ''), 'VizBuy seller')
from public.profiles as profiles
where products.seller_id = profiles.id
  and (products.seller_name is null or products.seller_name = '');

notify pgrst, 'reload schema';

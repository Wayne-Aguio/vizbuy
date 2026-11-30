-- Run this once in Supabase SQL Editor for existing VizBuy projects.
alter table public.products
  add column if not exists view_count integer not null default 0;

create or replace function public.record_product_view(p_product_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  update public.products
  set view_count = view_count + 1
  where id = p_product_id and status = 'approved';
end;
$$;

create or replace function public.get_seller_metrics()
returns table(product_id uuid, view_count integer, save_count bigint)
language sql stable security definer set search_path = public
as $$
  select p.id, p.view_count, count(w.id)
  from public.products p
  left join public.wishlists w on w.product_id = p.id
  where p.seller_id = auth.uid()
  group by p.id, p.view_count;
$$;

grant execute on function public.record_product_view(uuid) to anon, authenticated;
grant execute on function public.get_seller_metrics() to authenticated;

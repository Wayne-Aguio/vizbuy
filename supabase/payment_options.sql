-- VizBuy prototype payment options.
-- Run this once after orders.sql and inventory.sql.

alter table public.orders
  add column if not exists payment_method text not null default 'cod';

alter table public.orders
  add column if not exists payment_status text not null default 'pending';

alter table public.orders
  add column if not exists payment_reference text;

do $$ begin
  alter table public.orders add constraint orders_payment_method_check check (payment_method in ('cod', 'simulated'));
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.orders add constraint orders_payment_status_check check (payment_status in ('pending', 'paid', 'failed', 'refunded'));
exception when duplicate_object then null;
end $$;

create or replace function public.create_order_with_payment(
  p_shipping_name text,
  p_shipping_contact text,
  p_shipping_address text,
  p_items jsonb,
  p_payment_method text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_payment_status text;
  v_payment_reference text;
begin
  if p_payment_method not in ('cod', 'simulated') then
    raise exception 'Unsupported payment method';
  end if;

  v_order_id := public.create_order(p_shipping_name, p_shipping_contact, p_shipping_address, p_items);
  v_payment_status := case when p_payment_method = 'simulated' then 'paid' else 'pending' end;
  v_payment_reference := case when p_payment_method = 'simulated' then 'SIM-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)) else null end;

  update public.orders
  set payment_method = p_payment_method,
      payment_status = v_payment_status,
      payment_reference = v_payment_reference,
      updated_at = now()
  where id = v_order_id;

  return v_order_id;
end;
$$;

grant execute on function public.create_order_with_payment(text, text, text, jsonb, text) to authenticated;
notify pgrst, 'reload schema';

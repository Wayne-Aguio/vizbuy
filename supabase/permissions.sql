-- Run this file after the VizBuy tables already exist.
grant usage on schema public to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant insert, update, delete, select on public.products to authenticated;
grant insert, select, update, delete on public.wishlists to authenticated;
grant insert, select, update, delete on public.budgets to authenticated;
grant insert on public.login_records to authenticated;
grant select on public.login_records, public.activity_logs to authenticated;

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.wishlists enable row level security;
alter table public.budgets enable row level security;
alter table public.login_records enable row level security;
alter table public.activity_logs enable row level security;

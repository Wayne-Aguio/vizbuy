-- VizBuy backend schema for Supabase/Postgres.
create extension if not exists "uuid-ossp";

do $$ begin
  create type public.app_role as enum ('customer', 'seller', 'admin');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.product_status as enum ('draft', 'pending', 'approved', 'rejected', 'archived');
exception when duplicate_object then null;
end $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role public.app_role not null default 'customer',
  avatar_url text,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default uuid_generate_v4(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  seller_name text,
  name text not null,
  category text not null,
  sizes text[] not null default '{}',
  size_stock jsonb not null default '{}'::jsonb,
  description text,
  price numeric(12,2) not null check (price >= 0),
  color text,
  dimensions jsonb not null default '{}'::jsonb,
  compatibility jsonb not null default '{}'::jsonb,
  images text[] not null default '{}',
  usage_guide text,
  view_count integer not null default 0,
  status public.product_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.wishlists (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  notes text,
  created_at timestamptz not null default now(),
  unique (customer_id, product_id)
);

create table public.budgets (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  name text not null default 'My shopping budget',
  amount numeric(12,2) not null check (amount >= 0),
  spent numeric(12,2) not null default 0 check (spent >= 0),
  created_at timestamptz not null default now()
);

create table public.cart_items (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null default 'One size',
  quantity integer not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, product_id, size)
);

create table public.compare_items (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (customer_id, product_id)
);

create table public.login_records (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null,
  platform text,
  approximate_location text,
  created_at timestamptz not null default now()
);

create table public.activity_logs (
  id uuid primary key default uuid_generate_v4(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.current_user_role()
returns public.app_role language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.promote_user_to_admin(target_user_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if coalesce(public.current_user_role() <> 'admin', true) then
    raise exception 'Only an existing administrator can promote an account';
  end if;

  update public.profiles
  set role = 'admin'::public.app_role,
      updated_at = now()
  where id = target_user_id;

  if not found then
    raise exception 'Profile not found';
  end if;
end;
$$;

create or replace function public.enforce_seller_product_updates()
returns trigger language plpgsql security definer set search_path = public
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

create or replace function public.sync_product_seller_name()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  new.seller_name := coalesce(nullif(trim((select full_name from public.profiles where id = new.seller_id)), ''), 'VizBuy seller');
  return new;
end;
$$;

create or replace function public.sync_seller_name_on_profile_update()
returns trigger language plpgsql security definer set search_path = public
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

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name', case when new.raw_user_meta_data ->> 'role' = 'seller' then 'seller'::public.app_role else 'customer'::public.app_role end);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

drop trigger if exists sync_product_seller_name on public.products;
create trigger sync_product_seller_name
  before insert or update of seller_id on public.products
  for each row execute function public.sync_product_seller_name();

drop trigger if exists sync_seller_name_on_profile_update on public.profiles;
create trigger sync_seller_name_on_profile_update
  after update of full_name on public.profiles
  for each row execute function public.sync_seller_name_on_profile_update();

drop trigger if exists enforce_seller_product_updates on public.products;
create trigger enforce_seller_product_updates
  before update on public.products
  for each row execute function public.enforce_seller_product_updates();

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.wishlists enable row level security;
alter table public.budgets enable row level security;
alter table public.cart_items enable row level security;
alter table public.compare_items enable row level security;
alter table public.login_records enable row level security;
alter table public.activity_logs enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select, update on public.profiles to authenticated;
revoke all on function public.promote_user_to_admin(uuid) from public;
grant execute on function public.promote_user_to_admin(uuid) to authenticated;
grant insert, update, delete, select on public.products to authenticated;
grant insert, select, update, delete on public.wishlists to authenticated;
grant insert, select, update, delete on public.budgets to authenticated;
grant insert, select, update, delete on public.cart_items to authenticated;
grant insert, select, delete on public.compare_items to authenticated;
grant insert on public.login_records to authenticated;
grant select on public.login_records, public.activity_logs to authenticated;

create policy "Users can view their own profile" on public.profiles for select using (id = auth.uid() or public.current_user_role() = 'admin');
create policy "Users can update their own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = public.current_user_role());
create policy "Admins can update profiles" on public.profiles for update using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');
create policy "Approved products are public" on public.products for select using (status = 'approved' or seller_id = auth.uid() or public.current_user_role() = 'admin');
create policy "Sellers can create products" on public.products for insert with check (seller_id = auth.uid() and public.current_user_role() = 'seller');
create policy "Sellers can update their products" on public.products for update using ((seller_id = auth.uid() and public.current_user_role() = 'seller') or public.current_user_role() = 'admin') with check ((seller_id = auth.uid() and public.current_user_role() = 'seller') or public.current_user_role() = 'admin');
create policy "Sellers can delete their products" on public.products for delete using (seller_id = auth.uid() and public.current_user_role() = 'seller');
create policy "Customers manage their wishlist" on public.wishlists for all using (customer_id = auth.uid()) with check (customer_id = auth.uid() and public.current_user_role() = 'customer');
create policy "Customers manage their budgets" on public.budgets for all using (customer_id = auth.uid()) with check (customer_id = auth.uid() and public.current_user_role() = 'customer');
create policy "Customers manage their cart" on public.cart_items for all using (customer_id = auth.uid()) with check (customer_id = auth.uid() and public.current_user_role() = 'customer');
create policy "Customers manage their compare list" on public.compare_items for all using (customer_id = auth.uid()) with check (customer_id = auth.uid() and public.current_user_role() = 'customer');
create policy "Users can create their login records" on public.login_records for insert with check (user_id = auth.uid());
create policy "Admins can view login records" on public.login_records for select using (public.current_user_role() = 'admin');
create policy "Admins can view activity logs" on public.activity_logs for select using (public.current_user_role() = 'admin');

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

-- Run this once in Supabase SQL Editor for existing VizBuy projects.
alter table public.profiles
  add column if not exists email text;

update public.profiles as profiles
set email = users.email
from auth.users as users
where profiles.id = users.id
  and (profiles.email is null or profiles.email = '');

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name', case when new.raw_user_meta_data ->> 'role' = 'seller' then 'seller'::public.app_role else 'customer'::public.app_role end);
  return new;
end;
$$;

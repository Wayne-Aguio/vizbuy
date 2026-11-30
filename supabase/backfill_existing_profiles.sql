-- Run once in the Supabase SQL Editor for accounts created before VizBuy profiles
-- and role-based access were added. This does not overwrite existing roles.
--
-- Never derive the admin role from auth metadata. If an existing account should
-- be an administrator, promote it explicitly in Supabase after this script runs.

insert into public.profiles (id, email, full_name, role)
select
  users.id,
  users.email,
  users.raw_user_meta_data ->> 'full_name',
  case
    when users.raw_user_meta_data ->> 'role' = 'seller'
      then 'seller'::public.app_role
    else 'customer'::public.app_role
  end
from auth.users as users
left join public.profiles as profiles on profiles.id = users.id
where profiles.id is null
on conflict (id) do nothing;

update public.profiles as profiles
set email = users.email,
    updated_at = now()
from auth.users as users
where profiles.id = users.id
  and (profiles.email is null or profiles.email = '');

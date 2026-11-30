-- Secure admin role creation for existing VizBuy projects.
-- Run this once in Supabase SQL Editor.
-- Customer and seller signup remain public; admin promotion must be done
-- by an existing admin or through the Supabase SQL editor.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    case
      when new.raw_user_meta_data ->> 'role' = 'seller' then 'seller'::public.app_role
      else 'customer'::public.app_role
    end
  );
  return new;
end;
$$;

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
on public.profiles for update
using (id = auth.uid())
with check (
  id = auth.uid()
  and role = public.current_user_role()
);

drop policy if exists "Admins can update profiles" on public.profiles;
create policy "Admins can update profiles"
on public.profiles for update
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

-- Optional protected helper for a future admin-management screen. It can only
-- be called by an existing admin; ordinary users cannot promote themselves.
create or replace function public.promote_user_to_admin(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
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

revoke all on function public.promote_user_to_admin(uuid) from public;
grant execute on function public.promote_user_to_admin(uuid) to authenticated;

-- Refresh the REST API schema after the policy/function changes.
notify pgrst, 'reload schema';

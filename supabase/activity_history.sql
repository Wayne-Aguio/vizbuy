-- Run this once in Supabase SQL Editor to let customers see their own activity.
grant insert, select on public.activity_logs to authenticated;

drop policy if exists "Admins can view activity logs" on public.activity_logs;
drop policy if exists "Users can view their own activity logs" on public.activity_logs;
create policy "Users can view their own activity logs"
  on public.activity_logs for select
  using (actor_id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists "Users can create their own activity logs" on public.activity_logs;
create policy "Users can create their own activity logs"
  on public.activity_logs for insert
  with check (actor_id = auth.uid());

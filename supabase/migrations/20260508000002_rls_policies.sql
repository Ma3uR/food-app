-- =====================================================================
-- 20260508000002_rls_policies
-- Row Level Security for user-scoped tables.
-- Pattern: enable RLS, force RLS for table owners, then add one policy
-- per (operation, role).
-- =====================================================================

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Insert is performed by the on_auth_user_created trigger (security definer).
-- Delete cascades from auth.users.

-- ---------------------------------------------------------------------
-- fridge_items
-- ---------------------------------------------------------------------
alter table public.fridge_items enable row level security;
alter table public.fridge_items force row level security;

create policy fridge_items_select_own
  on public.fridge_items
  for select
  to authenticated
  using (user_id = auth.uid());

create policy fridge_items_insert_own
  on public.fridge_items
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy fridge_items_update_own
  on public.fridge_items
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy fridge_items_delete_own
  on public.fridge_items
  for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- suggestions_log
-- ---------------------------------------------------------------------
alter table public.suggestions_log enable row level security;
alter table public.suggestions_log force row level security;

create policy suggestions_log_select_own
  on public.suggestions_log
  for select
  to authenticated
  using (user_id = auth.uid());

-- Inserts come from the personalize-recipes Edge Function via the
-- service-role key, which bypasses RLS. No authenticated insert policy.

-- ---------------------------------------------------------------------
-- Lock down anon access: no policies = no rows visible. Belt-and-braces
-- revoke in case future migrations grant by mistake.
-- ---------------------------------------------------------------------
revoke all on public.profiles from anon;
revoke all on public.fridge_items from anon;
revoke all on public.suggestions_log from anon;

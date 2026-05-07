-- =====================================================================
-- 20260508000001_initial_schema
-- Domain tables: profiles, fridge_items, suggestions_log
-- recipes_cache lives in a separate migration so its grants can be
-- audited independently.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- profiles: 1:1 with auth.users, populated via trigger on signup.
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', null));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- fridge_items: a row per item the user is tracking.
-- expires_at is nullable for items without a known expiration date.
-- ---------------------------------------------------------------------
create table public.fridge_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 200),
  barcode text,
  image_url text,
  quantity numeric not null default 1 check (quantity >= 0),
  unit text,
  expires_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index fridge_items_user_id_expires_at_idx
  on public.fridge_items (user_id, expires_at nulls last);

create index fridge_items_user_id_created_at_idx
  on public.fridge_items (user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger fridge_items_set_updated_at
  before update on public.fridge_items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- suggestions_log: audit trail of recipe-suggestion calls.
-- inventory_snapshot and ranked_results are kept verbatim so we can
-- replay or analyze ranking quality without re-fetching upstream.
-- ---------------------------------------------------------------------
create table public.suggestions_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  inventory_snapshot jsonb not null,
  ranked_results jsonb not null,
  created_at timestamptz not null default now()
);

create index suggestions_log_user_id_created_at_idx
  on public.suggestions_log (user_id, created_at desc);

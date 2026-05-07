-- =====================================================================
-- 20260508000003_recipes_cache
-- Shared cache for Spoonacular candidate lists, keyed by ingredient
-- hash. Not user-scoped: two users with overlapping fridges share hits.
-- Edge Functions read/write via the service-role key; clients have no
-- direct access.
-- =====================================================================

create table public.recipes_cache (
  ingredient_hash text primary key,
  candidates jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index recipes_cache_expires_at_idx
  on public.recipes_cache (expires_at);

-- RLS on, no policies for authenticated/anon — only service_role reaches it.
alter table public.recipes_cache enable row level security;
alter table public.recipes_cache force row level security;

revoke all on public.recipes_cache from anon, authenticated;

-- =====================================================================
-- rls.test.sql
-- pgTAP coverage for Row Level Security on profiles, fridge_items,
-- and suggestions_log. Verifies user-isolation across all CRUD ops
-- and that recipes_cache is service-role-only.
--
-- Run via: supabase test db
-- =====================================================================

begin;

select plan(20);

create extension if not exists pgtap with schema extensions;

-- ---------------------------------------------------------------------
-- Fixtures: two real auth.users so the trigger creates profiles for us.
-- ---------------------------------------------------------------------
insert into auth.users (id, email, encrypted_password, email_confirmed_at, aud, role)
values
  (
    '00000000-0000-0000-0000-000000000001',
    'alice@test.local',
    crypt('password', gen_salt('bf')),
    now(),
    'authenticated',
    'authenticated'
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'bob@test.local',
    crypt('password', gen_salt('bf')),
    now(),
    'authenticated',
    'authenticated'
  );

-- handle_new_user trigger should have populated profiles.
select is(
  (select count(*)::int from public.profiles where id in (
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000002'
  )),
  2,
  'handle_new_user trigger created profile rows for both users'
);

-- ---------------------------------------------------------------------
-- Helper to switch the current role + JWT claims.
-- ---------------------------------------------------------------------
create or replace function tests.act_as(uid uuid)
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated')::text,
    true
  );
end;
$$;

create or replace function tests.act_as_anon()
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{}', true);
end;
$$;

-- ---------------------------------------------------------------------
-- profiles RLS
-- ---------------------------------------------------------------------
select tests.act_as('00000000-0000-0000-0000-000000000001');

select results_eq(
  $$ select id from public.profiles $$,
  $$ values ('00000000-0000-0000-0000-000000000001'::uuid) $$,
  'profile select returns only own row for alice'
);

select tests.act_as('00000000-0000-0000-0000-000000000002');

select results_eq(
  $$ select id from public.profiles $$,
  $$ values ('00000000-0000-0000-0000-000000000002'::uuid) $$,
  'profile select returns only own row for bob'
);

-- ---------------------------------------------------------------------
-- fridge_items: insert + isolation
-- ---------------------------------------------------------------------
select tests.act_as('00000000-0000-0000-0000-000000000001');

select lives_ok(
  $$ insert into public.fridge_items (user_id, name, quantity)
     values ('00000000-0000-0000-0000-000000000001', 'tomato', 3) $$,
  'alice can insert her own fridge_item'
);

select throws_ok(
  $$ insert into public.fridge_items (user_id, name, quantity)
     values ('00000000-0000-0000-0000-000000000002', 'stolen tomato', 1) $$,
  '42501',
  null,
  'alice cannot insert a fridge_item with bob''s user_id'
);

select tests.act_as('00000000-0000-0000-0000-000000000002');

select lives_ok(
  $$ insert into public.fridge_items (user_id, name, quantity)
     values ('00000000-0000-0000-0000-000000000002', 'basil', 1) $$,
  'bob can insert his own fridge_item'
);

select is(
  (select count(*)::int from public.fridge_items),
  1,
  'bob sees exactly his one row, not alice''s'
);

select tests.act_as('00000000-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.fridge_items),
  1,
  'alice sees exactly her one row, not bob''s'
);

-- ---------------------------------------------------------------------
-- fridge_items: cross-user update is a no-op (silent under RLS)
-- ---------------------------------------------------------------------
select is(
  (with upd as (
     update public.fridge_items
       set quantity = 99
       where name = 'basil'
       returning 1
   ) select count(*)::int from upd),
  0,
  'alice cannot update bob''s fridge_item (zero rows affected)'
);

-- ---------------------------------------------------------------------
-- fridge_items: cross-user delete is a no-op
-- ---------------------------------------------------------------------
select is(
  (with del as (
     delete from public.fridge_items where name = 'basil' returning 1
   ) select count(*)::int from del),
  0,
  'alice cannot delete bob''s fridge_item (zero rows affected)'
);

-- ---------------------------------------------------------------------
-- anon role: zero visibility on every user-scoped table
-- ---------------------------------------------------------------------
select tests.act_as_anon();

select throws_ok(
  $$ select * from public.profiles $$,
  '42501',
  null,
  'anon cannot select from profiles (permission denied)'
);

select throws_ok(
  $$ select * from public.fridge_items $$,
  '42501',
  null,
  'anon cannot select from fridge_items'
);

select throws_ok(
  $$ select * from public.suggestions_log $$,
  '42501',
  null,
  'anon cannot select from suggestions_log'
);

select throws_ok(
  $$ select * from public.recipes_cache $$,
  '42501',
  null,
  'anon cannot select from recipes_cache'
);

-- ---------------------------------------------------------------------
-- authenticated role: recipes_cache stays invisible
-- ---------------------------------------------------------------------
select tests.act_as('00000000-0000-0000-0000-000000000001');

select throws_ok(
  $$ select * from public.recipes_cache $$,
  '42501',
  null,
  'authenticated user cannot select from recipes_cache'
);

select throws_ok(
  $$ insert into public.recipes_cache (ingredient_hash, candidates, expires_at)
     values ('xxx', '[]'::jsonb, now() + interval '6 hours') $$,
  '42501',
  null,
  'authenticated user cannot insert into recipes_cache'
);

-- ---------------------------------------------------------------------
-- Cascade: deleting auth.users wipes profile + fridge_items
-- ---------------------------------------------------------------------
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-000000000001';

select is(
  (select count(*)::int from public.profiles
   where id = '00000000-0000-0000-0000-000000000001'),
  0,
  'cascade deletes alice''s profile when auth.users row is removed'
);

select is(
  (select count(*)::int from public.fridge_items
   where user_id = '00000000-0000-0000-0000-000000000001'),
  0,
  'cascade deletes alice''s fridge_items when auth.users row is removed'
);

-- ---------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------
select tests.act_as('00000000-0000-0000-0000-000000000002');

update public.fridge_items set quantity = 7 where name = 'basil';

select cmp_ok(
  (select updated_at from public.fridge_items where name = 'basil'),
  '>',
  (select created_at from public.fridge_items where name = 'basil'),
  'set_updated_at trigger advances updated_at on row update'
);

select * from finish();
rollback;

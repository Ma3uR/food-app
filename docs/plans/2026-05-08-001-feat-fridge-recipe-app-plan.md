---
title: "feat: Fridge inventory & AI-personalized recipe suggestion PWA"
type: feat
status: active
date: 2026-05-08
---

# feat: Fridge inventory & AI-personalized recipe suggestion PWA

## Summary

Greenfield Angular PWA backed by Supabase that lets a signed-in user track items in their fridge (added by barcode scan) with expiration dates, then suggests recipes by querying Spoonacular for candidates from current inventory and ranking/personalizing them with Anthropic Claude. Spoonacular and Anthropic calls run server-side from Supabase Edge Functions so secrets stay off the client. Multi-tenant from day one via Supabase Auth + Row Level Security.

---

## Problem Frame

People throw out food they forgot they had and stare at the fridge wondering what to cook. A typical user wants two things in one tool: a low-friction record of what they actually have right now (which expires soonest), and concrete recipe suggestions that match those ingredients. Existing recipe apps assume you start from a recipe and shop for it; this app starts from the fridge and ends at a recipe.

The greenfield context means every architectural decision lands here — repo structure, auth model, secret-handling boundary, PWA shape, integration seams between Angular, Supabase Postgres, Edge Functions, Spoonacular, OpenFoodFacts, and Anthropic Claude.

---

## Requirements

- R1. Authenticated users can sign up, log in, and log out via Supabase Auth (email/password, Google OAuth as a stretch within this unit).
- R2. Each user only sees and mutates their own data, enforced by Postgres RLS rather than client checks.
- R3. Users can add a fridge item by scanning a barcode with the device camera; the app looks the barcode up in OpenFoodFacts and pre-fills name + (when available) category and image, leaving quantity and expiration editable.
- R4. Users can list their fridge inventory, edit any item, and remove items that have been consumed or thrown out.
- R5. Items carry an expiration date; items expiring within a configurable window (default 3 days) are visually flagged and pushed to the top of the list.
- R6. Users can request recipe suggestions; the app returns a ranked list based on current fridge contents, biased toward recipes that use expiring-soon items.
- R7. Recipe suggestions go through a two-stage pipeline: (a) Spoonacular `findByIngredients` returns candidate recipes, (b) Anthropic Claude reranks candidates with a prompt that includes inventory, expiration urgency, and recipe metadata.
- R8. Spoonacular and Anthropic API keys never reach the browser; both calls execute inside Supabase Edge Functions invoked with the user's JWT.
- R9. The app installs as a PWA on mobile (manifest, service worker, offline shell for the inventory list).
- R10. The app is mobile-first responsive; primary interactions (scan, list, suggest) are reachable in one thumb-tap from the home screen.
- R11. Recipe API responses are cached in Postgres (`recipes_cache`) keyed by ingredient-hash with a TTL to control Spoonacular quota and Anthropic spend.

---

## Scope Boundaries

- No native iOS/Android app (PWA only).
- No social features, no recipe sharing, no household/shared-fridge model in v1.
- No grocery store integration, price comparison, or shopping list (deferred — see below).
- No AI image generation; recipe images come from Spoonacular only.
- No recipe authoring UI; users cannot save custom recipes in v1.
- No nutrition tracking dashboard; nutrition data may be displayed on a recipe detail page if returned by Spoonacular but is not persisted or aggregated.
- No notifications outside the app (no push, no email digests of expiring items in v1).

### Deferred to Follow-Up Work

- **Manual item entry fallback** for items without barcodes (produce, leftovers, bulk goods): tracked as a known v1 gap. See Risks. Deferred per user scoping.
- **Dietary preferences / allergies**: user-profile preferences plumbed into Spoonacular filters and Claude prompt. Deferred per user scoping.
- **Shopping list**: auto-generate missing-ingredients list from a chosen recipe. Deferred per user scoping.
- **Push notifications for expiring items**: PWA push API + Supabase scheduled function. Future iteration.
- **Multi-device fridge sharing (households)**: schema-level membership model. Future iteration.

---

## Context & Research

### Relevant Code and Patterns

- This is a greenfield project — no prior repo patterns to mirror. The plan establishes the conventions every later unit will follow:
  - Standalone components + signals (no NgModules, no zone-heavy patterns).
  - Feature-folder layout under `src/app/features/<domain>/` with co-located service, components, and routes.
  - Server-side data access only through a single typed Supabase client in `src/app/core/supabase/`.
  - Edge Functions live under `supabase/functions/<name>/index.ts` and share a `_shared/` helpers folder.

### Institutional Learnings

- None — fresh project, no `docs/solutions/` history.

### External References

- Supabase Auth + Angular guide and RLS policy patterns (Supabase docs).
- Angular PWA schematic (`@angular/pwa`), service-worker config, and signal-based reactive state (Angular docs).
- `@zxing/ngx-scanner` for camera-based barcode decoding inside an Angular component.
- OpenFoodFacts public API (no key required, EAN/UPC barcode lookup).
- Spoonacular `findByIngredients` and `recipes/{id}/information` endpoints; rate-limit handling.
- Anthropic Claude `messages` endpoint with structured-output prompting for ranked recipe arrays.

---

## Key Technical Decisions

- **Angular 19+ standalone components, signals, and built-in control flow (`@if` / `@for`)**: matches current Angular conventions; avoids legacy NgModule boilerplate. No backwards-compatibility shims since this is greenfield.
- **Tailwind CSS for styling, Angular Material for stateful primitives (dialog, snackbar, datepicker)**: Tailwind handles layout/typography for mobile-first rapid iteration; Material covers the few stateful UI atoms cheaply without committing to a full design-system buyout. Decision is reversible per-component.
- **Supabase Edge Functions (Deno) over a separate Node service**: keeps the deployment surface single and colocates server logic with the database. Anthropic + Spoonacular keys live in Edge Function secrets.
- **Generated `database.types.ts` via `supabase gen types typescript`**: per global CLAUDE.md guidance, the Angular client uses Supabase-generated types rather than hand-rolled DTOs. Regeneration is a documented step in the migration unit's verification.
- **`recipes_cache` Postgres table keyed by `ingredient_hash` with `expires_at` TTL**: prevents per-suggestion Spoonacular hits and Anthropic re-ranks for the same inventory snapshot. Hash is `sha256(sorted_ingredient_ids + dietary_filters)`; TTL default 6 hours.
- **OpenFoodFacts as the barcode-to-name resolver, not Spoonacular**: OpenFoodFacts is free and barcode-native. Spoonacular's endpoint set is recipe-centric and not a reliable barcode database.
- **Vitest + Angular Testing Library for unit/component tests, Playwright for e2e**: Vitest is faster than Karma/Jasmine and the Angular Vitest builder is mature in 2026. Playwright handles PWA install + camera-permission flows better than Cypress.
- **ESLint with `@angular-eslint` + Prettier**: per global rule "always check lint errors", linting is wired into the scaffold from U1 and run in CI before any merge.

---

## Open Questions

### Resolved During Planning

- **Recipe source**: Hybrid — Spoonacular `findByIngredients` + Anthropic Claude reranking.
- **Barcode lookup**: OpenFoodFacts (no key, free).
- **Auth model**: Multi-user from day one with Supabase Auth + RLS.
- **Form factor**: Mobile-first PWA.
- **Server logic location**: Supabase Edge Functions.
- **Manual entry fallback**: Deferred per user scoping; flagged as risk.

### Deferred to Implementation

- Exact Tailwind/Material component split (case-by-case per screen).
- Final shape of the Claude prompt template and structured output schema (will be tuned during U8 with real Spoonacular payloads).
- `expires_at` window default (planning assumes 3 days; tunable in U5).
- Cache TTL value (planning assumes 6 hours; tunable when real Spoonacular usage surfaces).
- Whether barcode component uses `@zxing/ngx-scanner` or the native `BarcodeDetector` API (browser support check at U6 implementation).
- Specific seed data (none for v1; deferred).

---

## Output Structure

```
food-app/
├── .env.example
├── .gitignore
├── .eslintrc.json
├── .prettierrc
├── angular.json
├── package.json
├── tsconfig.json
├── playwright.config.ts
├── vitest.config.ts
├── docs/
│   └── plans/                         # this plan lives here
├── public/
│   ├── icons/                         # PWA icons (192, 512)
│   └── favicon.ico
├── src/
│   ├── index.html
│   ├── main.ts
│   ├── styles.scss
│   ├── manifest.webmanifest
│   ├── ngsw-config.json
│   ├── environments/
│   │   ├── environment.ts
│   │   └── environment.development.ts
│   └── app/
│       ├── app.component.ts
│       ├── app.config.ts
│       ├── app.routes.ts
│       ├── core/
│       │   ├── supabase/
│       │   │   ├── supabase.client.ts
│       │   │   └── database.types.ts        # generated
│       │   └── auth/
│       │       ├── auth.service.ts
│       │       ├── auth.guard.ts
│       │       └── auth.service.spec.ts
│       ├── features/
│       │   ├── auth/
│       │   │   ├── login.component.ts
│       │   │   ├── signup.component.ts
│       │   │   ├── auth-layout.component.ts
│       │   │   └── auth.routes.ts
│       │   ├── inventory/
│       │   │   ├── inventory.service.ts
│       │   │   ├── inventory-list.component.ts
│       │   │   ├── inventory-item-form.component.ts
│       │   │   ├── barcode-scanner.component.ts
│       │   │   ├── openfoodfacts.service.ts
│       │   │   └── inventory.routes.ts
│       │   ├── suggestions/
│       │   │   ├── suggestions.service.ts
│       │   │   ├── suggestions-list.component.ts
│       │   │   ├── recipe-detail.component.ts
│       │   │   └── suggestions.routes.ts
│       │   └── shell/
│       │       ├── home.component.ts
│       │       └── nav-bar.component.ts
│       └── shared/
│           ├── ui/
│           └── pipes/
│               └── expiring-soon.pipe.ts
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   │   ├── 20260508000001_initial_schema.sql
│   │   ├── 20260508000002_rls_policies.sql
│   │   └── 20260508000003_recipes_cache.sql
│   ├── functions/
│   │   ├── _shared/
│   │   │   ├── cors.ts
│   │   │   └── jwt.ts
│   │   ├── recipes-by-ingredients/
│   │   │   └── index.ts
│   │   └── personalize-recipes/
│   │       └── index.ts
│   └── seed.sql
└── e2e/
    ├── auth.spec.ts
    ├── inventory.spec.ts
    └── suggestions.spec.ts
```

---

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

### Recipe-suggestion request flow

```mermaid
sequenceDiagram
    participant U as User (Angular PWA)
    participant SB as Supabase Postgres
    participant EF1 as Edge Fn: recipes-by-ingredients
    participant EF2 as Edge Fn: personalize-recipes
    participant SP as Spoonacular API
    participant AN as Anthropic Claude

    U->>SB: SELECT fridge_items WHERE user_id=auth.uid()
    SB-->>U: ingredients[] + expirations
    U->>EF1: POST {ingredient_ids, dietary?} (with JWT)
    EF1->>SB: SELECT recipes_cache WHERE hash=H AND expires_at > now()
    alt cache hit
        SB-->>EF1: candidates[]
    else cache miss
        EF1->>SP: GET /recipes/findByIngredients
        SP-->>EF1: candidates[]
        EF1->>SB: INSERT recipes_cache
    end
    EF1-->>U: candidates[]
    U->>EF2: POST {candidates, inventory_with_expirations}
    EF2->>AN: messages.create with ranking prompt
    AN-->>EF2: ranked[] (structured)
    EF2-->>U: ranked recipes
    U->>U: render suggestion list (expiring-soon-first)
```

### Domain model (ERD sketch)

```mermaid
erDiagram
    profiles ||--o{ fridge_items : owns
    profiles ||--o{ suggestions_log : requests
    fridge_items {
        uuid id PK
        uuid user_id FK
        text name
        text barcode
        text image_url
        numeric quantity
        text unit
        date expires_at
        timestamptz created_at
    }
    profiles {
        uuid id PK
        text display_name
        timestamptz created_at
    }
    recipes_cache {
        text ingredient_hash PK
        jsonb candidates
        timestamptz expires_at
    }
    suggestions_log {
        uuid id PK
        uuid user_id FK
        jsonb inventory_snapshot
        jsonb ranked_results
        timestamptz created_at
    }
```

`recipes_cache` is intentionally *not* user-scoped — it's keyed by ingredient hash so two users with similar fridges share a cache hit. `suggestions_log` is user-scoped under RLS for traceability and future analytics.

---

## Implementation Units

- U1. **Project scaffolding and tooling**

**Goal:** Establish the Angular workspace, Supabase project link, lint/format/test toolchain, and committed env baseline so every later unit lands on the same foundation.

**Requirements:** R8, R9, R10 (foundation enabling these).

**Dependencies:** None.

**Files:**
- Create: `package.json`, `angular.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.spec.json`
- Create: `.gitignore`, `.env.example`, `.eslintrc.json`, `.prettierrc`, `vitest.config.ts`, `playwright.config.ts`
- Create: `src/main.ts`, `src/index.html`, `src/styles.scss`, `src/app/app.component.ts`, `src/app/app.config.ts`, `src/app/app.routes.ts`
- Create: `src/environments/environment.ts`, `src/environments/environment.development.ts`
- Create: `supabase/config.toml`
- Create: `README.md` (one-screen quickstart)

**Approach:**
- Use `ng new food-app --standalone --style=scss --ssr=false --routing` then convert to mobile-first with Tailwind via `@angular/cli` schematic.
- Add `supabase init` to scaffold the `supabase/` directory and link with `supabase link --project-ref ...` (project ref committed to README, not env).
- Wire ESLint via `ng add @angular-eslint/schematics`, Prettier alongside, and a `lint` npm script. Configure `vitest` builder via `@analogjs/vitest-angular` (or current Angular Vitest builder).
- `.env.example` enumerates: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SPOONACULAR_API_KEY` (server-only, Edge secret), `ANTHROPIC_API_KEY` (server-only, Edge secret). Real `.env` is gitignored.
- Confirm Tailwind tokens align with mobile-first breakpoints (`sm: 480px`).

**Patterns to follow:**
- None local. Mirror Angular standalone-app layout from current Angular docs; mirror Supabase project layout from the Supabase CLI generator output.

**Test scenarios:**
- Test expectation: none — pure scaffolding/config. Behavioral testing begins in U3.

**Verification:**
- `npm run lint`, `npm run build`, and `npm test` all execute successfully against the empty scaffold.
- `supabase start` brings up a local stack; `supabase status` shows healthy services.
- App renders a placeholder home route at `/` when run via `ng serve`.

---

- U2. **Database schema and RLS policies**

**Goal:** Define the v1 schema (`profiles`, `fridge_items`, `recipes_cache`, `suggestions_log`) and lock down access with RLS so no row leaks between users.

**Requirements:** R2, R3, R4, R5, R7, R11.

**Dependencies:** U1.

**Files:**
- Create: `supabase/migrations/20260508000001_initial_schema.sql`
- Create: `supabase/migrations/20260508000002_rls_policies.sql`
- Create: `supabase/migrations/20260508000003_recipes_cache.sql`
- Create: `supabase/seed.sql` (empty placeholder; no v1 seed data)
- Create: `src/app/core/supabase/database.types.ts` (generated, committed)
- Test: `supabase/tests/rls.test.sql` (pgTAP)

**Approach:**
- `profiles(id uuid PK references auth.users on delete cascade, display_name text, created_at timestamptz default now())`. Auto-populate via `auth.users` insert trigger.
- `fridge_items(id uuid PK default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, name text not null, barcode text, image_url text, quantity numeric not null default 1, unit text, expires_at date, created_at timestamptz default now(), updated_at timestamptz default now())`. Index on `(user_id, expires_at)`.
- `recipes_cache(ingredient_hash text PK, candidates jsonb not null, expires_at timestamptz not null)`. No user_id — shared across users. Indexed on `expires_at` for cleanup.
- `suggestions_log(id uuid PK default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, inventory_snapshot jsonb not null, ranked_results jsonb not null, created_at timestamptz default now())`.
- RLS on `profiles`, `fridge_items`, `suggestions_log`: `using (user_id = auth.uid())` for select/update/delete; `with check (user_id = auth.uid())` for insert. `recipes_cache` is service-role-only (Edge Functions read/write with service key; clients have no direct access).
- Run `supabase gen types typescript --local > src/app/core/supabase/database.types.ts` and commit the generated file. Document the regeneration command in `README.md`.

**Execution note:** Add pgTAP coverage for RLS *before* writing any feature code that touches these tables.

**Patterns to follow:**
- Standard Supabase RLS patterns (one policy per `using` predicate, one per `with check`). Service-role table = no user policies + revoke from `anon`/`authenticated`.

**Test scenarios:**
- Happy path: user A inserts a fridge item → user A can SELECT it → user B receives 0 rows when SELECTing same id.
- Edge case: deleting a `auth.users` row cascades and removes user A's `profiles`, `fridge_items`, `suggestions_log` rows.
- Error path: anonymous (anon role) SELECT against `fridge_items` returns 0 rows / permission-denied per RLS.
- Error path: authenticated user attempts UPDATE on another user's `fridge_items` row → 0 rows affected.
- Error path: authenticated user attempts SELECT on `recipes_cache` directly → permission denied.
- Integration: `supabase gen types` produces a `Database` type whose `fridge_items.Row` matches the migration columns.

**Verification:**
- `supabase db reset` applies all three migrations and pgTAP tests pass with zero failures.
- Generated `database.types.ts` compiles when imported by an Angular service stub.

---

- U3. **Authentication: Supabase Auth integration and route guards**

**Goal:** Users can sign up, log in, log out; protected routes are gated by auth state; the Supabase client is reactive to auth changes.

**Requirements:** R1, R2.

**Dependencies:** U1, U2.

**Files:**
- Create: `src/app/core/supabase/supabase.client.ts`
- Create: `src/app/core/auth/auth.service.ts`
- Create: `src/app/core/auth/auth.guard.ts`
- Create: `src/app/features/auth/login.component.ts`
- Create: `src/app/features/auth/signup.component.ts`
- Create: `src/app/features/auth/auth-layout.component.ts`
- Create: `src/app/features/auth/auth.routes.ts`
- Modify: `src/app/app.routes.ts` (wire auth routes, attach guard to `/inventory` and `/suggestions`)
- Test: `src/app/core/auth/auth.service.spec.ts`
- Test: `e2e/auth.spec.ts`

**Approach:**
- Single `SupabaseClient` instance provided via `inject()`; configured with `persistSession: true` and `detectSessionInUrl: true` for OAuth callbacks.
- `AuthService` exposes a `currentUser` signal sourced from `onAuthStateChange`; guard reads the signal synchronously via `toObservable` in route activation.
- Login/signup forms use Angular reactive forms with explicit error messages from `AuthError.message` (no translation layer in v1).
- Google OAuth via `signInWithOAuth({ provider: 'google' })` — included if Google client ID is provided; otherwise email/password is the v1 baseline and OAuth UI is hidden behind a feature flag in `environment.ts`.
- Logout clears session and routes back to `/login`.

**Execution note:** Start with a failing e2e test for the signup → email-confirmation-skip (local Supabase) → land-on-inventory flow.

**Patterns to follow:**
- Standalone-component routing with `loadChildren`/`loadComponent`.
- `inject()` over constructor injection for tree-shakeability.

**Test scenarios:**
- Happy path: valid email/password → signup succeeds → `currentUser` signal becomes non-null → guard allows `/inventory`.
- Happy path: existing user → `signInWithPassword` succeeds → session persists across page reload.
- Edge case: session expires while user is on a protected route → guard redirects to `/login`, preserving the original URL as a `returnTo` query param.
- Error path: invalid credentials → form displays Supabase error message, no navigation.
- Error path: signup with already-registered email → form surfaces "user already exists" error, no silent success.
- Integration: visiting `/inventory` while unauthenticated redirects to `/login?returnTo=/inventory`; logging in then routes back.
- Integration (e2e): signup, log out, log back in — fridge items created in-between persist for the user.

**Verification:**
- E2E `auth.spec.ts` green on local Supabase.
- Manual: refresh on `/inventory` after login keeps the user signed in.
- RLS test (from U2) re-run against the live session confirms isolation holds end-to-end.

---

- U4. **PWA shell, navigation, and responsive layout**

**Goal:** Installable mobile-first shell with a thumb-reachable bottom nav, offline-capable inventory list, and routing scaffold for inventory + suggestions.

**Requirements:** R9, R10.

**Dependencies:** U1, U3.

**Files:**
- Modify: `src/index.html` (theme color, viewport meta)
- Modify: `src/manifest.webmanifest` (name, icons, start_url, display: standalone, theme_color)
- Modify: `src/ngsw-config.json` (cache strategies: app-shell prefetch; runtime cache for `/api`/`/functions/*` with NetworkFirst)
- Create: `src/app/features/shell/home.component.ts`
- Create: `src/app/features/shell/nav-bar.component.ts` (bottom nav: Inventory | Suggestions | Profile)
- Modify: `src/app/app.component.ts` (mounts nav-bar conditionally for authed routes)
- Modify: `src/styles.scss` (Tailwind base, safe-area insets for iOS notch)
- Create: `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/maskable-512.png`

**Approach:**
- `ng add @angular/pwa` to wire service worker and manifest, then customize.
- `ngsw-config.json`: prefetch app shell + icons; runtime cache `/auth/v1/*` is `networkOnly` (security); runtime cache `/rest/v1/fridge_items*` is `networkFirst` with 1-day fallback; runtime cache `/functions/v1/*` is `networkOnly` (server-side compute, no value caching client-side).
- Bottom nav uses `<nav>` with three icons; current route highlighted via `routerLinkActive`. Hidden on auth routes.
- Layout uses Tailwind safe-area utilities (`pb-[env(safe-area-inset-bottom)]`) so the nav doesn't collide with iOS home indicator.

**Patterns to follow:**
- Angular PWA schematic defaults; deviate only where mobile UX requires it.

**Test scenarios:**
- Happy path: build production bundle → `dist/.../ngsw.json` exists and lists app-shell assets.
- Edge case: offline (DevTools throttling: offline) and previously-loaded inventory list → app shell renders, inventory list shows last-cached rows.
- Edge case: maskable icon renders without clipping in Android adaptive-icon viewer.
- Integration (e2e via Playwright): Lighthouse PWA audit (or equivalent) reports installable manifest + service worker.
- Integration: navigating between `/inventory` and `/suggestions` does not flash the nav bar; auth routes hide it entirely.

**Verification:**
- Chrome DevTools "Install" prompt appears for the deployed app.
- Service worker activates on second visit; cached app-shell loads with network throttled to offline.

---

- U5. **Fridge inventory CRUD with expiration tracking**

**Goal:** Authenticated users can add, list, edit, and remove fridge items; the list highlights and prioritizes items expiring within 3 days.

**Requirements:** R3, R4, R5.

**Dependencies:** U2, U3, U4.

**Files:**
- Create: `src/app/features/inventory/inventory.service.ts`
- Create: `src/app/features/inventory/inventory-list.component.ts`
- Create: `src/app/features/inventory/inventory-item-form.component.ts`
- Create: `src/app/features/inventory/inventory.routes.ts`
- Create: `src/app/shared/pipes/expiring-soon.pipe.ts`
- Modify: `src/app/app.routes.ts` (lazy-load inventory feature)
- Test: `src/app/features/inventory/inventory.service.spec.ts`
- Test: `src/app/features/inventory/inventory-list.component.spec.ts`
- Test: `e2e/inventory.spec.ts`

**Approach:**
- `InventoryService` wraps Supabase calls and exposes a `items` signal sorted client-side by `(expires_at asc nulls last, created_at desc)`. Realtime subscription on `fridge_items` to push remote inserts/updates into the signal.
- `InventoryListComponent` renders cards: name, image (fallback to placeholder), quantity, unit, expiration badge. Uses `@for` with `track item.id`.
- `expiring-soon.pipe.ts` returns `'urgent' | 'soon' | 'ok'` based on days-until-expiration (`<= 1`, `<= 3`, otherwise).
- `InventoryItemFormComponent` is a Material bottom sheet (mobile-friendly) with reactive form: name (required), quantity (required, default 1), unit (optional), expires_at (optional date). Submit calls `InventoryService.upsert`.
- Delete uses Material confirm dialog; soft-delete is **not** implemented in v1 (hard delete is fine).

**Patterns to follow:**
- Signals + `toSignal(observable)` for the realtime subscription bridge.
- Reactive forms with `Validators.required` and inline error display.

**Test scenarios:**
- Happy path: add item with name, quantity, expires_at → row appears in list, sorted by expiration.
- Happy path: edit item quantity → list updates without full refresh (signal-driven).
- Happy path: remove item → confirm dialog → row leaves the list.
- Edge case: item with no `expires_at` → sorts to bottom of list, no urgency badge.
- Edge case: item already expired → urgency badge is 'urgent', surfaces at top.
- Edge case: 0 items → empty state renders with "scan a barcode" CTA.
- Error path: Supabase insert fails (RLS misconfig, network) → snackbar shows error, optimistic UI rolls back.
- Error path: invalid form (negative quantity) → submit disabled; inline validator message shown.
- Integration: another browser tab editing the same row triggers realtime update in this tab's list.
- Integration: signing out and back in shows the same items (RLS holds end-to-end).

**Verification:**
- `e2e/inventory.spec.ts` green: signup → add 3 items with varied dates → list order matches expected; delete one; refresh persists.
- Lighthouse perf score >= 90 on inventory route.

---

- U6. **Barcode scanning + OpenFoodFacts lookup**

**Goal:** From the inventory screen, the user opens a camera-based barcode scanner; on a successful scan, the item form pre-fills name and image from OpenFoodFacts and the user only has to fill quantity + expiration.

**Requirements:** R3.

**Dependencies:** U5.

**Files:**
- Create: `src/app/features/inventory/barcode-scanner.component.ts`
- Create: `src/app/features/inventory/openfoodfacts.service.ts`
- Modify: `src/app/features/inventory/inventory-list.component.ts` (FAB launches scanner)
- Modify: `src/app/features/inventory/inventory-item-form.component.ts` (accepts barcode-prefilled `Partial<FridgeItem>` input)
- Test: `src/app/features/inventory/barcode-scanner.component.spec.ts`
- Test: `src/app/features/inventory/openfoodfacts.service.spec.ts`
- Test: `e2e/inventory.spec.ts` (extend with mocked-camera scan flow)

**Approach:**
- Use `@zxing/ngx-scanner` (mature Angular wrapper) as the default barcode lib. Evaluate native `BarcodeDetector` API at implementation time as a progressive-enhancement fallback when supported.
- Scanner component requests camera permission via `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })`; renders `<video>` + ZXing decoder.
- On decode, emit `barcodeScanned` event; parent navigates to item form with prefilled data.
- `OpenFoodFactsService` calls `https://world.openfoodfacts.org/api/v2/product/{barcode}.json` (no key required); returns `{ name?, image_url?, brand? }`. 404 → return minimal `{ barcode }`.
- Closing the scanner releases the camera stream (cleanup on `ngOnDestroy`).

**Patterns to follow:**
- Established by U5: services as injectables exposing signals or thin Promise wrappers.

**Test scenarios:**
- Happy path: known barcode (e.g., common test EAN) → OpenFoodFacts returns product → form pre-fills name and image_url → user adds quantity and saves.
- Happy path: unknown barcode → OpenFoodFacts 404 → form opens with `barcode` populated, name empty, user types it manually.
- Edge case: rapid double-scan (same barcode within 1s) → debounce, only emit once.
- Edge case: scanner opened with no camera permission → show explainer + "open settings" CTA, do not crash.
- Error path: OpenFoodFacts unreachable (network error) → form still opens with barcode, snackbar warns "couldn't fetch product details".
- Error path: malformed OpenFoodFacts response (missing `product` key) → treat as 404 case; do not throw to UI.
- Integration: after a successful scan-and-save, the new item appears in the realtime-driven inventory list (U5 path holds).

**Verification:**
- E2E with a stubbed OpenFoodFacts response confirms the prefill chain.
- Manual: physical barcode scan on a real phone via deployed PWA succeeds.

---

- U7. **Edge Function: recipes-by-ingredients (Spoonacular + cache)**

**Goal:** A Supabase Edge Function takes the user's current ingredient list and returns a candidate recipe list, cached by ingredient hash.

**Requirements:** R7, R8, R11.

**Dependencies:** U2.

**Files:**
- Create: `supabase/functions/recipes-by-ingredients/index.ts`
- Create: `supabase/functions/_shared/cors.ts`
- Create: `supabase/functions/_shared/jwt.ts` (user-id extraction from JWT)
- Test: `supabase/functions/recipes-by-ingredients/index.test.ts` (Deno test)

**Approach:**
- Function expects POST `{ ingredients: string[], dietary?: string[] }`. Authenticates via Supabase-injected JWT; rejects anonymous calls (401).
- Compute `ingredient_hash = sha256(sorted(ingredients) + dietary || '')` in the function.
- SELECT from `recipes_cache` (using service-role client) where `ingredient_hash = ? and expires_at > now()`. On hit → return cached `candidates` JSON.
- On miss → call Spoonacular `GET /recipes/findByIngredients?ingredients=...&number=20&ranking=2&ignorePantry=true` with `SPOONACULAR_API_KEY` from env; UPSERT into `recipes_cache` with `expires_at = now() + interval '6 hours'`; return candidates.
- Spoonacular non-200 → return upstream status with a structured error body; do not silently substitute.
- CORS: allow Angular origin; preflight OK.

**Patterns to follow:**
- Standard Supabase Deno Edge Function shape: `serve(async (req) => {...})` with the shared CORS helper.
- Service-role client for cache writes; **never** for user-data reads in this function (cache is shared, not user-scoped, so this is safe).

**Test scenarios:**
- Happy path (cache miss): valid JWT, 5 ingredients → Spoonacular stub returns 20 candidates → function persists cache row → response contains 20 candidates.
- Happy path (cache hit): same call within 6 hours → no Spoonacular call → response from cache.
- Edge case: empty `ingredients` array → 400 with descriptive error.
- Edge case: ingredient list reordered → still produces same hash (sorted before hashing).
- Error path: missing JWT → 401.
- Error path: Spoonacular returns 402 (quota exceeded) → function returns 503 with body `{ error: 'recipe_provider_unavailable' }`; cache is **not** written.
- Error path: Spoonacular returns 5xx → function retries once with exponential backoff, then 503.
- Integration: cache row persists across function invocations; second user with same ingredients reads from cache.

**Verification:**
- Deno tests pass against a stubbed Spoonacular fetch.
- Local `supabase functions invoke recipes-by-ingredients` returns expected payload.

---

- U8. **Edge Function: personalize-recipes (Anthropic Claude reranking)**

**Goal:** Given a candidate list and the user's full inventory (with expirations), call Anthropic Claude with a structured prompt and return a ranked recipe list weighted toward expiring-soon items.

**Requirements:** R6, R7, R8.

**Dependencies:** U7.

**Files:**
- Create: `supabase/functions/personalize-recipes/index.ts`
- Modify: `supabase/functions/_shared/jwt.ts` (reuse from U7)
- Test: `supabase/functions/personalize-recipes/index.test.ts`

**Approach:**
- Function expects POST `{ candidates: SpoonacularCandidate[], inventory: { name, expires_at }[] }`. Authenticated via JWT.
- Build a Claude prompt: system message describes the ranking task and required output JSON shape; user message embeds the inventory and candidates as JSON.
- Call Anthropic `messages.create` with `claude-opus-4-7` (or current latest Sonnet/Opus per global instructions; Opus 4.7 is the current top-tier model). Use `tool_use` for structured output: tool schema is `{ ranked: [{ recipe_id: number, score: number, reasoning: string }] }`.
- Persist the request + response in `suggestions_log` for the calling user (using JWT-derived user_id).
- Return the ranked array merged with the original candidate metadata so the client gets full recipe info + score + reasoning.

**Execution note:** Implement the prompt iteratively against a fixed fixture set of inventories and candidate payloads; commit fixtures under `supabase/functions/personalize-recipes/fixtures/`.

**Technical design (directional, not implementation):**

```
INPUT (Edge Function body):
{
  "candidates": [{ "id": 12345, "title": "Tomato Soup", "usedIngredients": [...], "missedIngredients": [...] }, ...],
  "inventory":  [{ "name": "tomato", "expires_at": "2026-05-10" }, { "name": "basil", "expires_at": "2026-05-09" }, ...]
}

CLAUDE TOOL SCHEMA:
{
  "name": "rank_recipes",
  "input_schema": {
    "type": "object",
    "properties": {
      "ranked": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "recipe_id":  { "type": "integer" },
            "score":      { "type": "number", "minimum": 0, "maximum": 1 },
            "reasoning":  { "type": "string" }
          },
          "required": ["recipe_id", "score", "reasoning"]
        }
      }
    },
    "required": ["ranked"]
  }
}

OUTPUT (returned to client):
[ { ...spoonacularRecipe, score, reasoning }, ... sorted by score desc ]
```

**Patterns to follow:**
- Established by U7: same Edge Function shape, shared CORS + JWT helpers.

**Test scenarios:**
- Happy path: 10 candidates + 5-item inventory with one item expiring tomorrow → top-ranked recipe uses that ingredient.
- Edge case: inventory with no expiring items → ranking falls back to ingredient-coverage heuristic.
- Edge case: candidate list of 1 → returned as the only entry, score capped at 1.
- Edge case: empty candidate list → return `[]` without calling Anthropic (save the call).
- Error path: Anthropic returns 429 → Edge Function 503 with body `{ error: 'personalization_unavailable' }`; suggestions_log records the failure.
- Error path: Anthropic returns malformed tool output → function falls back to returning candidates in original order with `score = null, reasoning = 'fallback'`; logs warning.
- Error path: missing JWT → 401.
- Integration: after a successful personalize call, `suggestions_log` has a new row with the user's `inventory_snapshot` and `ranked_results`.

**Verification:**
- Deno tests pass against fixture inventories + stubbed Anthropic responses.
- Manual: `supabase functions invoke personalize-recipes` with a canned payload returns sensibly ranked output.

---

- U9. **Suggestions UI: list, detail, and expiring-soon prioritization**

**Goal:** Authenticated user taps "Suggest recipes," sees a ranked list with expiring-soon ingredients highlighted, opens a recipe detail view, and can mark a recipe as cooked (decrements used ingredients in the fridge — stretch).

**Requirements:** R5, R6, R7.

**Dependencies:** U5, U7, U8.

**Files:**
- Create: `src/app/features/suggestions/suggestions.service.ts`
- Create: `src/app/features/suggestions/suggestions-list.component.ts`
- Create: `src/app/features/suggestions/recipe-detail.component.ts`
- Create: `src/app/features/suggestions/suggestions.routes.ts`
- Modify: `src/app/app.routes.ts` (lazy-load `/suggestions`)
- Test: `src/app/features/suggestions/suggestions.service.spec.ts`
- Test: `src/app/features/suggestions/suggestions-list.component.spec.ts`
- Test: `e2e/suggestions.spec.ts`

**Approach:**
- `SuggestionsService.refresh()` reads current inventory (from `InventoryService`), invokes Edge Function `recipes-by-ingredients`, then `personalize-recipes`, exposes results as a signal.
- List card shows recipe image, title, score, reasoning (one-line), and a colored chip for each expiring-soon ingredient the recipe uses.
- Detail view shows full ingredient list, missing-from-fridge items (highlighted), and a Spoonacular-attributed instructions section (link out for full instructions if they aren't included in the candidate metadata, to respect Spoonacular ToS).
- Loading state: skeleton cards. Error state: explicit error card with retry CTA. Empty state (0 candidates): "Add more items to your fridge" CTA.
- Stretch in this unit: "I cooked this" button — best-effort decrement of `quantity` for matched fridge items (same name + unit). If a match is ambiguous, no-op and toast "Mark items as used in inventory."

**Patterns to follow:**
- Established by U5: signal-driven lists, Material atoms wrapped in Tailwind layout.

**Test scenarios:**
- Happy path: 3 fridge items, one expiring tomorrow → tap Suggest → top result references the expiring item; chip is visible on the card.
- Happy path: tap a card → detail view opens with full ingredient list and missing items highlighted.
- Edge case: empty fridge → call short-circuits (no Edge Function calls) and empty state renders.
- Edge case: 0 candidates from Spoonacular → empty state with "broaden your fridge" CTA.
- Error path: `recipes-by-ingredients` returns 503 → list shows error card with retry; service logs structured error.
- Error path: `personalize-recipes` returns 503 → fall back to Spoonacular's natural ordering, surface a banner "AI ranking unavailable, showing best matches by ingredient overlap."
- Edge case: "I cooked this" with ambiguous ingredient name match → no decrement; toast informs user.
- Integration (e2e): full path — log in, ensure 3 items, tap Suggest, see ranked list, open detail; mocking both Edge Functions.

**Verification:**
- E2E green with both Edge Functions mocked at the network layer.
- Manual smoke test against deployed Supabase project with real Spoonacular + Anthropic keys returns a sensible top-3.

---

## System-Wide Impact

- **Interaction graph:** App auth state (`AuthService.currentUser` signal) feeds the route guard, the Supabase client header (`Authorization`), and conditional nav rendering. Inventory state feeds suggestions. Both Edge Functions read user identity from the JWT, never from the request body.
- **Error propagation:** Edge Functions return structured `{ error, code }` on failure. Angular services translate these into typed errors at the service layer and into snackbar/banner messages at the component layer. RLS-blocked queries surface as zero rows, *not* as error toasts (don't leak existence).
- **State lifecycle risks:**
  - `recipes_cache` is unbounded if not pruned; add a periodic Supabase scheduled function (deferred to ops follow-up) or rely on `expires_at` checks at read time + opportunistic cleanup. v1 ships with read-time TTL only.
  - Realtime subscriptions on `fridge_items` must be torn down on logout to prevent leaks across user sessions on shared devices.
  - PWA service-worker cache for `/rest/v1/fridge_items*` must be invalidated on logout (clear caches in logout flow) to prevent next user from seeing stale data.
- **API surface parity:** Both Edge Functions follow the same auth/CORS/error shape; future functions (e.g., shopping list) inherit the `_shared/` helpers.
- **Integration coverage:** Three integration paths require explicit e2e tests because mocks alone won't prove them: signup → RLS isolation; barcode scan → realtime list update; suggest → both Edge Functions → ranked list rendering.
- **Unchanged invariants:** None — this is greenfield. The plan establishes invariants for later work: (a) all DB access goes through the typed Supabase client; (b) no third-party API key ever lands in `environment.ts`; (c) every table with `user_id` has matching RLS.

---

## Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| **No manual entry fallback in v1**: barcode scanning fails for produce, leftovers, bulk goods (a large fraction of real fridge contents). Users may abandon the app on first use when they can't add an apple. | Tracked under Deferred. Inventory item form in U5 already handles all fields; exposing a "Add manually" button is a 1-2 hour follow-up. Strongly recommend adding before public release; flagged at U5 verification. |
| **Spoonacular free-tier quota (~150 req/day)**: a single active user could exhaust it. | `recipes_cache` keyed by ingredient-hash (U7) shares hits across users; default 6h TTL. Plan to upgrade tier before broader release. Edge Function returns explicit 503 on quota, so client handles it cleanly. |
| **Anthropic API cost**: every suggest action triggers a Claude call. | Same `recipes_cache` covers candidate fetch but not personalization. Add a second cache keyed by `(ingredient_hash + inventory_expirations_hash)` if per-suggestion spend becomes painful — deferred to operational follow-up. |
| **Camera permission denial on iOS Safari**: PWA camera access has historically been quirky on iOS. | Detect denied state in U6 and render an explainer with `Settings > Safari > Camera` instructions. Test on real iOS device before each release. |
| **OpenFoodFacts rate limits / coverage**: small or regional brands may not be in the DB. | Already fall back to barcode-only prefill (user types name). Consider a fallback to Spoonacular's product endpoint as a follow-up. |
| **RLS misconfiguration leaking user data**: greenfield projects often ship policies that pass tests but miss an UPDATE or DELETE path. | pgTAP tests in U2 cover SELECT/UPDATE/DELETE/INSERT for both authed and anon roles. Re-run on every migration. CI gate. |
| **Service-role key exposure**: Edge Functions hold the service-role key. A bug that echoes the env into a response would be catastrophic. | Logging discipline — never log full request env. Add a CI grep for `SERVICE_ROLE_KEY` in code paths that build response bodies. |
| **PWA service-worker stale data after logout**: next user on shared device sees prior user's cached data. | U4: logout flow clears caches and unregisters runtime caches for `/rest/v1/*`. E2E test covers this. |
| **Vendor concentration on Spoonacular + Anthropic**: outage of either disables core feature. | Both Edge Functions return graceful 503 with structured fallback messaging. Consider provider-agnostic adapters if we re-platform later — non-goal in v1. |

---

## Documentation / Operational Notes

- `README.md`: one-screen quickstart — `pnpm install`, `supabase start`, `supabase db reset`, `supabase functions serve`, `ng serve`. Include the env-var checklist.
- `supabase/migrations/README.md` (optional): how to regenerate `database.types.ts` after schema changes. Single sentence + the command.
- Before public release: rotate Anthropic and Spoonacular keys; verify they exist as Edge Function secrets via `supabase secrets list`, never in the Angular bundle.
- Hosting: Angular static build deploys to any CDN (Vercel, Netlify, Cloudflare Pages). Supabase project hosts DB + Edge Functions. No separate backend to operate.
- Monitoring: enable Supabase logs for Edge Functions; add a one-line structured-log helper in `_shared/log.ts` so suggestions_log + Edge Function logs can be correlated by `request_id`.

---

## Sources & References

- Angular standalone components, signals, and PWA schematic — Angular official docs.
- Supabase Auth, Row Level Security, Edge Functions, type generation — Supabase official docs.
- `@zxing/ngx-scanner` — Angular wrapper for barcode scanning.
- OpenFoodFacts API v2 — `https://wiki.openfoodfacts.org/API`.
- Spoonacular `findByIngredients` — Spoonacular API docs.
- Anthropic Claude `messages.create` with tool use for structured output — Anthropic API docs.
- Global user instructions (CLAUDE.md): always check lint errors; prefer Supabase-generated types over hand-rolled types; use context7 MCP for live framework docs at implementation time.

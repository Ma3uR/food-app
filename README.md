# food-app

Angular PWA + Supabase backend for tracking what's in your fridge and getting AI-personalized recipe suggestions from a hybrid Spoonacular + Anthropic Claude pipeline.

## Stack

- **Frontend:** Angular 21 (standalone + signals), Tailwind CSS, Angular Material, PWA service worker
- **Backend:** Supabase (Postgres + Auth + Edge Functions)
- **External services:** Spoonacular (recipe candidates), Anthropic Claude (personalization), OpenFoodFacts (barcode → product)
- **Tooling:** pnpm, ESLint flat config, Prettier, Vitest, Playwright

## Quickstart

```bash
pnpm install               # install dependencies
cp .env.example .env       # fill in SUPABASE_URL + SUPABASE_ANON_KEY after supabase start
supabase start             # boots local Postgres, Auth, Storage, Edge Functions (requires Docker)
supabase db reset          # apply migrations + seed data (added in U2)
pnpm start                 # ng serve at http://localhost:4200
```

### Generate Supabase types

After any migration change:

```bash
pnpm supabase:gen-types
```

This writes `src/app/core/supabase/database.types.ts` (committed). The Angular client uses these generated types — do not hand-roll DTOs.

### Edge Function secrets

Spoonacular and Anthropic API keys must live in Supabase, not in the browser bundle:

```bash
supabase secrets set SPOONACULAR_API_KEY=xxx
supabase secrets set ANTHROPIC_API_KEY=xxx
```

## Scripts

| Command | What it does |
|---------|--------------|
| `pnpm start` | Dev server on `:4200` |
| `pnpm build` | Production build |
| `pnpm test` | Unit tests (Vitest via `@angular/build:unit-test`) |
| `pnpm test:e2e` | Playwright e2e tests |
| `pnpm lint` | ESLint over `src/` |
| `pnpm format` | Prettier write |
| `pnpm supabase:start` | Local Supabase stack |
| `pnpm supabase:reset` | Reset local DB + reapply migrations |
| `pnpm supabase:gen-types` | Regenerate TypeScript types from local schema |

## Project structure

See [`docs/plans/2026-05-08-001-feat-fridge-recipe-app-plan.md`](docs/plans/2026-05-08-001-feat-fridge-recipe-app-plan.md) for the architecture plan and `Output Structure` tree.

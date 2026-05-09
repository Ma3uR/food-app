---
title: "feat: Apply food-app design system across every screen"
type: feat
status: active
date: 2026-05-09
origin: design components/
---

# feat: Apply food-app design system across every screen

## Summary

Reskin every existing screen of the food-app PWA against the design package in `design components/` — adopt the warm off-white + olive accent palette, the Inter type scale, the Lucide-style icon set, and the documented component patterns (Button, Input, Badge, AppBar, IconBtn, BottomNav, FAB, ItemRow). Build a small set of reusable Angular primitives that mirror the design system, then convert each route in turn (auth → inventory → scan → form → suggestions → detail) so behavior is preserved while the surface changes wholesale.

---

## Problem Frame

The app shipped functionally complete in plan `docs/plans/2026-05-08-001-feat-fridge-recipe-app-plan.md`, but with a placeholder Tailwind palette, no real design language, and unstyled-feeling forms and lists. The user has now produced a complete design package — `design components/index.html` is the entry point, with `tokens.jsx`, `components.jsx`, `screens.jsx`, and `design-system.jsx` as authoritative artifacts. Every screen, every state, every shared primitive is mocked, and a `tailwind.config.js` extend block is included verbatim.

The goal is to bring the running app into visual parity with that package without changing routes, services, RLS, or Edge Functions. The pain to remove: the app currently looks like ad-hoc Tailwind utilities; after this plan, it should feel like a calm, designed kitchen tool that an end user would actually open on their phone.

---

## Requirements

- R1. Adopt the design tokens verbatim — colors, type scale, spacing, radii, shadows — into `tailwind.config.js` and global styles.
- R2. Load Inter (4 weights) and use it as the app's primary font, with the documented system fallback stack.
- R3. Ship a Lucide-style icon component covering the ~30 named icons used in the design.
- R4. Ship reusable primitives — Button, Input, Badge, ItemCard, SectionLabel, Skeleton — that match the design specs (sizes, variants, focus rings, disabled states).
- R5. Ship app chrome — AppBar (title + subtitle + leading + trailing slots), IconBtn (44pt), FAB (extended pill on a colored shadow), BottomNav with active-indicator strip and safe-area inset.
- R6. Reskin /login and /signup against `AuthShell` — wordmark, big welcome heading, supporting line, divider with "OR", optional Google button, footer link, plus error and loading states.
- R7. Reskin /inventory list — split into "Use soon" (urgent + soon items) and "Pantry" (ok items) sections, ItemCard rows with image placeholder, urgency Badge with dot, FAB-extended "Scan", AppBar subtitle "X items · Y expiring soon", plus empty/loading/error states. The error state surfaces the cached list dimmed below the error card.
- R8. Reskin the item form bottom sheet — grabber, "From scan" success badge or "Manual" neutral badge, monospace barcode strip, name/quantity/unit/expires inputs, two-button footer. Cover prefilled, edit, and manual modes.
- R9. Reskin the confirm-remove dialog — soft-red icon header, named-item title, dual buttons (secondary cancel + danger confirm).
- R10. Reskin /inventory/scan — full-screen black, glass close + settings buttons, animated reticle with corner brackets and scan-line, hint pill, plus dark-overlay variants for permission denied / browser unsupported / decoding error.
- R11. Reskin /suggestions — recipe cards with 16:9 image hero, title, "X from your fridge · Y to buy" meta, AI-reasoning callout in `accent-soft`, urgency chips with flame icon. Cover degraded (amber banner), loading (3 skeleton cards), empty-fridge, no-candidates, error states.
- R12. Reskin /suggestions/:id detail — chevron-back app bar, 16:9 hero, urgency + time chips, big recipe title, AI-reasoning callout, "Ingredients you have" + "You'll also need" lists with Lucide check / cart icons, two CTAs (primary external recipe link + secondary "I cooked this").
- R13. Status quo invariants: no Supabase service / RLS / Edge Function changes, no route changes, no behavior changes (all existing unit + e2e tests still pass), accessibility preserved (44pt minimum tap targets, focus rings, AA contrast on every text-on-bg pair).

---

## Scope Boundaries

- No new product behavior — this is purely a visual + component-layer change. Anything that would alter business logic (search, filtering, household sharing) is out.
- No dark mode in v1. Light-only palette is the design's explicit choice; the package notes a paired dark palette is "ready" but not delivered (open question 1).
- No new screens — Profile is in the bottom nav per the design but no Profile screen is mocked. We render a placeholder route only.
- No animation library — keep CSS-only transitions (150–200ms) per the existing app's posture.
- No icon library dependency — port the ~30 SVG paths from `tokens.jsx` directly so we keep zero new runtime weight.
- No design-token regeneration / Figma sync tooling — the design source of truth is `design components/` for now; downstream tooling is a follow-up.

### Deferred to Follow-Up Work

- **Manual entry flow**: The design includes a "Manual" item-form mode (used when a barcode lookup misses) but the current app has no entry point that opens the form without a barcode. Cover the visual treatment of the form in U7 so it's reachable from `barcode-scanner` no-match path; expose an explicit "Add manually" route or list affordance in a follow-up.
- **Search affordance**: The inventory `AppBar` `trailing` shows a search icon next to sign-out. Wire up the icon visually but defer search-screen routing to a separate feature.
- **Profile screen**: BottomNav has three tabs but `/profile` has no design. Add a placeholder route that renders a minimal "Coming soon" so the nav doesn't dead-end; full design + functionality is deferred.
- **`success` and `ink-subtle` AA contrast**: The design notes both colors drop below WCAG AA on body-text. Restrict to icons/decorative usage in this pass; revisit a paired text shade if needed.
- **Visual regression test infrastructure** (Playwright screenshot snapshots per screen × state) — light coverage in this plan via existing e2e tests; a full snapshot harness is its own follow-up.

---

## Context & Research

### Relevant Code and Patterns

- `tailwind.config.js` — currently has placeholder `urgent`/`soon`/`ok` colors and a `sm: 480px` breakpoint. Replace `theme.extend` with the design's verbatim block.
- `src/styles.scss` — currently `@tailwind base/components/utilities` plus iOS safe-area inset padding. Will absorb the Inter `@import` and any base-layer rules (e.g., body background).
- `src/app/shared/pipes/expiring-soon.pipe.ts` — already returns `'urgent' | 'soon' | 'ok'` with a 1-day / 3-day threshold matching the design's `daysLeft <= 1` / `<= 3` rule. Keep as-is.
- `src/app/shared/ui/confirm-dialog.component.ts` — currently a Material dialog with plain text. Reskin in U9.
- `src/app/features/shell/nav-bar.component.ts` — three-item nav with emoji icons. Replace icons with Lucide-style components and add the active-tab indicator strip.
- `src/app/features/auth/auth-layout.component.ts` and `login.component.ts` / `signup.component.ts` — currently minimal Tailwind forms. Replace with `AuthShell` mockup output.
- `src/app/features/inventory/inventory-list.component.ts` — flat sorted list. Will split into "Use soon" / "Pantry" sections in U6.
- `src/app/features/inventory/inventory-item-form.component.ts` — Material bottom sheet with reactive form. Restructure in U7 with the grabber + barcode-strip + product-preview-row + footer treatment.
- `src/app/features/inventory/barcode-scanner.component.ts` — currently uses raw `<video>` with state-driven overlays. Restyle in U10 with glass buttons + animated reticle + dark-overlay error cards.
- `src/app/features/suggestions/suggestions-list.component.ts` and `recipe-detail.component.ts` — list cards + detail view. Restyle in U11 and U12.
- `eslint.config.js` already excludes `database.types.ts`; new shared UI files get lint coverage automatically.

### Institutional Learnings

- None yet — `docs/solutions/` is empty.

### External References

- `design components/index.html` — entry point that wires the canvas; serves as the visual TOC for every artboard.
- `design components/tokens.jsx` — the color/type/spacing/icon source of truth.
- `design components/components.jsx` — Button / Input / Badge / AppBar / IconBtn / BottomNav / FAB / ItemRow / SectionLabel / Phone / Skeleton specs.
- `design components/screens.jsx` — every page and every state, ready to translate to Angular templates.
- `design components/design-system.jsx` — Brand voice card, color WCAG annotations, full Tailwind config block, state catalog, open questions.

### Design open questions surfaced (preserved here, not silently dropped)

These come straight from the design's `OpenQuestionsCard`. We resolve some in this plan; others stay deferred:

1. Dark mode — **Deferred** (light-only v1).
2. "Wrong barcode? Edit anyway" escape hatch — **Resolved**: covered by the form's `manual` mode in U7.
3. Recipe ingredient canonicalization — **Deferred to implementation** (Spoonacular returns canonical names; matching is best-effort).
4. Degraded-banner persistence — **Resolved**: persist for the session; auto-dismiss when next refresh succeeds (matches current `SuggestionsService` behavior).
5. "I cooked this" semantics — **Status quo**: existing best-effort decrement preserved.
6. Soon-threshold tunable — **Deferred** (3-day default stands).
7. Photo fallback when OFF returns no image — **Resolved**: gallery icon in tinted square per `ItemRow` design.
8. Empty-fridge on /suggestions — **Resolved**: CTA points back to `/inventory/scan` per the design's empty state.

---

## Key Technical Decisions

- **Reskin in place, no folder rename**: Reuse existing component file paths so git diffs stay reviewable as visual refactors. The shared UI primitives go under `src/app/shared/ui/` next to the existing `confirm-dialog.component.ts`.
- **Standalone Angular components, no UI library swap**: Keep Angular Material's `MatBottomSheet`, `MatDialog`, `MatSnackBar` as host primitives — they handle a11y / focus management / scroll lock. Override their visual chrome with class-based Tailwind styling and CDK overlay panel-class hooks. The design's bottom-sheet and dialog mockups are visually achievable on top of CDK without rolling a custom overlay system.
- **Icons inlined as a single `IconComponent` with a `name` input** — exactly mirrors the design's `Icon` factory in `tokens.jsx`. The component owns a private `paths` map keyed by name; passing an unknown name renders nothing rather than throwing. Tree-shaking is fine because all icons are referenced in templates.
- **Inter from Google Fonts via preconnect + stylesheet `<link>`** — same as `design components/index.html`. Avoids bundling the font and keeps initial-bundle weight unchanged.
- **CSS variables NOT used** — colors are exposed only through Tailwind utility classes. The design's tokens are static; CSS custom properties would add indirection without benefit and complicate Tailwind's JIT.
- **Buttons as a single `app-button` standalone component** with `variant` (`primary | secondary | danger | ghost`) and `size` (`sm | md | lg`) inputs, content-projecting children — directly mirrors the design's React `Button` API. Keeps CTAs visually consistent across screens.
- **`ItemCard` extracted from inline list template** — the inventory list currently inlines its row markup. Extract a `<app-item-card>` standalone component that takes a `FridgeItem` and renders the design's row exactly. Reused in inventory list, item-form preview row, and the dimmed background of the bottom-sheet artboards.
- **Inventory grouping computed in the component, not the service** — `InventoryService.items()` stays as today (flat sorted list); a `computed` signal in `InventoryListComponent` partitions into `useSoon` and `pantry` arrays based on the `expiring-soon` urgency. Keeps service logic stable and isolates presentation concerns.
- **`success` and `ink-subtle` reserved for icons/decoration only** — per the design's WCAG annotation, never use them for body text. Lint comment + code-review reminder in U2/U3.
- **Lucide-stroke 1.75 default, with 2.0 for active states** — matches the design's `Icon` defaults; expose `stroke` as an optional input.

---

## Open Questions

### Resolved During Planning

- **Component file naming**: New shared primitives under `src/app/shared/ui/` (e.g., `button.component.ts`, `badge.component.ts`); naming follows existing `confirm-dialog.component.ts`.
- **Sheet/dialog rendering**: Keep CDK overlay (Material `MatBottomSheet` / `MatDialog`); reskin via `panelClass` + Tailwind on the inner template.
- **Where Inter loads**: A `<link rel="stylesheet">` in `src/index.html`, not via `@import` in `styles.scss` (avoids the FOIT-on-first-render that `@import` causes).
- **Icon registry shape**: Single component, name-keyed `paths` map, no separate per-icon component file.

### Deferred to Implementation

- Whether the `BottomNav` icon stroke transition needs an animation (mocked as a static state change in the design — animate only if it feels janky during integration).
- Final character count limits before the inventory `AppBar` subtitle text wraps awkwardly on narrow viewports.
- Whether `SectionLabel` needs `aria-label` or a real `<h2>` for screen readers — pick during implementation per a11y testing.
- Whether the scanner reticle's CSS animation should respect `prefers-reduced-motion`.

---

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

The component layer below the primitives is unchanged. The plan rebuilds the **chrome** (token layer + primitives + app shell) once, then walks each route swapping its template against the new chrome.

```
┌─────────────────────────────────────────────────────────────┐
│  Token layer  (U1)                                          │
│  tailwind.config.js  ·  styles.scss  ·  Inter <link>        │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  Primitives  (U2 icons · U3 forms/badges · U4 chrome)       │
│  app-icon · app-button · app-input · app-badge ·            │
│  app-section-label · app-skeleton · app-empty-state ·       │
│  app-item-card · app-app-bar · app-icon-btn · app-fab ·     │
│  reskinned bottom-nav                                       │
└────────────────────────┬────────────────────────────────────┘
                         │
       ┌─────────────────┼──────────────────┬──────────────┐
       ▼                 ▼                  ▼              ▼
   Auth (U5)      Inventory (U6+U7+U9)   Scan (U10)   Suggest (U11+U12)
   login/signup   list / form / dialog    camera       list / detail
```

Per-route work is independent of every other route once U1–U4 land — each screen unit can ship as its own commit / atomic PR.

---

## Output Structure

```
src/
├── index.html                              (modify: Inter <link>, theme-color)
├── styles.scss                             (modify: base layer, body bg, focus rings)
├── tailwind.config.js                      (modify: extend block from design)
└── app/
    ├── shared/
    │   └── ui/
    │       ├── icon.component.ts           (new)
    │       ├── icon.component.spec.ts      (new)
    │       ├── icon.paths.ts               (new — inlined SVG path map)
    │       ├── button.component.ts         (new)
    │       ├── button.component.spec.ts    (new)
    │       ├── input-field.component.ts    (new)
    │       ├── badge.component.ts          (new)
    │       ├── section-label.component.ts  (new)
    │       ├── skeleton.component.ts       (new)
    │       ├── empty-state.component.ts    (new)
    │       ├── item-card.component.ts      (new)
    │       └── confirm-dialog.component.ts (modify)
    └── features/
        ├── shell/
        │   ├── nav-bar.component.ts        (modify)
        │   ├── app-bar.component.ts        (new)
        │   ├── icon-btn.component.ts       (new)
        │   └── fab.component.ts            (new)
        ├── auth/
        │   ├── auth-layout.component.ts    (modify)
        │   ├── login.component.ts          (modify)
        │   └── signup.component.ts         (modify)
        ├── inventory/
        │   ├── inventory-list.component.ts        (modify)
        │   ├── inventory-item-form.component.ts   (modify)
        │   └── barcode-scanner.component.ts       (modify)
        └── suggestions/
            ├── suggestions-list.component.ts (modify)
            └── recipe-detail.component.ts    (modify)
```

---

## Implementation Units

- U1. **Design tokens, fonts, and global styles**

**Goal:** Replace placeholder Tailwind palette with the design's verbatim `theme.extend` block; load Inter; refresh global base styles and body background.

**Requirements:** R1, R2, R13.

**Dependencies:** None.

**Files:**
- Modify: `tailwind.config.js`
- Modify: `src/styles.scss`
- Modify: `src/index.html`
- Test: `src/app/shared/pipes/expiring-soon.pipe.spec.ts` (verify still passes — no behavioral change expected)

**Approach:**
- Replace `theme.extend` with the design's block from `design components/design-system.jsx` `TailwindConfigCard` — colors with nested DEFAULT/soft/deep keys, fontFamily, fontSize tokens with `[size, {lineHeight, fontWeight}]`, spacing 1–10, radius sm→pill, boxShadow card/sheet/focus/fab.
- `src/index.html`: add `<link rel="preconnect">` to fonts.googleapis.com / fonts.gstatic.com, `<link rel="stylesheet">` for Inter weights 400/500/600/700.
- `src/styles.scss`: set body background to `bg`, font-family to the Tailwind sans stack, keep iOS safe-area insets, add `:focus-visible` ring using `shadow-focus`.
- Verify that any existing component classes referencing the old `urgent`/`soon`/`ok` token names continue to compile; rename references to new names (`bg-urgent`, `bg-soon`, etc. now resolve through nested DEFAULT/soft naming).

**Patterns to follow:**
- Existing `tailwind.config.js` shape (extend, not replace).
- Existing `styles.scss` ordering (base → utilities; safe-area at bottom).

**Test scenarios:**
- Happy path: `pnpm build` succeeds; `pnpm lint` clean.
- Happy path: every existing component template still resolves Tailwind classes (manual visual smoke against `pnpm start`).
- Edge case: dev server hot-reload picks up token change without restart.

**Verification:**
- `pnpm build` produces output without missing-token warnings.
- Body background renders as warm off-white (`#FAF7F2`); inspecting any text node shows Inter being used.
- Focus ring on a button is the 4px `accent-soft` shadow.

---

- U2. **Icon component and path registry**

**Goal:** Single Angular `<app-icon>` component that renders any of the ~30 named icons from `tokens.jsx`'s `Icon` factory.

**Requirements:** R3, R13.

**Dependencies:** U1.

**Files:**
- Create: `src/app/shared/ui/icon.paths.ts`
- Create: `src/app/shared/ui/icon.component.ts`
- Create: `src/app/shared/ui/icon.component.spec.ts`

**Approach:**
- `icon.paths.ts` exports a typed `IconName` union and a `Record<IconName, SVGPath[]>` keyed by name; each entry holds the raw `path`/`circle`/`rect` data + per-element overrides (some icons mix outline strokes with filled shapes — Google logo for example).
- `IconComponent` is a standalone OnPush component with inputs `name`, `size = 24`, `stroke = 1.75`, `color = currentColor`. Renders an inline `<svg viewBox="0 0 24 24">` with the path map's elements.
- Default `stroke-linecap` and `stroke-linejoin` are `round`, matching the design.
- For unknown `name`, render an empty `<svg>` (no throw) so design typos don't crash the page.

**Patterns to follow:**
- Existing standalone-component pattern from `confirm-dialog.component.ts`.
- ChangeDetectionStrategy.OnPush per project convention.

**Test scenarios:**
- Happy path: `<app-icon name="scan" />` renders an `<svg>` with the `scan` icon's paths.
- Happy path: passing `size=18 stroke=2` produces `width=18 height=18` and `stroke-width=2` on inner paths.
- Edge case: `<app-icon name="not-a-real-icon" />` renders an empty SVG without throwing.
- Edge case: passing `color="#dc2626"` paints stroke `#dc2626`, leaving fill `none`.
- Integration: a host component using `<app-icon name="trash" />` inside a `MatButton` does not break Material's a11y attributes (smoke check).

**Verification:**
- All icon names referenced by `screens.jsx` (plus, x, scan, chevR/L/D, refresh, trash, edit, check, search, alert, clock, settings, logout, fridge, sparkle, user, eye, google, lock, arrowR, camera, book, flame, info, check2, wifi, cart, gallery, barcode) render correctly in a Storybook-style harness page (added under `/dev/icons` route only in non-production builds, optional).
- Vitest icon spec passes.

---

- U3. **Form and content primitives — Button, Input, Badge, SectionLabel, Skeleton, EmptyState**

**Goal:** Reusable primitives with the documented variant matrix, used by every later unit.

**Requirements:** R4, R13.

**Dependencies:** U1, U2.

**Files:**
- Create: `src/app/shared/ui/button.component.ts`
- Create: `src/app/shared/ui/button.component.spec.ts`
- Create: `src/app/shared/ui/input-field.component.ts`
- Create: `src/app/shared/ui/badge.component.ts`
- Create: `src/app/shared/ui/section-label.component.ts`
- Create: `src/app/shared/ui/skeleton.component.ts`
- Create: `src/app/shared/ui/empty-state.component.ts`

**Approach:**
- `ButtonComponent` (`<app-button>`): inputs `variant: 'primary' | 'secondary' | 'danger' | 'ghost'`, `size: 'sm' | 'md' | 'lg'`, `leading?: IconName`, `trailing?: IconName`, `full?: boolean`, `disabled?: boolean`. Wraps a `<button>` content-projecting the label text. Sizes match the design (sm 36/14/14, md 48/15/18, lg 52/16/22). Variant tokens exactly match the design.
- `InputFieldComponent` (`<app-input-field>`): inputs `label`, `hint`, `error`, `focused?`, `trailing?: TemplateRef`, plus a `formControl` input for reactive forms. Focus state stacks the 4px `accent-soft` ring; error state swaps border to `urgent` and shows error text below. Custom-control-value-accessor wired so existing reactive forms keep working without changes to login/signup form structure.
- `BadgeComponent`: inputs `tone: 'urgent' | 'soon' | 'accent' | 'neutral' | 'success'`, `soft = true`, `dot?: boolean`, `leading?: IconName`, `size: 'sm' | 'md'`. Pill border-radius, micro type, optional 6px dot.
- `SectionLabelComponent`: uppercase 11px label with optional count chip; content-projects an action slot.
- `SkeletonComponent` (`<app-skeleton>`): inputs `width`, `height`, `rounded` (radius name); CSS keyframe `skel` animation injected once at component load.
- `EmptyStateComponent`: round-tinted icon disc + h2 + paragraph + content-projected CTA. Used by inventory empty, suggestions empty-fridge, and suggestions no-candidates.

**Execution note:** Implement test-first for `ButtonComponent` and `BadgeComponent` — variant matrices are easy to regress and easy to assert.

**Patterns to follow:**
- `confirm-dialog.component.ts` for component shape.
- Existing reactive-form integration in `login.component.ts` for ControlValueAccessor reference.

**Test scenarios:**
- Happy path (Button): primary/secondary/danger/ghost variants apply the expected Tailwind classes; size sm/md/lg apply the expected heights; leading + trailing icons render in the correct order.
- Happy path (Badge): each tone renders the correct background + ink color; `soft=false` swaps to solid + white ink for `urgent` and `soon`; `dot` adds a 6px circle.
- Happy path (Input): wrapping a reactive `FormControl` shows its value; setting `focused` shows the focus ring; passing `error="Required"` shows the error text and red border.
- Edge case (Button): `disabled` reduces opacity to 50% and prevents click.
- Edge case (Input): empty value with no error shows placeholder and no hint; error clears when control becomes valid.
- Edge case (Skeleton): pass `width="60%"` renders a percentage-width pulse; default radius is `sm`.
- Edge case (EmptyState): no projected CTA still renders the icon disc + heading + paragraph cleanly.
- Integration (Button): wrapped inside a reactive form `<form (ngSubmit)>`, `type="submit"` triggers submit; `disabled` prevents it.
- Integration (Input): a `FormControl(['', Validators.required])` shows error after `markAsTouched` only — matches existing login/signup UX expectations.

**Verification:**
- All new specs in U3 pass.
- Existing `auth.service.spec.ts`, `inventory.service.spec.ts`, `suggestions.service.spec.ts`, `expiring-soon.pipe.spec.ts`, `app.spec.ts` still pass unchanged.

---

- U4. **App chrome — AppBar, IconBtn, FAB, BottomNav (re-skin)**

**Goal:** Stable chrome the inventory and suggestions screens mount inside.

**Requirements:** R5, R13.

**Dependencies:** U1, U2, U3.

**Files:**
- Create: `src/app/features/shell/app-bar.component.ts`
- Create: `src/app/features/shell/icon-btn.component.ts`
- Create: `src/app/features/shell/fab.component.ts`
- Modify: `src/app/features/shell/nav-bar.component.ts`
- Modify: `src/app/app.routes.ts` (add `/profile` placeholder route)

**Approach:**
- `AppBarComponent` (`<app-app-bar>`): inputs `title`, `subtitle?`. Two content slots: `leading` (typically a back button) and `trailing` (icon buttons row). Height 56, bottom hairline.
- `IconBtnComponent` (`<app-icon-btn>`): 44×44 button hosting `<app-icon>`; `name`, `ariaLabel` inputs. Default sufficient for header trailing slots.
- `FabComponent` (`<app-fab>`): extended pill `Scan` button, fixed positioning right=16 bottom=80 (above bottom nav). Inputs `icon`, `label`, `extended = true`, `routerLink`.
- `NavBarComponent` (modify): replace emoji with `<app-icon>` (`fridge`, `sparkle`, `user`); add the active-tab indicator strip (3px tall, 28px wide, `accent`, top-rounded); use `accent` for active text + icon, `inkSubtle` for inactive; preserve safe-area-bottom inset.
- `app.routes.ts`: add a `/profile` route under `authGuard` lazy-loading a placeholder component to keep the third bottom-nav tab from dead-ending.

**Patterns to follow:**
- Existing `nav-bar.component.ts` template for `routerLinkActive` integration.
- Existing `inventory-list.component.ts` for FAB-style affordance (replace its inline `<a routerLink="/inventory/scan">` with `<app-fab>`).

**Test scenarios:**
- Happy path (AppBar): renders `title` and optional `subtitle`; `leading` and `trailing` slots render projected content correctly; subtitle is hidden when not provided.
- Happy path (IconBtn): 44×44 hit area; `aria-label` is exposed.
- Happy path (FAB): clicking navigates via `routerLink`; default `extended` shows label + icon; `extended=false` shows only icon.
- Happy path (NavBar): `routerLinkActive` highlights the right tab when on `/inventory`, `/suggestions`, `/profile`.
- Edge case (NavBar): on `/inventory/scan`, the nav still highlights "Fridge" because the route prefix matches.
- Integration: `app.ts`'s `showNav()` signal still hides the nav on `/login` and `/signup`.

**Verification:**
- `pnpm test --no-watch` and `pnpm lint` clean.
- Visual smoke: deployed app shows the nav with active-strip animation when tabs change.

---

- U5. **Auth screens redesign**

**Goal:** /login and /signup match `AuthShell` — wordmark, big welcome heading, supporting line, error card, inputs with focus rings, primary button (with loading spinner), divider, optional Google button, footer link.

**Requirements:** R6, R13.

**Dependencies:** U1, U2, U3.

**Files:**
- Modify: `src/app/features/auth/auth-layout.component.ts`
- Modify: `src/app/features/auth/login.component.ts`
- Modify: `src/app/features/auth/signup.component.ts`
- Test: `e2e/auth.spec.ts` (no changes — existing assertions should still pass against new selectors)

**Approach:**
- `AuthLayoutComponent`: replace inline wordmark with the design's olive-square + `food-app` lockup; render a `<router-outlet />` below.
- `LoginComponent`: switch heading to "Welcome back."; supporting line "Track your fridge. Cook from what you have."; replace inline `<input>` markup with `<app-input-field>` for email + password; use `<app-button variant="primary" full size="lg">` for "Log in" with the loading spinner pattern from the design; add the `OR` divider and `<app-button variant="secondary" full size="lg" leading="google">` for Google when `environment.features.googleOAuth` is true; footer link to `/signup`.
- `SignupComponent`: heading "Get started.", same body. CTA "Create account". Same footer pattern flipped.
- Error state matches the design: `urgent-soft` background, alert icon, two-line message ("Couldn't sign in. Email or password didn't match. Reset password?"). Re-use the existing `AuthService` error-string surface — wrap it in the design's pattern.
- Loading state: button label becomes "Signing in…" with a spinning ring circle (CSS `@keyframes spin`).

**Patterns to follow:**
- Existing reactive-form structure in `login.component.ts` (`FormGroup<LoginForm>`).
- Existing `returnTo` query-param handling — preserve unchanged.

**Test scenarios:**
- Happy path: valid email + password → redirects to `returnTo` (existing behavior).
- Happy path: `environment.features.googleOAuth = true` shows the Google button; `false` hides it.
- Edge case: pending submit shows the spinner inside the button label and disables the button.
- Error path: wrong password → red error card appears above inputs with the design's two-line copy.
- Error path: existing form validation messages (`Email`/`Password` required) render via `<app-input-field error=...>`.
- Integration (e2e): existing `auth.spec.ts` `signup → /inventory`, `bad credentials → error visible`, `protected → /login?returnTo` paths still pass against new DOM (assertions target accessible roles + label text — should survive).

**Verification:**
- `pnpm test --no-watch` clean.
- `pnpm test:e2e` passes auth specs against `pnpm start` + local Supabase.
- Visual smoke: every state from `screens.jsx`'s `AuthShell` (default / loading / error × login / signup) reads as the design.

---

- U6. **Inventory list redesign — sectioned, ItemCard, app chrome**

**Goal:** Convert the flat list into the "Use soon" / "Pantry" sectioned design with `<app-item-card>` rows, `<app-app-bar>` header (subtitle "X items · Y expiring soon"), `<app-fab>` "Scan", and full empty/loading/error states.

**Requirements:** R7, R13.

**Dependencies:** U1, U2, U3, U4.

**Files:**
- Create: `src/app/shared/ui/item-card.component.ts`
- Create: `src/app/shared/ui/item-card.component.spec.ts`
- Modify: `src/app/features/inventory/inventory-list.component.ts`
- Test: `src/app/features/inventory/inventory-list.component.spec.ts` (new — covers grouping)
- Test: `e2e/inventory.spec.ts` (no changes)

**Approach:**
- `ItemCardComponent`: takes a `FridgeItem` input, renders the design's row exactly — 56×56 striped image placeholder (or gallery icon when `image_url` is null), name + qty + dot + expiration label, urgency `<app-badge>` on the right.
- Compute the human "Expires today / tomorrow / Xd left / Expired Xd ago" label inline; `daysLeft` derived from `expires_at`.
- `InventoryListComponent`: introduce `useSoon` (urgency != 'ok') and `pantry` (urgency == 'ok') `computed` signals from `inventory.items()`; render two `<app-section-label count={n}>` blocks with `<app-item-card>` lists.
- AppBar subtitle: `${items.length} items · ${useSoonCount} expiring soon`. Trailing slot has `<app-icon-btn name="search">` (visual only, deferred) and `<app-icon-btn name="logout">` (existing logout).
- Empty state: `<app-empty-state icon="fridge" title="Your fridge is empty." copy="Scan a barcode to add your first item. We'll track expiration dates so nothing slips by." cta-routerLink="/inventory/scan" cta-icon="scan" cta-label="Scan a barcode" />`.
- Loading state: 5 skeleton rows per design (avatar + two lines + chip).
- Error state: red-bordered error card with wifi icon, "Couldn't reach your fridge", retry button, dimmed cached list below at 55% opacity.

**Execution note:** Implement test-first for the section-grouping `computed` — easy boundary errors.

**Patterns to follow:**
- Existing realtime-channel + signal flow in `inventory.service.ts` — do not touch.
- Existing `ExpiringSoonPipe` boundaries (urgent ≤1, soon ≤3, ok otherwise).

**Test scenarios:**
- Happy path: items with mixed expirations partition correctly into useSoon / pantry; section counts match.
- Happy path: ItemCard renders name + quantity + unit + "Expires tomorrow" for `daysLeft=1`; "Expired 2d ago" for `daysLeft=-2`; "Expires today" for `daysLeft=0`; "9d left" for `daysLeft=9`.
- Happy path: AppBar subtitle reads "12 items · 5 expiring soon" when 5 of 12 are urgent or soon.
- Edge case: zero items → renders `<app-empty-state>` and hides `<app-fab>`.
- Edge case: items with no `expires_at` → land in pantry (no urgency badge).
- Edge case: only items in pantry → "Use soon" section is hidden, not rendered as empty.
- Error path: `inventory.errored()` → renders the error card with retry; cached list shows below at reduced opacity.
- Integration (e2e): existing `inventory.spec.ts` add/edit/delete flow still works; the `[data-testid="fridge-item"]` selector is preserved on `<app-item-card>` root for backwards compatibility.

**Verification:**
- `pnpm test --no-watch` clean (component test for grouping passes).
- `pnpm test:e2e` inventory spec passes against `pnpm start` + local Supabase.
- Visual smoke: every state from `screens.jsx`'s `InventoryScreen` reads as the design.

---

- U7. **Item form bottom sheet redesign**

**Goal:** Convert the existing Material bottom-sheet form into the design's grabber + product-preview-row + structured inputs + footer treatment, covering prefilled / edit / manual modes.

**Requirements:** R8, R13.

**Dependencies:** U1, U2, U3.

**Files:**
- Modify: `src/app/features/inventory/inventory-item-form.component.ts`
- Modify: `src/app/features/inventory/inventory-item-form.component.spec.ts` (new tests for mode rendering)

**Approach:**
- Inside the existing `MatBottomSheetRef`-bound component, replace the inline form markup with the design's structure:
  1. Top grabber bar (40×4 `hairline-strong` pill).
  2. Header row: title + mode badge — "Add to fridge" or "Edit item"; trailing badge `<app-badge tone="success" leading="check">From scan</app-badge>` when `data.prefill?.barcode` exists OR `<app-badge tone="neutral">Manual</app-badge>` for `mode='manual'`.
  3. Helper line under title (varies by mode).
  4. Product preview row (only when `barcode` present): striped 56×56 image, "BARCODE" allcaps label, monospace barcode value.
  5. Reactive form: name, quantity + unit grid, expires.
  6. Footer with secondary "Cancel" + primary "Save".
- Mode derivation in the existing component: `existingId` → `edit`; `prefill?.barcode && prefill?.name` → `prefilled`; `prefill?.barcode && !prefill?.name` → `manual`; no barcode → also `manual`.
- Keep `MatBottomSheetRef.dismiss(result)` contract; preserve unit `chevD` trailing icon; replace inputs with `<app-input-field>`.
- Add `panelClass: 'food-bottom-sheet'` to the open call (set in U6 inventory list); the panel-class CSS rule (added to `styles.scss` in U1) gives the sheet `border-radius: 20px 20px 0 0` and the 8px-on-top shadow.

**Patterns to follow:**
- Existing reactive-form structure (FormBuilder, Validators).
- `confirm-dialog.component.ts` for inject-based DI.

**Test scenarios:**
- Happy path (prefilled): when opened with `{prefill: {barcode, name, image_url}}`, header shows "From scan" badge, product preview row renders barcode in monospace, name input is pre-populated.
- Happy path (edit): `{existingId, prefill: row}` renders title "Edit item", mode badge omitted (edit takes precedence over manual).
- Happy path (manual): `{}` opens with no prefill, mode badge `Manual`, helper line "We didn't find this barcode. Fill in the details.", product preview row hidden.
- Edge case: submitting saves and dismisses with the upserted row.
- Edge case: cancel button dismisses with `null`.
- Error path: `InventoryService.upsert` returns null → form shows the existing inline error message.
- Integration (e2e): existing flow "scan → form opens prefilled → save" continues to land a row in the list.

**Verification:**
- `pnpm test --no-watch` clean.
- `pnpm test:e2e` inventory spec passes (no changes to selectors that the e2e relies on; labels remain "Name", "Quantity", "Unit", "Expires").

---

- U9. **Confirm-remove dialog redesign**

**Goal:** Reskin the existing Material dialog to match the design's icon-headed card with named-item title and dual buttons.

**Requirements:** R9, R13.

**Dependencies:** U2, U3.

**Files:**
- Modify: `src/app/shared/ui/confirm-dialog.component.ts`
- Test: `src/app/shared/ui/confirm-dialog.component.spec.ts` (new — light coverage)

**Approach:**
- Replace the inline template with: `urgent-soft` 48×48 rounded square containing `<app-icon name="trash" />`, h2 with `data.title` (caller passes `Remove "Whole milk"?`), paragraph with `data.message`, two-button footer using `<app-button>` (secondary cancel + danger remove).
- Keep the `MatDialogRef.close(true|false)` contract unchanged; callers in `inventory-list.component.ts` need no changes.
- Add `panelClass: 'food-dialog'` to the open call from `InventoryListComponent` so the CDK overlay panel inherits the design's `xl` radius and 24px padding.

**Patterns to follow:**
- Existing dialog open call in `inventory-list.component.ts confirmRemove`.

**Test scenarios:**
- Happy path: `data = { title: 'Remove "X"?', message: '...', confirmLabel: 'Remove', cancelLabel: 'Cancel' }` renders heading + body + correct button labels; clicking "Remove" closes with `true`, clicking "Cancel" closes with `false`.
- Edge case: omitting `confirmLabel` / `cancelLabel` falls back to "Confirm" / "Cancel".
- Integration: existing `inventory-list.component.ts` "remove an item" flow continues to delete via `InventoryService.remove`.

**Verification:**
- `pnpm test --no-watch` clean.
- `pnpm test:e2e` inventory delete-flow assertion still passes.

---

- U10. **Barcode scanner redesign**

**Goal:** Reskin `barcode-scanner.component.ts` with full-screen black background, glass close + settings buttons, animated reticle (corner brackets + scan-line), hint pill, and dark-overlay error-state cards (denied / unsupported / decoding-error).

**Requirements:** R10, R13.

**Dependencies:** U1, U2, U3.

**Files:**
- Modify: `src/app/features/inventory/barcode-scanner.component.ts`
- Test: `src/app/features/inventory/barcode-scanner.component.spec.ts` (new — light coverage of state-driven overlay rendering)

**Approach:**
- Wrap the existing `<video>` element in a black background container; absolutely-positioned glass top bar (close + settings buttons) using backdrop-filter blur.
- Reticle: 280×180 absolute-centered container with four 32×32 corner brackets (CSS `border-*-width: 3` on each corner div), `border-radius` per corner; horizontal scanline div with the `scan` keyframe (top: 18%→82%, opacity in 0→1→1→0).
- Hint pill: bottom 60px, centered, `rgba(0,0,0,0.55)` + blur, `barcode` icon + "Center the barcode in the frame".
- Error states (`denied | unsupported | error`): full-screen dark gradient overlay above the video; floating card with rounded icon header, title, body copy from the design's `DarkOverlay`, two buttons "Open Settings" / "Cancel" or equivalents.
- Preserve all existing scanner logic — `getUserMedia`, BarcodeDetector vs ZXing fallback, debounce, OFF lookup, navigation back to `/inventory` with bottom-sheet open.
- Animations respect `prefers-reduced-motion: reduce` (hide scanline animation in that case).

**Patterns to follow:**
- Existing `state` signal + `@if`/`@switch` template branching.
- Existing `ngOnDestroy` teardown.

**Test scenarios:**
- Happy path: `state='active'` renders the reticle + hint pill + glass top bar.
- Happy path: `state='denied'` renders the dark-overlay card with "Camera access needed" + the iOS Settings ordered list.
- Happy path: `state='unsupported'` renders "Browser not supported" card.
- Happy path: `state='error'` renders "Couldn't read that barcode" card.
- Edge case: top-bar close button navigates back to `/inventory`.
- Edge case: `prefers-reduced-motion: reduce` disables the scan-line animation (no failure if the env doesn't honor the media query).
- Integration: scanning a known barcode (existing path) still routes to `/inventory` and opens the bottom sheet via `MatBottomSheet`.

**Verification:**
- Visual smoke: each `state` matches the design's `ScanScreen` artboards.
- Existing barcode + scanner unit tests, if any, pass; manual test: scan a real product on a deployed PWA via iPhone.

---

- U11. **Suggestions list redesign — recipe cards, degraded banner, all states**

**Goal:** Reskin `suggestions-list.component.ts` to render the design's full-width recipe cards (image hero + title + meta + AI-reasoning callout + chips), the amber degraded banner, the loading skeletons, and the empty/no-cand/error states.

**Requirements:** R11, R13.

**Dependencies:** U1, U2, U3, U4.

**Files:**
- Modify: `src/app/features/suggestions/suggestions-list.component.ts`
- Test: `src/app/features/suggestions/suggestions-list.component.spec.ts` (new — minimal coverage of branching by `value().kind`)

**Approach:**
- AppBar via `<app-app-bar title="Suggestions" subtitle="Ranked by what's expiring">` with trailing `<app-icon-btn name="refresh">` that calls `refresh()`.
- Default state: list of `<article>` recipe cards. Each card: 16:9 image (Spoonacular `image` URL, eager loading off), padding 14, h3 title, meta line ("X from your fridge · Y to buy" with `check` and `cart` icons), AI-reasoning callout in `accent-soft` with `sparkle` icon + recipe.reasoning, chip row showing `<app-badge tone="urgent|soon" size="sm" leading="flame">uses {ingredient}</app-badge>` for any matching expiring-soon ingredient (existing `expiringNamesSet` logic).
- Degraded banner: amber strip at top of list — `soon-soft` background, `info` icon, "AI ranking is offline. Showing best matches by ingredient overlap. We'll re-rank automatically when service returns."
- Loading state: 3 skeleton cards each with image placeholder + 3 text bars + chip-skeleton row.
- Empty (`empty-inventory` kind): `<app-empty-state icon="sparkle" title="Add ingredients first." copy="..." cta-routerLink="/inventory/scan" cta-icon="scan" cta-label="Scan a barcode" />`.
- No-candidates (`no-candidates` kind): `<app-empty-state icon="book" title="Nothing matches yet." copy="Try adding 2–3 staples..." cta-icon="refresh" cta-label="Refresh suggestions" (cta calls `refresh()`).
- Error (`error` kind): a red-bordered card with alert icon, "Couldn't load suggestions", "Try again" primary button.

**Patterns to follow:**
- Existing `@switch (s.kind)` branching in `suggestions-list.component.ts` — preserve.
- Existing `expiringNamesSet` computed.

**Test scenarios:**
- Happy path: `value().kind = 'ok'`, `degraded=false` → renders list, no banner.
- Happy path: `degraded=true` → amber banner appears above the list.
- Happy path: each card shows correct image, title, "X from your fridge · Y to buy", reasoning callout, and `uses X` chips for any used-ingredient name in the expiring set.
- Edge case: a recipe with `score=null` (degraded fallback) renders without numeric score; reasoning still shows.
- Edge case: no matching expiring-soon names → no chips, but card still renders.
- State branches: `loading` shows 3 skeletons; `empty-inventory` routes CTA to `/inventory/scan`; `no-candidates` shows refresh CTA; `error` shows the red card with retry.
- Integration: clicking a card routes to `/suggestions/:id` (existing).

**Verification:**
- `pnpm test --no-watch` clean.
- `pnpm test:e2e` suggestions empty-fridge spec passes.

---

- U12. **Recipe detail redesign**

**Goal:** Reskin `recipe-detail.component.ts` against the design — chevron-back AppBar, 16:9 hero image, urgency + clock chips, big title, AI-reasoning callout, "Ingredients you have" + "You'll also need" lists with check/cart icons, dual primary/secondary CTAs.

**Requirements:** R12, R13.

**Dependencies:** U1, U2, U3, U4.

**Files:**
- Modify: `src/app/features/suggestions/recipe-detail.component.ts`

**Approach:**
- AppBar with `<app-icon-btn name="chevL" routerLink="/suggestions">` in leading slot, optional `<app-icon-btn name="settings">` in trailing.
- Below: 16:9 hero image; padding 16/20.
- Chip row: `<app-badge tone="urgent" size="sm" leading="flame">uses spinach</app-badge>` for each used ingredient in expiring set, plus a `<app-badge tone="neutral" size="sm" leading="clock">~25 min</app-badge>` if recipe metadata includes total time (Spoonacular `readyInMinutes`).
- Big h1 title.
- AI-reasoning callout in `accent-soft` with `sparkle` icon + recipe.reasoning.
- "Ingredients you have" `<app-section-label count={n}>` then `<ul>` of `<li>` rows each with green `check` icon + ingredient string; bottom hairline between rows.
- "You'll also need" mirrored, with amber `cart` icon.
- Dual button stack: `<app-button variant="primary" full size="lg" trailing="arrowR" [href]="spoonacularUrl">View full recipe on Spoonacular</app-button>`; `<app-button variant="secondary" full size="lg" leading="check" (click)="markCooked()">I cooked this</app-button>`.

**Patterns to follow:**
- Existing `recipe()` computed + `markCooked()` logic — unchanged.

**Test scenarios:**
- Happy path: a recipe with 6 used + 2 missed ingredients renders both lists with the right counts and icons.
- Happy path: clicking back goes to `/suggestions`.
- Edge case: recipe with 0 missed ingredients hides the "You'll also need" section entirely (no empty section header).
- Edge case: recipe with no `readyInMinutes` hides the clock chip; urgency chips still render if any used ingredient is expiring.
- Error path: `recipe()` returns null → renders "Recipe not found." (existing behavior).
- Integration: "I cooked this" still triggers the existing best-effort decrement; alert on ambiguous match preserved.

**Verification:**
- `pnpm test --no-watch` clean.
- Visual smoke: matches `screens.jsx`'s `SuggestionDetail`.

---

## System-Wide Impact

- **Interaction graph:** Reactive forms in login/signup/item-form continue to wire through `<app-input-field>`'s ControlValueAccessor; no observers or callbacks elsewhere fire because of this change. `BottomNav` `routerLinkActive` attaches to the same routes as before. The `app.ts` `showNav()` signal still hides the nav on `/login` and `/signup` after the U4 reskin.
- **Error propagation:** Form validation messages now flow through `app-input-field error=` instead of inline text — same source error strings, different render layer. Service-level errors (Supabase Auth, Edge Function 503s) still surface via the existing snackbar / inline error pattern; the design provides matching visual treatment in error cards.
- **State lifecycle risks:** `<app-skeleton>` injects a single `<style id="skel-anim">` element on first use — guard against double-injection on hot-reload by checking for the existing element id (matches the design's pattern).
- **API surface parity:** All component selectors (`<app-login>`, `<app-inventory-list>`, etc.) are preserved. New shared primitives (`<app-button>`, `<app-input-field>`, `<app-badge>`, `<app-icon>`, `<app-app-bar>`, `<app-icon-btn>`, `<app-fab>`, `<app-section-label>`, `<app-skeleton>`, `<app-empty-state>`, `<app-item-card>`) are additive.
- **Integration coverage:** The most likely regression vector is e2e selectors that point at specific text (`role: 'button', name: /save/i`) or test-ids (`[data-testid="fridge-item"]`). Each modify-unit's verification keeps those selectors stable; if anything changes, the unit's e2e check catches it before the next unit lands.
- **Unchanged invariants:** No service contracts change (`AuthService`, `InventoryService`, `SuggestionsService`, `OpenFoodFactsService`, both Edge Functions). RLS policies, Supabase migrations, and the typed Supabase client are untouched. Routes remain `/login`, `/signup`, `/inventory`, `/inventory/scan`, `/suggestions`, `/suggestions/:id`, plus the new `/profile` placeholder.

---

## Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| **Tailwind token rename breaks utility-class references in old templates** | After U1 lands, run a `grep` pass for any reference to old tokens (`bg-urgent` → still works because nested `DEFAULT` resolves; `text-soon` works the same way; `bg-ok` is removed since it was placeholder — check usages). U6/U7 manually re-verify on first reskin pass. |
| **`<app-input-field>` ControlValueAccessor regression on existing reactive forms** | Implement test-first in U3 with a reactive-form harness; keep the ControlValueAccessor exactly as Angular Material's `<mat-input>` so the auth specs continue to pass without selector changes. |
| **Material bottom-sheet/dialog `panelClass` inheritance breaks with global Tailwind classes** | Add the panel-class rules at `@layer base` in `styles.scss` so Tailwind's purge keeps them; verify in U7/U9 by inspecting the rendered overlay's computed styles. |
| **Inter font loads cause FOIT on slow connections** | Use `font-display: swap` (Google Fonts default); fall back to system stack — the design tokens already specify the fallback chain. |
| **Visual diffs slip in unintended places (e.g., default Tailwind body bg vs new warm bg)** | Each modify-unit's verification includes a manual visual smoke check against the corresponding artboard in `design components/`. |
| **The reskin lands a token name the old e2e selectors depend on** | Each unit's test scenarios re-run existing e2e against the new DOM; preserve `[data-testid="fridge-item"]` and accessible roles. |
| **`success` / `ink-subtle` used for body text in error pass** | Code review reminder: those colors are decorative-only. Lint comment in U2/U3. Visual review against the WCAG-annotated `ColorCard`. |
| **Bottom-nav profile tab dead-ends if `/profile` route is missing** | U4 adds a placeholder `/profile` route under `authGuard` that renders an `<app-empty-state icon="user" title="Profile coming soon." />`. |
| **PWA service-worker caches the old CSS bundle on first reload after deploy** | Service worker auto-versions on build hash; bump `tailwind.config.js` triggers a new bundle hash. No special handling needed. |
| **Reduced-motion users get the scanner reticle's busy animation** | U10 adds `@media (prefers-reduced-motion: reduce)` rule that hides the scanline animation. |

---

## Documentation / Operational Notes

- README quickstart and scripts table do not change — the reskin is internal to the existing component layer.
- After U1 lands, drop a one-liner in `README.md`'s Stack section: "Tailwind tokens are owned by `design components/`; tailwind.config.js mirrors that source."
- No migration or operational rollout — this is a frontend-only PR sequence, fully reversible by reverting the relevant unit commits.

---

## Sources & References

- **Origin design package:** `design components/` (`index.html`, `tokens.jsx`, `components.jsx`, `screens.jsx`, `design-system.jsx`)
- Related code (existing): `src/app/`, `tailwind.config.js`, `src/styles.scss`, `src/index.html`
- Related plan: `docs/plans/2026-05-08-001-feat-fridge-recipe-app-plan.md` (the foundation this plan reskins)
- External docs: Inter on Google Fonts — `https://fonts.google.com/specimen/Inter`; Lucide icons (visual reference for the inlined paths) — `https://lucide.dev/icons/`.

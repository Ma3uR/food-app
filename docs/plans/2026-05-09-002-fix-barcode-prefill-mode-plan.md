---
title: "fix: Treat barcode lookup as 'found' on any OFF match, not just on a present name"
type: fix
status: active
date: 2026-05-09
---

# fix: Treat barcode lookup as 'found' on any OFF match, not just on a present name

## Summary

When OpenFoodFacts returns a known product without a `product_name` (image-only entries, products that only carry a `generic_name`, or items whose name lives in a localized key like `product_name_en`), the app currently falls into the form's `manual` mode and renders "We didn't find this barcode." Even though OFF clearly *did* find the product — the photo is showing — the form treats it as a miss because mode is derived from `!!prefill.name`. This plan adds an explicit `found` flag to the lookup result, plumbs it through the scanner, and uses it for the form's mode derivation, while also widening the name resolution so fewer scans land with a blank name.

---

## Problem Frame

User scanned a real product. OpenFoodFacts returned the product image (visible in the form's preview row). The form still reads "We didn't find this barcode. Fill in the details." and tags itself "Manual." The header copy contradicts the image right next to it. The "found-or-not" decision is too tightly coupled to the presence of a name string, which is an unreliable signal in the OFF dataset.

---

## Requirements

- R1. The form's mode badge ("From scan" / "Manual") and helper copy reflect whether OpenFoodFacts actually returned a product, not whether `product_name` happened to be populated.
- R2. The lookup widens its name resolution to cover `product_name`, `generic_name`, localized variants (`product_name_en`, `generic_name_en`), and falls back to `brands` (first comma-separated entry) before declaring the name blank.
- R3. When OFF returns a product that genuinely has no name in any field, the form opens in `prefilled` mode with the image visible, an empty name input focused, and helper copy that says "OpenFoodFacts found this product but no name. Add one before saving." rather than the misleading "didn't find" copy.
- R4. Existing happy-path behavior (OFF returns a product with `product_name`) is unchanged — the form opens in `prefilled` mode with name + image populated.
- R5. Existing unknown-barcode behavior (OFF returns 404 / `status: 0` / network failure) is unchanged — form opens in `manual` mode with the existing "didn't find this barcode" copy.

---

## Scope Boundaries

- No new lookup providers (UPC Item DB, Spoonacular grocery, Open Beauty Facts) — this plan stays inside OpenFoodFacts. Adding fallback providers is a follow-up.
- No LLM-based name guessing or AI enrichment.
- No new UI surface — only the existing form's mode badge + helper copy text changes; no new states, no new components.
- No telemetry or logging additions; if the fix doesn't resolve every scan in the wild, we can add observability later.

### Deferred to Follow-Up Work

- **Richer fallback chain** (UPC Item DB, OFF beauty/pet variants, Spoonacular grocery): a future plan if OFF coverage is still too thin in practice.
- **Localized name preference**: this plan picks `product_name_en` after `product_name` deterministically. A future change could honor the user's locale (e.g., `product_name_fr` for a French user). Out of scope for this fix.
- **Better unknown-barcode UX** (suggest similar products, OFF "submit this product" deep link): future iteration.

---

## Context & Research

### Relevant Code and Patterns

- `src/app/features/inventory/openfoodfacts.service.ts` — current lookup. Returns `{ barcode, name?, image_url?, brand? }`. The `body.status === 1` check is already there but the result doesn't expose it; only the derived fields leak out.
- `src/app/features/inventory/openfoodfacts.service.spec.ts` — 5 tests cover happy path, status=0, network error, non-ok response, malformed barcode short-circuit. Need to extend with the new "found-but-no-name" case and confirm the existing happy-path still passes once we add the `found` flag.
- `src/app/features/inventory/barcode-scanner.component.ts` — `onDecoded` builds the `InventoryItemFormData` and opens the bottom sheet. Currently passes `prefill: { name, barcode, image_url }`. Needs to also pass the `found` flag so the form can render the right mode.
- `src/app/features/inventory/inventory-item-form.component.ts:118` — `mode` is computed from `!!this.data.prefill?.name`. This is the load-bearing line.

### External References

- OpenFoodFacts product JSON shape — `product_name`, `generic_name`, `product_name_en`, `generic_name_en`, `brands`, `image_front_small_url`, `image_url`. Documented at https://wiki.openfoodfacts.org/API/Read/Product. The `status` key (`0` or `1`) is the canonical "found" signal.

---

## Key Technical Decisions

- **`found` is a separate boolean on the lookup result, not derived from name presence**: the API explicitly tells us whether the product was found via `status`. Using `!!name` as a proxy was fragile from the start.
- **Name resolution order**: `product_name` → `product_name_en` → `generic_name` → `generic_name_en` → first entry of `brands` (split on comma, trimmed) → `null`. Stop at the first non-empty value. Brand-as-name is acceptable because it's at least a recognizable string the user can edit; better than blank.
- **`InventoryItemFormData` grows a new optional flag, not a new field nesting**: keep the existing `prefill: Partial<FridgeItem>` shape; add `found?: boolean` as a sibling at the top level. Reactive contract stays simple.
- **Mode derivation is now a 3-way switch**: `existingId` → `edit`; `found === true` → `prefilled`; otherwise → `manual`. The separate `found` field decouples mode from any prefill content.
- **Helper copy gets a third variant**: when `found && !prefill?.name`, render "OpenFoodFacts found this product but no name. Add one before saving." This is a quiet copy adjustment, not a new design state.

---

## Open Questions

### Resolved During Planning

- **Localized name fallback order**: `_en` after the unsuffixed key for v1. Other locales deferred.
- **Brand-as-name fallback**: yes, behind the other name fields. Better than blank for the user.
- **Should `found=false` ever pass through `image_url`**? No — if OFF didn't return a product, there's no image to pass. Existing logic already guards this; no change needed.

### Deferred to Implementation

- Whether to focus the name input automatically when `found && !name` (probably yes, but a small UX call to make at implementation time).

---

## Implementation Units

- U1. **Widen OpenFoodFactsService lookup and expose a `found` flag**

**Goal:** The service returns whether OFF found the product (independent of name) and tries harder to resolve a usable name string before giving up.

**Requirements:** R2, R5.

**Dependencies:** None.

**Files:**
- Modify: `src/app/features/inventory/openfoodfacts.service.ts`
- Test: `src/app/features/inventory/openfoodfacts.service.spec.ts`

**Approach:**
- Extend `OpenFoodFactsLookup` interface with `found: boolean`. The flag is `true` when OFF returns `status: 1` AND a non-null `product` object; `false` otherwise (network failure, 404, malformed barcode, `status: 0`).
- Extend `OpenFoodFactsProduct` shape with `product_name_en?`, `generic_name_en?` so TypeScript reads them safely.
- Replace the single `product_name ?? generic_name` line with a name-resolution helper that walks the priority chain `product_name → product_name_en → generic_name → generic_name_en → brand-first-entry`. Trim and skip empties at each step. Returns `undefined` if all are blank.
- All non-found return paths (malformed barcode, network error, non-ok response, `status !== 1`) explicitly return `{ barcode, found: false }` for clarity.

**Patterns to follow:**
- Existing service shape (single async `lookup` method, returns plain object). Don't introduce RxJS or a class hierarchy.

**Test scenarios:**
- Happy path: OFF returns `status: 1` with `product_name: 'Tomato Paste'` → result has `found: true`, `name: 'Tomato Paste'`. (Existing test, just verify `found` is also true.)
- Happy path: OFF returns `status: 1` with `product_name: undefined`, `image_front_small_url` set, `brands: 'Cirio, Heinz'` → result has `found: true`, `name: 'Cirio'`, `image_url` populated. (New test — this is the bug case from the user report.)
- Happy path: `product_name` empty, `product_name_en: 'Greek Yogurt'` → result has `found: true`, `name: 'Greek Yogurt'`.
- Happy path: only `generic_name: 'plain yogurt'` → result has `found: true`, `name: 'plain yogurt'`.
- Edge case: `product` exists but every name field is blank/whitespace and `brands` is empty → result has `found: true`, `name: undefined`.
- Edge case: `status: 0` → `{ barcode, found: false }`. (Existing test, verify `found` is false.)
- Edge case: network error → `{ barcode, found: false }`. (Existing test.)
- Edge case: non-ok HTTP response → `{ barcode, found: false }`. (Existing test.)
- Edge case: non-numeric barcode → short-circuits without fetch, returns `{ barcode, found: false }`. (Existing test.)

**Verification:**
- `pnpm test --no-watch` shows the OpenFoodFactsService spec passes with the expanded scenarios.
- Reading the service code, `found` matches the OFF API's `status === 1 && !!product` rule on every code path.

---

- U2. **Plumb `found` from the scanner into the form's data contract**

**Goal:** The barcode scanner forwards the lookup's `found` flag into the bottom-sheet data so the form can stop guessing.

**Requirements:** R1.

**Dependencies:** U1.

**Files:**
- Modify: `src/app/features/inventory/barcode-scanner.component.ts`
- Modify: `src/app/features/inventory/inventory-item-form.component.ts` (only the `InventoryItemFormData` interface, not the form logic — that's U3)

**Approach:**
- Add `found?: boolean` to the exported `InventoryItemFormData` interface.
- In `onDecoded`, after calling `this.off.lookup(raw)`, pass `found: lookup.found` alongside the existing `prefill` block.
- Don't change the prefill structure or the bottom-sheet open call signature.

**Patterns to follow:**
- Existing `InventoryItemFormData` shape — keep `prefill: Partial<FridgeItem>` and `existingId?: string` exactly as they are; `found` joins them at the same level.

**Test scenarios:**
- Test expectation: none — pure data-plumbing change. The form rendering this data is exercised by U3's tests.

**Verification:**
- TypeScript compiles. The bottom-sheet open call passes the new `found` flag without changing any other field.

---

- U3. **Use `found` for the form's mode derivation and helper copy**

**Goal:** The form's mode badge, helper copy, and behavior reflect what OFF actually returned, including the new "found-but-no-name" case.

**Requirements:** R1, R3, R4, R5.

**Dependencies:** U2.

**Files:**
- Modify: `src/app/features/inventory/inventory-item-form.component.ts`

**Approach:**
- Replace the `mode` computed signal with a 3-way switch:
  - `data.existingId` present → `edit`
  - `data.found === true` → `prefilled`
  - everything else → `manual`
- Add a `helperCopy` computed signal returning the right line per mode and per name presence:
  - `prefilled` with name → "Prefilled from OpenFoodFacts. Adjust anything below."
  - `prefilled` without name → "OpenFoodFacts found this product but no name. Add one before saving."
  - `manual` with barcode → "We didn't find this barcode. Fill in the details."
  - `manual` without barcode → null (no helper line; the form was opened without a scan).
  - `edit` → null.
- Render the helper copy in a single conditional block in the template (replaces the existing two `@if` branches).

**Patterns to follow:**
- Existing `mode` and template branching style — keep using `@switch` / `@if` from Angular's built-in control flow. Don't introduce additional state.

**Test scenarios:**
- Happy path (prefilled with name): open with `{ found: true, prefill: { barcode: '5901234123457', name: 'Tomato Paste', image_url: '…' } }` → mode badge "From scan", helper copy "Prefilled from OpenFoodFacts. Adjust anything below.", name input populated.
- Happy path (found but no name — the user-reported bug): open with `{ found: true, prefill: { barcode: '5901234123457', image_url: '…' } }` (name omitted) → mode badge "From scan", helper copy "OpenFoodFacts found this product but no name. Add one before saving.", image preview row visible, name input empty.
- Happy path (unknown barcode): open with `{ found: false, prefill: { barcode: '5901234123457' } }` → mode badge "Manual", existing "We didn't find this barcode. Fill in the details." copy.
- Happy path (edit existing item): open with `{ existingId: 'abc', prefill: row }` → no mode badge, no helper copy, title "Edit item".
- Edge case (manual without any prefill, future "Add manually" entry point): open with `{}` → mode badge "Manual", no helper copy, blank inputs. Confirms the existing manual-without-barcode path keeps working.
- Integration: submit succeeds end-to-end in each mode and dismisses the sheet with the new row, exactly as before — no behavior change to save flow.

**Verification:**
- Manual smoke test: scan a known product where OFF returns image-only — form opens with image visible, "From scan" badge, "but no name" helper copy, empty name input. Type a name, save, item lands in inventory.
- Manual smoke test: scan a junk/unknown barcode — form opens with "Manual" badge and the existing "didn't find" copy.
- Manual smoke test: tap an existing inventory row — form opens in edit mode with no badge, no helper copy.
- Existing inventory e2e (`e2e/inventory.spec.ts`) still passes.

---

## System-Wide Impact

- **Interaction graph:** Only `barcode-scanner.component.ts` and `inventory-item-form.component.ts` consume the lookup. No service or Edge Function sees this change. The Material `MatBottomSheet` open contract is unchanged.
- **Error propagation:** Already-handled paths (network error, malformed barcode, 404) continue to set `found: false` and route through the existing manual-mode branch. No new error surface.
- **State lifecycle risks:** None. The change adds a single optional boolean to a transient bottom-sheet data object that lives only for the lifetime of the open dialog.
- **API surface parity:** `OpenFoodFactsLookup` is exported and could be consumed by other code. Currently no other consumers — verify with a grep before merging.
- **Unchanged invariants:** The `OpenFoodFactsService` method signature stays `async lookup(barcode: string): Promise<OpenFoodFactsLookup>`. The `InventoryItemFormData.prefill` shape remains `Partial<FridgeItem>`. The `MatBottomSheetRef.dismiss(result)` contract is unchanged.

---

## Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| OFF returns inconsistent `status` keys (some endpoints use `status_verbose`, older API versions used `0`/`1` as numbers vs strings) | Coerce to boolean explicitly: `body.status === 1 && !!body.product`. Both numeric and missing/string variants will collapse to `false`, preserving the safe-default. |
| The brand-fallback turns "Heinz Tomato Ketchup 500ml" scans into the user-visible name "Heinz" — useful, but it might surprise users who expect the full product name | Helper copy "Prefilled from OpenFoodFacts. Adjust anything below." sets the expectation that the user can edit. The brand fallback only fires when no other name field exists. |
| A grep shows downstream code that depends on `lookup.name` being undefined-as-not-found — refactor breaks it | The downstream consumers are limited to the two files in scope; verify with a grep before U2 lands. |
| The localized `_en` fallback could pick a name in the wrong language for non-English users | Acceptable for v1 — name is editable. Locale-aware preference is in Deferred. |

---

## Documentation / Operational Notes

- No docs change. README and the original plan's Open Questions still reflect the design's stated behavior; this fix tightens the existing implementation against that stated behavior.
- No deployment risk — frontend-only, fully reversible by reverting the three commits.

---

## Sources & References

- Related code: `src/app/features/inventory/openfoodfacts.service.ts`, `src/app/features/inventory/barcode-scanner.component.ts`, `src/app/features/inventory/inventory-item-form.component.ts`
- Foundation plan: `docs/plans/2026-05-08-001-feat-fridge-recipe-app-plan.md` (U6 introduced the OFF lookup)
- Design plan: `docs/plans/2026-05-09-001-feat-apply-design-system-plan.md` (U7 added the form's mode badge + helper copy)
- External: OpenFoodFacts product API — https://wiki.openfoodfacts.org/API/Read/Product

---
title: "refactor: Swap Anthropic Claude for OpenAI gpt-4o-mini in personalize-recipes"
type: refactor
status: active
date: 2026-05-11
---

# refactor: Swap Anthropic Claude for OpenAI gpt-4o-mini in personalize-recipes

## Summary

Replace the Anthropic Messages API integration in the `personalize-recipes` Edge Function with a raw `fetch` call to OpenAI's `/v1/chat/completions` using `gpt-4o-mini`. Rename the provider env vars (`ANTHROPIC_API_KEY`/`ANTHROPIC_MODEL` → `OPENAI_API_KEY`/`OPENAI_MODEL`) and update example files, README, and e2e comments. Behavior, ranking semantics, and the `Deps`-based test seam are preserved.

---

## Problem Frame

The personalize-recipes Edge Function currently calls Anthropic Claude (`claude-sonnet-4-6`) to re-rank Spoonacular candidates. The user wants to switch to a cheaper GPT model to reduce per-request cost. The OpenAI API will be supplied later — this plan changes the integration shape and surface (env var name + request/response handling) so the function is ready to drop a key into.

---

## Requirements

- R1. Replace the Anthropic Messages API request/response handling with an equivalent OpenAI chat-completions call using `gpt-4o-mini` as the default model.
- R2. Rename provider env vars from `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` to `OPENAI_API_KEY` / `OPENAI_MODEL` everywhere they appear (function code, `.env.example`, `supabase/functions/.env.example`, README, e2e comments).
- R3. Preserve current end-to-end behavior: same input/output shape on the Edge Function boundary, same fallback semantics (transient/fatal → 503, malformed → ingredient-coverage fallback, omitted candidates appended with `score: null`).
- R4. Preserve the `Deps` injection seam so existing Deno tests in `index.test.ts` continue to validate handler behavior without hitting the network. The Deps field name should reflect the provider-agnostic intent (`callModel` rather than `callClaude`).
- R5. Default model must be configurable via `OPENAI_MODEL` env var, falling back to `gpt-4o-mini` when unset.

---

## Scope Boundaries

- No change to the request/response contract between the Angular client and the Edge Function.
- No change to ranking heuristics, system prompt intent, or the fallback ordering algorithm.
- No retry logic, streaming, or migration to the official `openai` SDK.
- No multi-provider abstraction layer — this is a one-for-one swap.
- No change to suggestions logging schema or `suggestions_log` columns.
- The actual `OPENAI_API_KEY` value is not provisioned by this plan; the user will set it via `supabase secrets set` after the code lands.

---

## Context & Research

### Relevant Code and Patterns

- `supabase/functions/personalize-recipes/index.ts` — current Anthropic integration. The `callClaudeReal` function (lines 197–266) holds the entire provider-specific surface; everything outside that function is provider-agnostic.
- `supabase/functions/personalize-recipes/index.ts:43-54` — `Deps` interface defines the injection seam. `callClaude` is the only provider-coupled name.
- `supabase/functions/personalize-recipes/index.ts:272-300` — production wiring reads `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` from `Deno.env`.
- `supabase/functions/personalize-recipes/index.test.ts` — existing tests inject a mock via `Deps.callClaude` and cover happy path, omission appending, empty candidates, malformed output, transient/fatal, auth, JSON, and CORS preflight.
- `supabase/functions/_shared/cors.ts`, `supabase/functions/_shared/jwt.ts` — shared helpers, untouched.
- `.env.example` (project root) — documents Edge Function secrets in commented form.
- `supabase/functions/.env.example` — actually loaded by `supabase functions serve`; contains real default for `ANTHROPIC_MODEL`.

### Institutional Learnings

- None directly applicable in `docs/solutions/` (no existing entries on provider swaps).

### External References

- OpenAI chat completions reference: `POST https://api.openai.com/v1/chat/completions`, `Authorization: Bearer <key>` header, JSON body with `model`, `messages`, `tools`, `tool_choice`.
- Tool-call shape differs from Anthropic: response arrives at `choices[0].message.tool_calls[]`, where each entry has `function.name` and `function.arguments` (a JSON-encoded **string**, not an object — must be `JSON.parse`'d).
- Tool definition shape: `{ type: "function", function: { name, description, parameters: <JSON Schema> } }` (vs Anthropic's flat `{ name, description, input_schema }`).
- `tool_choice` for forcing a specific tool: `{ type: "function", function: { name: "rank_recipes" } }`.

---

## Key Technical Decisions

- **Raw `fetch` to `/v1/chat/completions`** — mirrors the existing Anthropic style, no new deps, fits Deno Edge runtime cleanly. Keeps the diff confined to one function.
- **Default model `gpt-4o-mini`** — cheap, supports tool calling, matches user choice. Overridable via `OPENAI_MODEL`.
- **Rename `Deps.callClaude` → `Deps.callModel`** — provider-neutral name avoids the cross-provider naming lie. Test file updated in lockstep.
- **Keep tool-calling pattern** — the existing schema-validated structured output via tool calls maps 1:1 onto OpenAI tool calls. Reusing it avoids redesigning the prompt/response contract.
- **System prompt moves into `messages[0]`** with `role: 'system'` (OpenAI convention) instead of the top-level `system` field used by Anthropic.
- **`tool_calls[0].function.arguments` is a string** — must `JSON.parse` it inside the new `callOpenAIReal`. Wrap in try/catch and treat parse failure as `{ error: 'malformed' }` (matches existing semantics).
- **HTTP error mapping unchanged** — 429 / 5xx → `transient`, other non-2xx → `fatal`, network throw → `transient`. OpenAI's status semantics are close enough that the existing mapping holds without special-casing.

---

## Open Questions

### Resolved During Planning

- Which model? `gpt-4o-mini` (user-selected).
- Which env var names? `OPENAI_API_KEY` / `OPENAI_MODEL` (user-selected).
- Use SDK or raw fetch? Raw fetch (user-selected).
- Should we add a multi-provider abstraction? No — out of scope, single-provider swap.

### Deferred to Implementation

- Whether `max_tokens` (currently 2048) should be tuned for OpenAI's tokenizer; default of 2048 is safe for the candidate sizes in fixtures, revisit only if truncation appears in practice.
- Whether to add a `temperature` setting; OpenAI defaults to 1.0, which is fine for ranking. Pin only if non-determinism causes flaky e2e behavior.

---

## Implementation Units

- U1. **Rewrite the provider call: Anthropic → OpenAI in `personalize-recipes/index.ts`**

**Goal:** Replace `callClaudeReal` with `callOpenAIReal` that posts to OpenAI's chat-completions endpoint, parses the tool-call response, and returns the same `RankedRecipe[] | { error }` shape. Update production wiring to read `OPENAI_API_KEY` / `OPENAI_MODEL` (default `gpt-4o-mini`). Rename the `Deps` field from `callClaude` to `callModel`.

**Requirements:** R1, R3, R4, R5

**Dependencies:** None.

**Files:**
- Modify: `supabase/functions/personalize-recipes/index.ts`
- Modify: `supabase/functions/personalize-recipes/index.test.ts` (rename `callClaude` → `callModel` in `makeDeps` and override sites; update test names that mention "Claude")

**Approach:**
- Replace `RANK_TOOL` with the OpenAI tool shape: `{ type: 'function', function: { name: 'rank_recipes', description, parameters: <same JSON schema> } }`. Keep the schema body identical so the model produces the same payload.
- Move the system prompt into `messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: JSON.stringify(userPayload) }]`.
- POST to `https://api.openai.com/v1/chat/completions` with headers `Authorization: Bearer ${apiKey}` and `Content-Type: application/json`. Drop the `anthropic-version` and `x-api-key` headers.
- Body: `{ model, max_tokens: 2048, messages, tools: [RANK_TOOL], tool_choice: { type: 'function', function: { name: 'rank_recipes' } } }`.
- Parse response: navigate to `body.choices?.[0]?.message?.tool_calls?.[0]`. If absent or `tool_calls[0].type !== 'function'`, return `{ error: 'malformed' }`. `JSON.parse(tool_calls[0].function.arguments)` inside try/catch — parse failure → `{ error: 'malformed' }`.
- Reuse the existing `RankedRecipe[]` validation loop verbatim against the parsed `input.ranked` array.
- Keep status-code mapping identical: network throw → `transient`, status 429 / >=500 → `transient`, other non-OK → `fatal`.
- In the `import.meta.main` block: read `OPENAI_API_KEY` (replacing `ANTHROPIC_API_KEY`) and `OPENAI_MODEL` (replacing `ANTHROPIC_MODEL`), default `gpt-4o-mini`. Wire `deps.callModel = (inv, cands) => callOpenAIReal(inv, cands, openAIKey, model)`.
- Rename `Deps.callClaude` → `Deps.callModel` and update the call site in `handle()` (line 96) accordingly.
- In `index.test.ts`, rename `callClaude` to `callModel` in `makeDeps` defaults and every override; update test descriptions that say "Claude" to say "model" (e.g., "happy path: ranks by model output").
- Internal comments referencing "Anthropic" / "Claude" updated to "OpenAI" / "model".

**Patterns to follow:**
- Existing structure of `callClaudeReal` (lines 197–266) — same try/catch shape, same return-type union, same validation loop.
- Existing `Deno.env.get(...) ?? <default>` pattern in `import.meta.main`.

**Test scenarios:**
- Happy path: `Deps.callModel` returns a valid `RankedRecipe[]` → handler returns 200 with merged ranking, logs `fallback: false`. (Already covered by existing test "happy path: ranks by Claude output" — rename only.)
- Edge case: `Deps.callModel` returns a subset of candidate IDs → handler appends omitted candidates with `score: null` and `reasoning: 'not ranked'`. (Already covered.)
- Edge case: empty `candidates` array → handler short-circuits with `[]` and never invokes `callModel`. (Already covered.)
- Error path: `Deps.callModel` returns `{ error: 'malformed' }` → handler returns 200 with ingredient-coverage fallback ordering, logs `fallback: true`. (Already covered.)
- Error path: `Deps.callModel` returns `{ error: 'fatal' }` (or `transient`) → handler returns 503 with empty fallback log. (Already covered.)
- Test scenarios for `callOpenAIReal` itself remain network-dependent and stay out of unit-test scope; covered indirectly by the e2e probe.

**Verification:**
- `index.ts` no longer references "Anthropic", "Claude", `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `x-api-key`, or `anthropic-version`.
- `Deps` interface exposes `callModel`, not `callClaude`.
- All existing Deno tests pass after the rename without changing their assertions.
- TypeScript / Deno type-check passes (no implicit `any`, no broken imports).

---

- U2. **Rename provider env vars in example files**

**Goal:** Update both `.env.example` files so the documented Edge Function secrets reflect the new OpenAI variables.

**Requirements:** R2

**Dependencies:** None (parallel to U1).

**Files:**
- Modify: `.env.example`
- Modify: `supabase/functions/.env.example`

**Approach:**
- In `.env.example` (project root): change the commented `# ANTHROPIC_API_KEY=` line under "Edge Function secrets" to `# OPENAI_API_KEY=`.
- In `supabase/functions/.env.example`:
  - Replace the "Anthropic — https://console.anthropic.com/settings/keys" block with "OpenAI — https://platform.openai.com/api-keys" and `OPENAI_API_KEY=`.
  - Replace `# Optional: pin the Claude model (default in personalize-recipes is claude-sonnet-4-6) / # ANTHROPIC_MODEL=claude-sonnet-4-6` with `# Optional: pin the OpenAI model (default in personalize-recipes is gpt-4o-mini) / # OPENAI_MODEL=gpt-4o-mini`.
  - Update the production-secrets comment header so the example `supabase secrets set` line uses `OPENAI_API_KEY=xxx` instead of `ANTHROPIC_API_KEY=xxx`.

**Patterns to follow:**
- Existing comment style and section dividers in both files.

**Test scenarios:**
- Test expectation: none — pure documentation/config files with no runtime behavior.

**Verification:**
- Neither file mentions `ANTHROPIC_*` or `claude-sonnet-4-6`.
- `OPENAI_API_KEY` and `OPENAI_MODEL` (with the `gpt-4o-mini` default) are documented in the same locations the old vars occupied.

---

- U3. **Update README and e2e test comments**

**Goal:** Replace user-facing mentions of Anthropic Claude in the README and the e2e suggestions probe so docs reflect the new provider.

**Requirements:** R2

**Dependencies:** None (parallel to U1, U2).

**Files:**
- Modify: `README.md`
- Modify: `e2e/suggestions.spec.ts`

**Approach:**
- `README.md:3` — replace "Spoonacular + Anthropic Claude pipeline" with "Spoonacular + OpenAI pipeline" (or similar — keep concise).
- `README.md:9` — replace "Anthropic Claude (personalization)" with "OpenAI gpt-4o-mini (personalization)".
- `README.md:34` — replace "Spoonacular and Anthropic API keys" with "Spoonacular and OpenAI API keys".
- `README.md:38` — replace `supabase secrets set ANTHROPIC_API_KEY=xxx` with `supabase secrets set OPENAI_API_KEY=xxx`.
- `e2e/suggestions.spec.ts:7-10` — replace "Anthropic" / "Anthropic key" comments with "OpenAI" / "OpenAI key". Behavior of the test is unchanged; this is comment-only.

**Patterns to follow:**
- Existing prose style in README.md.

**Test scenarios:**
- Test expectation: none — documentation and comment changes only.

**Verification:**
- `grep -ri "anthropic\|claude" README.md e2e/suggestions.spec.ts` returns no results.

---

## System-Wide Impact

- **Interaction graph:** Only the `personalize-recipes` Edge Function calls the LLM provider. No other module imports `callClaudeReal` or references `ANTHROPIC_*`. The Angular client is provider-agnostic — it consumes the function's HTTP boundary only.
- **Error propagation:** Unchanged. The handler still maps `transient`/`fatal` to 503 and `malformed` to a graceful fallback. The Angular UI's "natural ordering" fallback path is unaffected because it keys off HTTP status, not provider identity.
- **State lifecycle risks:** None. `suggestions_log` writes are unchanged; there's no migration or cache to invalidate.
- **API surface parity:** The function's request/response contract (POST body shape, returned `RankedCandidate[]`, status codes) is preserved bit-for-bit.
- **Integration coverage:** Existing Deno tests cover handler-level integration via `Deps`. The actual OpenAI HTTP exchange is exercised by the e2e probe, which tolerates a fake key and falls into the malformed/fallback branch — the probe will continue to pass with the new provider for the same reason.
- **Unchanged invariants:** `corsHeaders`, `jsonResponse`, `preflight`, `authContextFromRequest`, `RankedCandidate` exported type, `mergeRanking`, and `fallbackRanking` are all untouched. The `suggestions_log.ranked_results` payload shape stays `{ ranked, fallback }`.

---

## Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| OpenAI tool-call response parsing differs subtly (e.g., `arguments` is a JSON string, not an object) and breaks the malformed check. | Wrap `JSON.parse` in try/catch and return `{ error: 'malformed' }` on failure — existing fallback ordering kicks in. The Deno test suite's malformed-path test exercises this branch end-to-end. |
| Stale `ANTHROPIC_API_KEY` Supabase secret continues to be served while `OPENAI_API_KEY` is unset, causing 503s in production. | The user is responsible for running `supabase secrets set OPENAI_API_KEY=...` (and optionally unsetting the old key). Plan does not deploy or modify secrets — code change only. Document the secret name change in README so it's discoverable. |
| Default model name `gpt-4o-mini` becomes unavailable or renamed by OpenAI before deploy. | Easy to override via `OPENAI_MODEL`. Default is a single string literal — trivial to change in a follow-up. |
| Test renames (`callClaude` → `callModel`) miss a reference and TS-compilation breaks. | Run `deno check` / Deno test suite after the change; broken refs surface immediately as type errors in `index.test.ts`. |
| OpenAI rate-limit semantics differ from Anthropic and cause unexpected 503s. | Existing 429/5xx → `transient` mapping is identical to OpenAI conventions. Revisit only if production telemetry shows abnormal 503 rates. |

---

## Documentation / Operational Notes

- After merge, the user must run `supabase secrets set OPENAI_API_KEY=<key>` against the linked remote project. Optionally `supabase secrets unset ANTHROPIC_API_KEY` to remove the orphaned secret.
- For local dev: copy the updated `supabase/functions/.env.example` to `supabase/functions/.env` and fill in `OPENAI_API_KEY`.
- No database migration, no client rebuild required (env vars are server-side only).

---

## Sources & References

- Current implementation: `supabase/functions/personalize-recipes/index.ts`
- Test seam: `supabase/functions/personalize-recipes/index.test.ts`
- OpenAI chat completions docs: https://platform.openai.com/docs/api-reference/chat/create
- OpenAI tool / function calling: https://platform.openai.com/docs/guides/function-calling

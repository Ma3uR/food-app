// =====================================================================
// Deno tests for personalize-recipes.
// Run with: supabase functions test personalize-recipes
// =====================================================================

import { assertEquals, assert } from 'jsr:@std/assert@^1.0.0';
import { handle, type Deps, type RankedCandidate } from './index.ts';

const inventoryFixture = JSON.parse(
  await Deno.readTextFile(new URL('./fixtures/inventory.expiring.json', import.meta.url)),
);
const candidatesFixture = JSON.parse(
  await Deno.readTextFile(new URL('./fixtures/candidates.json', import.meta.url)),
);

const JWT_USER_1 =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyLTEifQ.x';

function authedRequest(body: unknown): Request {
  return new Request('https://example.test/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${JWT_USER_1}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

interface LoggedCall {
  userId: string;
  fallback: boolean;
  count: number;
}

function makeDeps(over: Partial<Deps> = {}): { deps: Deps; logged: LoggedCall[] } {
  const logged: LoggedCall[] = [];
  const deps: Deps = {
    callClaude: () =>
      Promise.resolve([
        { recipe_id: 101, score: 0.95, reasoning: 'uses two expiring items' },
        { recipe_id: 202, score: 0.6, reasoning: 'uses one expiring item' },
        { recipe_id: 303, score: 0.5, reasoning: 'requires extra ingredients' },
      ]),
    logSuggestion(userId, _inv, ranked, fallback) {
      logged.push({ userId, fallback, count: ranked.length });
      return Promise.resolve();
    },
    ...over,
  };
  return { deps, logged };
}

Deno.test('happy path: ranks by Claude output, logs suggestion (fallback=false)', async () => {
  const { deps, logged } = makeDeps();
  const res = await handle(
    authedRequest({ candidates: candidatesFixture, inventory: inventoryFixture }),
    deps,
  );
  assertEquals(res.status, 200);
  const ranked = (await res.json()) as RankedCandidate[];
  assertEquals(ranked.length, 3);
  assertEquals(ranked[0].id, 101);
  assertEquals(ranked[0].score, 0.95);
  assertEquals(logged.length, 1);
  assertEquals(logged[0].fallback, false);
  assertEquals(logged[0].userId, 'user-1');
});

Deno.test('appends candidates Claude omitted with score=null', async () => {
  const { deps } = makeDeps({
    callClaude: () =>
      Promise.resolve([{ recipe_id: 101, score: 0.9, reasoning: 'top' }]),
  });
  const res = await handle(
    authedRequest({ candidates: candidatesFixture, inventory: inventoryFixture }),
    deps,
  );
  const ranked = (await res.json()) as RankedCandidate[];
  assertEquals(ranked.length, 3);
  assertEquals(ranked[0].id, 101);
  assertEquals(ranked[1].score, null);
  assertEquals(ranked[2].score, null);
});

Deno.test('empty candidates short-circuits without calling Claude', async () => {
  let claudeCalls = 0;
  const { deps } = makeDeps({
    callClaude: () => {
      claudeCalls++;
      return Promise.resolve([]);
    },
  });
  const res = await handle(
    authedRequest({ candidates: [], inventory: inventoryFixture }),
    deps,
  );
  assertEquals(res.status, 200);
  const ranked = await res.json();
  assertEquals(ranked, []);
  assertEquals(claudeCalls, 0);
});

Deno.test('malformed Claude output falls back to ingredient-coverage ordering', async () => {
  const { deps, logged } = makeDeps({
    callClaude: () => Promise.resolve({ error: 'malformed' as const }),
  });
  const res = await handle(
    authedRequest({ candidates: candidatesFixture, inventory: inventoryFixture }),
    deps,
  );
  assertEquals(res.status, 200);
  const ranked = (await res.json()) as RankedCandidate[];
  // Caprese (3 used, 0 missed) should sort before Margherita (3 used, 2 missed)
  // and Pomodoro (2 used, 1 missed).
  assertEquals(ranked[0].id, 101);
  assertEquals(ranked[1].id, 303);
  assertEquals(ranked[2].id, 202);
  assert(ranked.every((r) => r.score === null));
  assertEquals(logged[0].fallback, true);
});

Deno.test('Claude transient/fatal returns 503 and records a fallback log', async () => {
  const { deps, logged } = makeDeps({
    callClaude: () => Promise.resolve({ error: 'fatal' as const }),
  });
  const res = await handle(
    authedRequest({ candidates: candidatesFixture, inventory: inventoryFixture }),
    deps,
  );
  assertEquals(res.status, 503);
  assertEquals(logged[0].fallback, true);
  assertEquals(logged[0].count, 0);
});

Deno.test('returns 401 when Authorization is missing', async () => {
  const { deps } = makeDeps();
  const req = new Request('https://example.test/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ candidates: candidatesFixture, inventory: [] }),
  });
  const res = await handle(req, deps);
  assertEquals(res.status, 401);
});

Deno.test('returns 400 for invalid JSON', async () => {
  const { deps } = makeDeps();
  const req = new Request('https://example.test/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${JWT_USER_1}`,
      'Content-Type': 'application/json',
    },
    body: '{not json',
  });
  const res = await handle(req, deps);
  assertEquals(res.status, 400);
});

Deno.test('OPTIONS preflight returns CORS headers', async () => {
  const { deps } = makeDeps();
  const req = new Request('https://example.test/', { method: 'OPTIONS' });
  const res = await handle(req, deps);
  assertEquals(res.status, 200);
  assert(res.headers.get('Access-Control-Allow-Origin'));
});

// =====================================================================
// Deno tests for recipes-by-ingredients.
// Run with: supabase functions test recipes-by-ingredients
// (or: deno test --allow-net --allow-env)
// =====================================================================

import { assertEquals } from 'jsr:@std/assert@^1.0.0';
import { handle, type Deps, type SpoonacularCandidate } from './index.ts';

// Hand-rolled JWT (no signature validation in our handler — only payload decode).
// Header={alg:HS256,typ:JWT}, Payload={sub:user-1}.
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

function spoonacularResponse(candidates: SpoonacularCandidate[]): Response {
  return new Response(JSON.stringify(candidates), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeDeps(over: Partial<Deps> = {}): Deps {
  return {
    fetch: () => Promise.resolve(spoonacularResponse([])),
    cacheGet: () => Promise.resolve(null),
    cachePut: () => Promise.resolve(),
    spoonacularKey: 'test-key',
    ...over,
  };
}

const sampleCandidate: SpoonacularCandidate = {
  id: 1,
  title: 'Tomato Soup',
  image: 'http://example.com/img.jpg',
  usedIngredientCount: 2,
  missedIngredientCount: 1,
  usedIngredients: [],
  missedIngredients: [],
};

Deno.test('returns candidates and writes the cache on a miss', async () => {
  let cacheWritten = false;
  let fetchCalled = 0;
  const deps = makeDeps({
    fetch: () => {
      fetchCalled++;
      return Promise.resolve(spoonacularResponse([sampleCandidate]));
    },
    cacheGet: () => Promise.resolve(null),
    cachePut: () => {
      cacheWritten = true;
      return Promise.resolve();
    },
  });
  const res = await handle(
    authedRequest({ ingredients: ['tomato', 'basil'] }),
    deps,
  );
  assertEquals(res.status, 200);
  const json = await res.json();
  assertEquals(json.candidates.length, 1);
  assertEquals(json.cached, false);
  assertEquals(cacheWritten, true);
  assertEquals(fetchCalled, 1);
});

Deno.test('returns candidates from cache on a hit and skips Spoonacular', async () => {
  let fetchCalled = 0;
  const deps = makeDeps({
    fetch: () => {
      fetchCalled++;
      return Promise.resolve(spoonacularResponse([sampleCandidate]));
    },
    cacheGet: () => Promise.resolve([sampleCandidate]),
  });
  const res = await handle(
    authedRequest({ ingredients: ['tomato', 'basil'] }),
    deps,
  );
  assertEquals(res.status, 200);
  const json = await res.json();
  assertEquals(json.cached, true);
  assertEquals(fetchCalled, 0);
});

Deno.test('returns 401 when Authorization header is missing', async () => {
  const req = new Request('https://example.test/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ingredients: ['tomato'] }),
  });
  const res = await handle(req, makeDeps());
  assertEquals(res.status, 401);
});

Deno.test('returns 400 for empty ingredients array', async () => {
  const res = await handle(authedRequest({ ingredients: [] }), makeDeps());
  assertEquals(res.status, 400);
});

Deno.test('returns 400 for invalid json body', async () => {
  const req = new Request('https://example.test/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${JWT_USER_1}`,
      'Content-Type': 'application/json',
    },
    body: '{not json',
  });
  const res = await handle(req, makeDeps());
  assertEquals(res.status, 400);
});

Deno.test('returns 503 when Spoonacular returns 402 (quota exceeded), no cache write', async () => {
  let cacheWritten = false;
  const res = await handle(
    authedRequest({ ingredients: ['tomato'] }),
    makeDeps({
      fetch: () => Promise.resolve(new Response('quota', { status: 402 })),
      cachePut: () => {
        cacheWritten = true;
        return Promise.resolve();
      },
    }),
  );
  assertEquals(res.status, 503);
  assertEquals(cacheWritten, false);
});

Deno.test('retries once on 5xx then succeeds', async () => {
  let calls = 0;
  const res = await handle(
    authedRequest({ ingredients: ['tomato'] }),
    makeDeps({
      fetch: () => {
        calls++;
        if (calls === 1) {
          return Promise.resolve(new Response('boom', { status: 502 }));
        }
        return Promise.resolve(spoonacularResponse([sampleCandidate]));
      },
    }),
  );
  assertEquals(res.status, 200);
  assertEquals(calls, 2);
});

Deno.test('returns 503 when Spoonacular fails twice', async () => {
  const res = await handle(
    authedRequest({ ingredients: ['tomato'] }),
    makeDeps({
      fetch: () => Promise.resolve(new Response('boom', { status: 502 })),
    }),
  );
  assertEquals(res.status, 503);
});

Deno.test('reordered ingredients hit the same cache row', async () => {
  const seen = new Set<string>();
  const deps = makeDeps({
    cacheGet: (hash) => {
      seen.add(hash);
      return Promise.resolve([sampleCandidate]);
    },
  });
  await handle(authedRequest({ ingredients: ['tomato', 'basil'] }), deps);
  await handle(authedRequest({ ingredients: ['basil', 'tomato'] }), deps);
  assertEquals(seen.size, 1);
});

Deno.test('OPTIONS preflight returns CORS headers', async () => {
  const req = new Request('https://example.test/', { method: 'OPTIONS' });
  const res = await handle(req, makeDeps());
  assertEquals(res.status, 200);
  const origin = res.headers.get('Access-Control-Allow-Origin');
  assertEquals(typeof origin, 'string');
});

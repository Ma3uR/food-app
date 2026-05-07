// =====================================================================
// recipes-by-ingredients
// Edge Function that takes the user's current ingredient list and
// returns a candidate recipe list, cached by ingredient hash.
//
// Request:  POST { ingredients: string[], dietary?: string[] }
// Auth:     Authorization: Bearer <Supabase JWT>
// Response: { candidates: SpoonacularCandidate[], cached: boolean }
// =====================================================================

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders, jsonResponse, preflight } from '../_shared/cors.ts';
import { authContextFromRequest, UnauthorizedError } from '../_shared/jwt.ts';
import { ingredientHash } from '../_shared/hash.ts';

interface RequestBody {
  ingredients?: unknown;
  dietary?: unknown;
}

export interface SpoonacularCandidate {
  id: number;
  title: string;
  image: string;
  usedIngredientCount: number;
  missedIngredientCount: number;
  usedIngredients: SpoonacularIngredient[];
  missedIngredients: SpoonacularIngredient[];
}

interface SpoonacularIngredient {
  id: number;
  name: string;
  original: string;
  amount: number;
  unit: string;
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export interface Deps {
  fetch: typeof fetch;
  cacheGet: (hash: string) => Promise<SpoonacularCandidate[] | null>;
  cachePut: (hash: string, candidates: SpoonacularCandidate[]) => Promise<void>;
  spoonacularKey: string;
}

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const pre = preflight(req);
  if (pre) return pre;
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'method_not_allowed' }, 405);
  }

  try {
    authContextFromRequest(req);
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return jsonResponse({ error: 'unauthorized', message: err.message }, 401);
    }
    return jsonResponse({ error: 'internal' }, 500);
  }

  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return jsonResponse({ error: 'invalid_json' }, 400);
  }

  const ingredients = Array.isArray(body.ingredients)
    ? body.ingredients.filter((x): x is string => typeof x === 'string')
    : [];
  const dietary = Array.isArray(body.dietary)
    ? body.dietary.filter((x): x is string => typeof x === 'string')
    : [];

  if (ingredients.length === 0) {
    return jsonResponse(
      { error: 'invalid_request', message: 'ingredients must be a non-empty array' },
      400,
    );
  }

  const hash = await ingredientHash(ingredients, dietary);

  const cached = await deps.cacheGet(hash);
  if (cached) {
    return jsonResponse({ candidates: cached, cached: true });
  }

  const candidates = await fetchSpoonacularWithRetry(ingredients, deps);
  if (!candidates) {
    return jsonResponse({ error: 'recipe_provider_unavailable' }, 503);
  }

  await deps.cachePut(hash, candidates);
  return jsonResponse({ candidates, cached: false });
}

async function fetchSpoonacularWithRetry(
  ingredients: string[],
  deps: Deps,
): Promise<SpoonacularCandidate[] | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await fetchSpoonacular(ingredients, deps);
    if (result.kind === 'ok') return result.candidates;
    if (result.kind === 'fatal') return null;
    // transient — back off and retry once
    await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
  }
  return null;
}

async function fetchSpoonacular(
  ingredients: string[],
  deps: Deps,
): Promise<
  | { kind: 'ok'; candidates: SpoonacularCandidate[] }
  | { kind: 'transient' }
  | { kind: 'fatal' }
> {
  const url = new URL('https://api.spoonacular.com/recipes/findByIngredients');
  url.searchParams.set('apiKey', deps.spoonacularKey);
  url.searchParams.set('ingredients', ingredients.join(','));
  url.searchParams.set('number', '20');
  url.searchParams.set('ranking', '2'); // minimize missing ingredients
  url.searchParams.set('ignorePantry', 'true');

  let response: Response;
  try {
    response = await deps.fetch(url.toString());
  } catch {
    return { kind: 'transient' };
  }

  if (response.status === 402 || response.status === 429) return { kind: 'fatal' };
  if (response.status >= 500) return { kind: 'transient' };
  if (!response.ok) return { kind: 'fatal' };

  try {
    const candidates = (await response.json()) as SpoonacularCandidate[];
    if (!Array.isArray(candidates)) return { kind: 'fatal' };
    return { kind: 'ok', candidates };
  } catch {
    return { kind: 'fatal' };
  }
}

// ---------------------------------------------------------------------
// Production wiring
// ---------------------------------------------------------------------

if (import.meta.main) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const spoonacularKey = Deno.env.get('SPOONACULAR_API_KEY') ?? '';

  const admin = createClient(supabaseUrl, serviceKey);

  const deps: Deps = {
    fetch: (input, init) => fetch(input, init),
    spoonacularKey,
    async cacheGet(hash) {
      const { data, error } = await admin
        .from('recipes_cache')
        .select('candidates, expires_at')
        .eq('ingredient_hash', hash)
        .maybeSingle();
      if (error || !data) return null;
      if (new Date(data.expires_at).getTime() < Date.now()) return null;
      return data.candidates as SpoonacularCandidate[];
    },
    async cachePut(hash, candidates) {
      const expiresAt = new Date(Date.now() + CACHE_TTL_MS).toISOString();
      await admin
        .from('recipes_cache')
        .upsert({ ingredient_hash: hash, candidates, expires_at: expiresAt });
    },
  };

  Deno.serve((req) => {
    return handle(req, deps).catch((err) => {
      console.error('recipes-by-ingredients fatal error', err);
      return new Response(JSON.stringify({ error: 'internal' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    });
  });
}

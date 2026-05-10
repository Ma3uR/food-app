// =====================================================================
// personalize-recipes
// Edge Function that takes a list of Spoonacular candidates plus the
// user's inventory and returns the candidates re-ranked by an OpenAI
// model, biased toward expiring-soon items.
//
// Request:  POST { candidates: SpoonacularCandidate[], inventory: InventoryItem[] }
// Auth:     Authorization: Bearer <Supabase JWT>
// Response: RankedCandidate[]  (full Spoonacular metadata + score + reasoning)
// =====================================================================

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders, jsonResponse, preflight } from '../_shared/cors.ts';
import { authContextFromRequest, UnauthorizedError } from '../_shared/jwt.ts';

interface SpoonacularCandidate {
  id: number;
  title: string;
  image: string;
  usedIngredientCount: number;
  missedIngredientCount: number;
  usedIngredients: Array<{ id: number; name: string; original: string }>;
  missedIngredients: Array<{ id: number; name: string; original: string }>;
}

interface InventoryItem {
  name: string;
  expires_at: string | null;
}

interface RankedRecipe {
  recipe_id: number;
  score: number;
  reasoning: string;
}

export interface RankedCandidate extends SpoonacularCandidate {
  score: number | null;
  reasoning: string;
}

export interface Deps {
  callModel: (
    inventory: InventoryItem[],
    candidates: SpoonacularCandidate[],
  ) => Promise<RankedRecipe[] | { error: 'transient' | 'fatal' | 'malformed' }>;
  logSuggestion: (
    userId: string,
    inventory: InventoryItem[],
    ranked: RankedCandidate[],
    fallback: boolean,
  ) => Promise<void>;
}

interface RequestBody {
  candidates?: unknown;
  inventory?: unknown;
}

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const pre = preflight(req);
  if (pre) return pre;
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'method_not_allowed' }, 405);
  }

  let userId: string;
  try {
    userId = authContextFromRequest(req).userId;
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

  const candidates = Array.isArray(body.candidates)
    ? (body.candidates as SpoonacularCandidate[])
    : [];
  const inventory = Array.isArray(body.inventory) ? (body.inventory as InventoryItem[]) : [];

  if (candidates.length === 0) {
    return jsonResponse([]);
  }

  const result = await deps.callModel(inventory, candidates);

  if (Array.isArray(result)) {
    const ranked = mergeRanking(candidates, result);
    await deps.logSuggestion(userId, inventory, ranked, false);
    return jsonResponse(ranked);
  }

  if (result.error === 'malformed') {
    const fallback = fallbackRanking(candidates);
    await deps.logSuggestion(userId, inventory, fallback, true);
    return jsonResponse(fallback);
  }

  // transient / fatal — surface 503 so the UI can fall back to natural ordering
  await deps.logSuggestion(userId, inventory, [], true);
  return jsonResponse({ error: 'personalization_unavailable' }, 503);
}

function mergeRanking(
  candidates: SpoonacularCandidate[],
  ranked: RankedRecipe[],
): RankedCandidate[] {
  const byId = new Map(candidates.map((c) => [c.id, c]));
  const seen = new Set<number>();
  const ordered: RankedCandidate[] = [];
  for (const r of ranked) {
    const c = byId.get(r.recipe_id);
    if (!c) continue;
    seen.add(c.id);
    ordered.push({ ...c, score: r.score, reasoning: r.reasoning });
  }
  // Append any candidates the model omitted with score=null so the user
  // never loses a result simply because the model under-ranked it.
  for (const c of candidates) {
    if (!seen.has(c.id)) {
      ordered.push({ ...c, score: null, reasoning: 'not ranked' });
    }
  }
  return ordered;
}

function fallbackRanking(candidates: SpoonacularCandidate[]): RankedCandidate[] {
  return candidates
    .slice()
    .sort(
      (a, b) =>
        b.usedIngredientCount - a.usedIngredientCount ||
        a.missedIngredientCount - b.missedIngredientCount,
    )
    .map((c) => ({ ...c, score: null, reasoning: 'fallback (Spoonacular order)' }));
}

// ---------------------------------------------------------------------
// OpenAI call
// ---------------------------------------------------------------------

const RANK_TOOL = {
  type: 'function' as const,
  function: {
    name: 'rank_recipes',
    description:
      'Rank the given candidate recipes for this user, biased toward recipes ' +
      'that use ingredients expiring soonest.',
    parameters: {
      type: 'object',
      properties: {
        ranked: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              recipe_id: { type: 'integer' },
              score: { type: 'number', minimum: 0, maximum: 1 },
              reasoning: { type: 'string' },
            },
            required: ['recipe_id', 'score', 'reasoning'],
          },
        },
      },
      required: ['ranked'],
    },
  },
};

const SYSTEM_PROMPT =
  'You are a kitchen assistant. Rank recipes for the user given the items in ' +
  'their fridge with their expiration dates. Strongly prefer recipes that use ' +
  'items expiring within the next 3 days. Score each candidate 0..1, where 1 ' +
  'is the strongest match. Return your ranking by calling the rank_recipes tool.';

interface OpenAIToolCall {
  id?: string;
  type: 'function';
  function: { name: string; arguments: string };
}

interface OpenAIResponse {
  choices?: Array<{
    message?: {
      role?: string;
      content?: string | null;
      tool_calls?: OpenAIToolCall[];
    };
    finish_reason?: string;
  }>;
}

async function callOpenAIReal(
  inventory: InventoryItem[],
  candidates: SpoonacularCandidate[],
  apiKey: string,
  model: string,
): Promise<RankedRecipe[] | { error: 'transient' | 'fatal' | 'malformed' }> {
  const userPayload = {
    inventory,
    candidates: candidates.map((c) => ({
      id: c.id,
      title: c.title,
      used: c.usedIngredients.map((i) => i.name),
      missed: c.missedIngredients.map((i) => i.name),
    })),
  };

  let response: Response;
  try {
    response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: JSON.stringify(userPayload) },
        ],
        tools: [RANK_TOOL],
        tool_choice: { type: 'function', function: { name: 'rank_recipes' } },
      }),
    });
  } catch {
    return { error: 'transient' };
  }

  if (response.status === 429 || response.status >= 500) {
    return { error: 'transient' };
  }
  if (!response.ok) return { error: 'fatal' };

  let body: OpenAIResponse;
  try {
    body = (await response.json()) as OpenAIResponse;
  } catch {
    return { error: 'malformed' };
  }

  const toolCall = body.choices?.[0]?.message?.tool_calls?.[0];
  if (!toolCall || toolCall.type !== 'function') return { error: 'malformed' };

  let input: { ranked?: unknown };
  try {
    input = JSON.parse(toolCall.function.arguments) as { ranked?: unknown };
  } catch {
    return { error: 'malformed' };
  }
  if (!Array.isArray(input.ranked)) return { error: 'malformed' };

  const ranked: RankedRecipe[] = [];
  for (const r of input.ranked) {
    if (
      typeof r !== 'object' ||
      r === null ||
      typeof (r as RankedRecipe).recipe_id !== 'number' ||
      typeof (r as RankedRecipe).score !== 'number' ||
      typeof (r as RankedRecipe).reasoning !== 'string'
    ) {
      return { error: 'malformed' };
    }
    ranked.push(r as RankedRecipe);
  }
  return ranked;
}

// ---------------------------------------------------------------------
// Production wiring
// ---------------------------------------------------------------------

if (import.meta.main) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const openAIKey = Deno.env.get('OPENAI_API_KEY') ?? '';
  const model = Deno.env.get('OPENAI_MODEL') ?? 'gpt-4o-mini';

  const admin = createClient(supabaseUrl, serviceKey);

  const deps: Deps = {
    callModel: (inv, cands) => callOpenAIReal(inv, cands, openAIKey, model),
    async logSuggestion(userId, inventory, ranked, fallback) {
      await admin.from('suggestions_log').insert({
        user_id: userId,
        inventory_snapshot: inventory,
        ranked_results: { ranked, fallback },
      });
    },
  };

  Deno.serve((req) =>
    handle(req, deps).catch((err) => {
      console.error('personalize-recipes fatal error', err);
      return new Response(JSON.stringify({ error: 'internal' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }),
  );
}

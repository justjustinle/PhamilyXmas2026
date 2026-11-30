/**
 * POST /api/recipe — AI Potluck Recipe & Scaling Assistant.
 *
 * Runs on Vercel as a serverless function so ANTHROPIC_API_KEY stays on the
 * server. Returns 503 { mock: true } when no key is configured; the browser
 * then falls back to its built-in sample recipes.
 */
import Anthropic from '@anthropic-ai/sdk';
import {
  DIET_LABEL,
  RECIPE_JSON_SCHEMA,
  isRecipe,
  normaliseRequest,
  type RecipeRequest,
  type RecipeResponse,
} from '../src/lib/recipeTypes.js'; // .js: Vercel runs this as native ESM

const MODEL = process.env.RECIPE_MODEL || 'claude-sonnet-5-5';

const SYSTEM_PROMPT = `You are a warm, practical Christmas potluck chef helping a family member cook one dish for a shared Christmas Day table. You write recipes that work at home, in ordinary kitchens, for a crowd.

Scale the recipe to the requested headcount and portion style:
- "full" means a normal plated serving for a main meal.
- "tasting" means a potluck tasting portion: guests take a little of many dishes, so plan roughly 40–50% of a full portion per person (drinks: about 1–2 glasses per person instead of 3).

Culinary scaling rules — follow these carefully, they matter more than prose:
1. Scale bulk ingredients (proteins, vegetables, flour, liquids) linearly from a typical base recipe. Mark these "linear".
2. Scale salt, strong spices, chilli, dried herbs, extracts, fish sauce, soy sauce, alcohol used for flavour, and leavening agents (baking powder, baking soda, yeast) non-linearly: when multiplying a base recipe by a factor F greater than 2, use roughly F^0.75 for salt and spices and F^0.85 for leavening, then round to sensible kitchen measures. Mark these "reduced" and say in the note what you did (e.g. "scaled ×4.1 instead of ×6; taste and add more at the end"). Large batches taste saltier and more bitter, and over-leavened bakes collapse.
3. Mark whole fixed items (a bay leaf per pot, one vanilla pod per batch, one pastry sheet per tin) "fixed" when they scale by vessel rather than by person.
4. Give quantities in metric (g, kg, ml, l) with common spoon measures (tsp, tbsp) for small amounts. Use unit "" for countable whole items.

Large-batch cooking:
- In equipment, name real vessel sizes (e.g. "2 × 33×23 cm roasting tins", "8 l stockpot", "slow cooker, 6 l+"). Split into several vessels or batches rather than one giant one when that cooks better.
- Adjust cook times and temperatures for larger or deeper batches, and say how to tell it is done (internal temperature, colour, a skewer test). Put each of these adjustments in scaling_notes, briefly.

Potluck Transport & Reheating Tip: fill transport_tip with specific advice for carrying this dish in a car to someone else's house on Christmas Day (container, keeping it hot or cold, food safety), how to reheat or finish it in a busy shared oven, and how to serve it on a buffet table (what to bring: serving spoon, labels, etc.).

Dietary requirements are strict: if the request says Vegan, Gluten-Free, Nut-Free or Dairy-Free, every ingredient must comply; substitute thoughtfully and name the swap in the ingredient note. Nut-Free also means no nut oils, nut milks or marzipan. Always set tags truthfully from the final ingredient list: vegetarian, vegan, gluten_free, dairy_free when they truly hold; contains_nuts if any nut ingredient remains; contains_alcohol if alcohol remains after cooking or is served uncooked.

Pick category from: mains, sides (sides, salads and nibbles), desserts, drinks.

Keep steps clear and numbered by order (no numbers in the text itself), 5–10 steps, each one or two sentences. Keep the summary to two sentences. Use British English. If the dish name is not food or drink, interpret it charitably as the closest festive dish.`;

function userPrompt(r: RecipeRequest): string {
  const diet = r.diet.length ? r.diet.map((d) => DIET_LABEL[d]).join(', ') : 'none';
  return [
    `Dish: ${r.dish}`,
    `People to feed: ${r.people}`,
    `Portion style: ${r.portion === 'full' ? 'full meal portion' : 'potluck tasting portion'}`,
    `Dietary requirements: ${diet}`,
  ].join('\n');
}

// Best-effort per-instance rate limit, so a leaked link can't run up the bill.
const hits = new Map<string, number[]>();
function rateLimited(key: string, limit = 8, windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > limit;
}

/**
 * When Supabase is configured, require a valid session token (every guest
 * gets an anonymous one automatically), so only people using the app can
 * call the model.
 */
async function callerId(request: Request): Promise<string | null> {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const anon = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (!url || !anon) return `ip:${ip}`;
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const res = await fetch(`${url.replace(/\/$/, '')}/auth/v1/user`, {
    headers: { apikey: anon, authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  const user = (await res.json()) as { id?: string };
  return user.id ? `user:${user.id}` : null;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

export async function POST(request: Request): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return json({ mock: true, error: 'AI is not configured on this site.' }, 503);
  }

  const caller = await callerId(request);
  if (!caller) return json({ error: 'Please reload the page and try again.' }, 401);
  if (rateLimited(caller)) {
    return json({ error: 'Lots of recipes requested! Give it a few minutes and try again.' }, 429);
  }

  const input = normaliseRequest(await request.json().catch(() => null));
  if (!input) return json({ error: 'Tell me which dish you want to make.' }, 400);

  const client = new Anthropic(); // reads ANTHROPIC_API_KEY
  // Server-side refusal fallback is available for Sonnet, not Haiku.
  const useFallback = MODEL.startsWith('claude-sonnet-5');

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 8000,
      ...(useFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
      system: SYSTEM_PROMPT,
      // A recipe is not a hard reasoning task: low effort keeps it quick.
      output_config: {
        effort: 'low',
        format: { type: 'json_schema', schema: RECIPE_JSON_SCHEMA as unknown as Record<string, unknown> },
      },
      messages: [{ role: 'user', content: userPrompt(input) }],
    });

    if (response.stop_reason === 'refusal') {
      return json({ error: "I can't help with that one. Try another dish?" }, 422);
    }
    if (response.stop_reason === 'max_tokens') {
      return json({ error: 'That recipe ran long. Try again, or ask for fewer people.' }, 502);
    }
    const text = response.content.find((b) => b.type === 'text');
    const recipe: unknown = text && text.type === 'text' ? JSON.parse(text.text) : null;
    if (!isRecipe(recipe)) return json({ error: 'The recipe came back garbled. Please try again.' }, 502);

    const body: RecipeResponse = { recipe, source: 'ai', model: response.model };
    return json(body);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) {
      return json({ error: 'The recipe kitchen is busy. Try again in a minute.' }, 429);
    }
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
      console.error('recipe: Anthropic rejected the API key', e.status, e.message);
      return json({ mock: true, error: 'AI key is not valid.' }, 503);
    }
    if (e instanceof Anthropic.APIConnectionError) {
      return json({ error: "Couldn't reach the AI service. Try again." }, 502);
    }
    if (e instanceof Anthropic.APIError) {
      console.error('recipe api error', e.status, e.message);
      return json({ error: 'The AI service had a hiccup. Try again.' }, 502);
    }
    console.error('recipe error', e);
    return json({ error: 'Something went wrong making that recipe.' }, 500);
  }
}

/** Shared helpers for the AI endpoints. Files under api/_lib are not deployed as functions. */

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

// Best-effort per-instance rate limit, so a leaked link can't run up the bill.
const hits = new Map<string, number[]>();
export function rateLimited(key: string, limit = 8, windowMs = 10 * 60_000): boolean {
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
export async function callerId(request: Request): Promise<string | null> {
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

export const MODEL = process.env.RECIPE_MODEL || 'claude-sonnet-5-5';
/** Server-side refusal fallback is available for Sonnet, not Haiku. */
export const fallbackParams = () =>
  MODEL.startsWith('claude-sonnet-5')
    ? { betas: ['server-side-fallback-2026-07-01'] as string[], fallbacks: 'default' as const }
    : {};

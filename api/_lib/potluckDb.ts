/**
 * Server-side access to the potluck database for the MCP server (api/mcp.ts).
 *
 * Reads use the public anon key, like the page. Every change runs as a fresh
 * anonymous Supabase session, so Row Level Security and the database's own
 * functions decide what is allowed, exactly as for a guest's phone:
 *  - as a guest: join_as_guest(name), the same step as "Yes, that's me" on the page
 *  - as the host: verify_host_pin(pin), the same check (and rate limit) as the page
 * The session is signed out (and its host row dropped) when the action ends.
 */
import type { CategoryId, Dish, EventDetails, Rsvp, TagId } from '../../src/lib/types.js';

export interface Snapshot {
  event: EventDetails;
  dishes: Dish[];
  rsvps: Rsvp[];
}

/** An error whose message is safe and useful to show to the person. */
export class UserError extends Error {}

const config = () => {
  const url = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const anon = (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
  return url && anon ? { url, anon } : null;
};

export const isConfigured = () => config() !== null;

interface PgError {
  code?: string;
  message?: string;
}

/** Turn a PostgREST error into something a guest can read. */
function friendly(status: number, body: PgError): Error {
  const msg = body.message ?? '';
  if (body.code === '23505' && /rsvps_active_name_uidx/.test(msg)) {
    return new UserError('Someone with that name is already on the guest list. Add something to tell them apart, e.g. "Linh (Hai\'s side)".');
  }
  if (body.code === '23505') return new UserError('That is already on the list.');
  if (body.code === '42501' && /row-level security/i.test(msg)) return new UserError('That is not allowed.');
  if (body.code === 'P0001' || body.code === '42501' || body.code === '28000') return new UserError(msg);
  if (body.code === '23514') return new UserError('That is too long or not a valid value.');
  if (status === 401 || status === 403) return new UserError('That is not allowed.');
  return new Error(`Supabase error ${status} ${body.code ?? ''}: ${msg}`);
}

async function call<T>(path: string, init: RequestInit & { token?: string; prefer?: string } = {}): Promise<T> {
  const c = config();
  if (!c) throw new UserError('This site has no database connected yet, so nothing can be changed.');
  const headers: Record<string, string> = {
    apikey: c.anon,
    authorization: `Bearer ${init.token ?? c.anon}`,
    'content-type': 'application/json',
  };
  if (init.prefer) headers.prefer = init.prefer;
  const res = await fetch(`${c.url}${path}`, { ...init, headers });
  const text = await res.text();
  const body = text ? (JSON.parse(text) as unknown) : null;
  if (!res.ok) throw friendly(res.status, (body ?? {}) as PgError);
  return body as T;
}

export async function loadSnapshot(): Promise<Snapshot> {
  const [events, dishes, rsvps] = await Promise.all([
    call<EventDetails[]>('/rest/v1/event_details?select=*&id=eq.1'),
    call<Dish[]>('/rest/v1/active_dishes?select=*&order=created_at.asc'),
    call<Rsvp[]>('/rest/v1/active_rsvps?select=*&order=created_at.asc'),
  ]);
  if (!events[0]) throw new UserError('The event has not been set up yet.');
  return { event: events[0], dishes, rsvps };
}

const normalise = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
export const sameName = (a: string, b: string) => normalise(a) === normalise(b);

/** One anonymous Supabase session, used for a single MCP action. */
export class Session {
  private constructor(
    private token: string,
    readonly authUid: string,
  ) {}

  /** The guest this session acts as (after joinAs), else its own id. */
  ownerUid = '';
  private host = false;

  static async start(): Promise<Session> {
    try {
      const res = await call<{ access_token?: string; user?: { id?: string } }>('/auth/v1/signup', {
        method: 'POST',
        body: JSON.stringify({ data: {} }),
      });
      if (!res.access_token || !res.user?.id) throw new Error('no session in signup response');
      const s = new Session(res.access_token, res.user.id);
      s.ownerUid = res.user.id;
      return s;
    } catch (e) {
      if (e instanceof UserError) throw e;
      console.error('mcp: anonymous sign-in failed', e);
      throw new UserError(
        "Couldn't start a session with the database. Check that anonymous sign-ins are on and CAPTCHA is off in Supabase.",
      );
    }
  }

  /** Run `fn` in a fresh session and always clean up afterwards. */
  static async run<T>(fn: (s: Session) => Promise<T>): Promise<T> {
    const s = await Session.start();
    try {
      return await fn(s);
    } finally {
      await s.end();
    }
  }

  rest<T>(path: string, init: RequestInit & { prefer?: string } = {}) {
    return call<T>(`/rest/v1/${path}`, { ...init, token: this.token });
  }

  rpc<T>(fn: string, args: Record<string, unknown>) {
    return this.rest<T>(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });
  }

  /** PATCH rows and return them; zero rows means RLS hid them (not allowed). */
  async update<T>(table: string, filter: string, patch: Record<string, unknown>): Promise<T[]> {
    return this.rest<T[]>(`${table}?${filter}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
      prefer: 'return=representation',
    });
  }

  async insert<T>(table: string, row: Record<string, unknown>): Promise<T> {
    const rows = await this.rest<T[]>(table, { method: 'POST', body: JSON.stringify(row), prefer: 'return=representation' });
    return rows[0];
  }

  /** "Yes, that's me": act as the guest on the list with this name. */
  async joinAs(name: string): Promise<string> {
    this.ownerUid = String(await this.rpc<string>('join_as_guest', { guest_name: name }));
    return this.ownerUid;
  }

  async becomeHost(pin: string): Promise<void> {
    const ok = await this.rpc<boolean>('verify_host_pin', { pin });
    if (!ok) throw new UserError('That host PIN is not right.');
    this.host = true;
  }

  async end(): Promise<void> {
    try {
      if (this.host) await this.rest(`hosts?user_id=eq.${this.authUid}`, { method: 'DELETE' });
    } catch (e) {
      console.error('mcp: could not drop host row', e);
    }
    try {
      await call('/auth/v1/logout', { method: 'POST', token: this.token });
    } catch {
      // The token expires on its own.
    }
  }
}

export type { CategoryId, Dish, Rsvp, TagId };

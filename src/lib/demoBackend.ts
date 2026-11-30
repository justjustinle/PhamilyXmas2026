import { DEFAULT_EVENT } from './constants';
import type { Backend, Dish, EventDetails, Rsvp, Snapshot } from './types';
import { store, uuid } from './util';

/**
 * Demo Mode: everything lives in localStorage, so the app works with no
 * Supabase project. Other tabs in the same browser update live via the
 * `storage` event, and ownership rules mirror the real RLS policies.
 */

const DATA_KEY = 'phamily.demo.data.v6';
const UID_KEY = 'phamily.demo.uid';

interface DemoData extends Snapshot {
  hosts: string[];
  codes: Record<string, string>; // code hash -> user id
}

export const SAMPLE_PREFIX = 'sample-';

function iso(minutesAgo: number) {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString();
}

function seed(): DemoData {
  const dish = (
    n: number,
    who: string,
    dish_name: string,
    category: Dish['category'],
    tags: Dish['tags'],
    notes = '',
  ): Dish => ({
    id: `${SAMPLE_PREFIX}dish-${n}`,
    user_id: `${SAMPLE_PREFIX}${who.toLowerCase().replace(/\W+/g, '-')}`,
    guest_name: who,
    dish_name,
    category,
    tags,
    notes,
    suggestion_id: null,
    created_at: iso(600 - n * 30),
    updated_at: iso(600 - n * 30),
  });
  const rsvp = (
    n: number,
    name: string,
    status: Rsvp['status'],
    extra_people: number,
    dietary = '',
  ): Rsvp => ({
    id: `${SAMPLE_PREFIX}rsvp-${n}`,
    user_id: `${SAMPLE_PREFIX}${name.toLowerCase().replace(/\W+/g, '-')}`,
    name,
    status,
    extra_people,
    dietary,
    created_at: iso(700 - n * 30),
    updated_at: iso(700 - n * 30),
  });
  return {
    event: { ...DEFAULT_EVENT, updated_at: iso(800) },
    dishes: [
      dish(1, 'Auntie Mai', 'Crispy spring rolls', 'sides', ['vegetarian', 'dairy_free'], 'Makes about 30'),
      dish(2, 'Uncle Tuan', 'Honey-glazed roast turkey', 'mains', ['gluten_free', 'dairy_free'], 'Needs 15 mins in the oven'),
      dish(3, 'Grandma Hoa', 'Rosemary roast potatoes', 'sides', ['vegan', 'vegetarian', 'gluten_free', 'dairy_free']),
      dish(4, 'Linh', 'Christmas pudding', 'desserts', ['vegetarian', 'contains_alcohol'], 'Serves 10. Brandy butter on the side'),
      dish(5, 'Kevin', 'Mulled wine', 'drinks', ['vegan', 'vegetarian', 'contains_alcohol'], 'Bringing a flask of a non-alcoholic one too'),
    ],
    rsvps: [
      rsvp(1, 'Auntie Mai', 'coming', 0),
      rsvp(2, 'Uncle Tuan', 'coming', 0),
      rsvp(3, 'Grandma Hoa', 'coming', 0),
      rsvp(4, 'Linh', 'coming', 0),
      rsvp(5, 'Kevin', 'coming', 0),
      rsvp(6, 'Cousin Bao', 'coming', 0),
    ],
    suggestions: [],
    hosts: [],
    codes: {},
  };
}

function load(): DemoData {
  const raw = store.get(DATA_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as DemoData;
    } catch {
      /* fall through and reseed */
    }
  }
  const fresh = seed();
  store.set(DATA_KEY, JSON.stringify(fresh));
  return fresh;
}

function save(d: DemoData) {
  store.set(DATA_KEY, JSON.stringify(d));
}

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

async function hash(code: string): Promise<string> {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return `plain:${code}`; // crypto.subtle needs HTTPS; fine for a local demo
  }
}

export function createDemoBackend(): Backend {
  let uid = store.get(UID_KEY) ?? '';
  if (!uid) {
    uid = uuid();
    store.set(UID_KEY, uid);
  }

  const canEdit = (d: DemoData, ownerId: string) => ownerId === uid || d.hosts.includes(uid);

  return {
    mode: 'demo',

    async init() {
      return uid;
    },

    async accessToken() {
      return null;
    },

    async fetchAll() {
      const d = load();
      return clone({ event: d.event, dishes: d.dishes, rsvps: d.rsvps, suggestions: d.suggestions ?? [] });
    },

    async fetchIsHost() {
      return load().hosts.includes(uid);
    },

    subscribe(_onChange, onResync, onConnection) {
      onConnection('live');
      const onStorage = (e: StorageEvent) => {
        if (e.key === DATA_KEY) onResync();
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    },

    async saveDish(dish, isNew) {
      await wait();
      const d = load();
      const existing = d.dishes.find((x) => x.id === dish.id);
      if (isNew) {
        if (dish.user_id !== uid) throw new Error('NOT_ALLOWED');
        d.dishes.push(dish);
      } else {
        if (!existing || !canEdit(d, existing.user_id)) throw new Error('NOT_ALLOWED');
        Object.assign(existing, { ...dish, user_id: existing.user_id, updated_at: new Date().toISOString() });
      }
      save(d);
    },

    async deleteDish(id) {
      await wait();
      const d = load();
      const existing = d.dishes.find((x) => x.id === id);
      if (!existing || !canEdit(d, existing.user_id)) throw new Error('NOT_ALLOWED');
      d.dishes = d.dishes.filter((x) => x.id !== id);
      save(d);
    },

    async saveRsvp(r, isNew) {
      await wait();
      const d = load();
      const mineAlready = d.rsvps.find((x) => x.user_id === r.user_id);
      if (isNew && !mineAlready) {
        if (r.user_id !== uid) throw new Error('NOT_ALLOWED');
        d.rsvps.push(r);
      } else {
        const existing = isNew ? mineAlready : d.rsvps.find((x) => x.id === r.id);
        if (!existing || !canEdit(d, existing.user_id)) throw new Error('NOT_ALLOWED');
        Object.assign(existing, {
          name: r.name,
          status: r.status,
          extra_people: r.extra_people,
          dietary: r.dietary,
          updated_at: new Date().toISOString(),
        });
      }
      save(d);
    },

    async saveSuggestion(s) {
      await wait();
      const d = load();
      if (s.user_id !== uid) throw new Error('NOT_ALLOWED');
      d.suggestions = [...(d.suggestions ?? []), s];
      save(d);
    },

    async deleteSuggestion(id) {
      await wait();
      const d = load();
      const existing = (d.suggestions ?? []).find((x) => x.id === id);
      if (!existing || !canEdit(d, existing.user_id)) throw new Error('NOT_ALLOWED');
      d.suggestions = d.suggestions.filter((x) => x.id !== id);
      // Mirror "on delete set null"
      for (const x of d.dishes) if (x.suggestion_id === id) x.suggestion_id = null;
      save(d);
    },

    async deleteRsvp(id) {
      await wait();
      const d = load();
      const existing = d.rsvps.find((x) => x.id === id);
      if (!existing || !canEdit(d, existing.user_id)) throw new Error('NOT_ALLOWED');
      d.rsvps = d.rsvps.filter((x) => x.id !== id);
      save(d);
    },

    async updateEvent(patch) {
      await wait();
      const d = load();
      if (!d.hosts.includes(uid)) throw new Error('NOT_ALLOWED');
      d.event = { ...d.event, ...patch, updated_at: new Date().toISOString() } as EventDetails;
      save(d);
    },

    async verifyHostPin(pin) {
      await wait(400);
      // Demo Mode has no server, so there is no real PIN: any 4–8 digits unlock.
      if (!/^\d{4,8}$/.test(pin.trim())) return false;
      const d = load();
      if (!d.hosts.includes(uid)) d.hosts.push(uid);
      save(d);
      return true;
    },

    async leaveHost() {
      const d = load();
      d.hosts = d.hosts.filter((h) => h !== uid);
      save(d);
    },

    async createRecoveryCode() {
      await wait();
      const code = uuid().replace(/-/g, '') + uuid().replace(/-/g, '');
      const d = load();
      d.codes[await hash(code)] = uid;
      save(d);
      return code;
    },

    async redeemRecoveryCode(code) {
      await wait();
      const d = load();
      const h = await hash(code.trim());
      const oldUid = d.codes[h];
      if (!oldUid) throw new Error('That edit link is not valid.');
      if (oldUid !== uid) {
        if (d.rsvps.some((r) => r.user_id === oldUid)) d.rsvps = d.rsvps.filter((r) => r.user_id !== uid);
        for (const x of d.dishes) if (x.user_id === oldUid) x.user_id = uid;
        for (const x of d.rsvps) if (x.user_id === oldUid) x.user_id = uid;
        for (const k of Object.keys(d.codes)) if (d.codes[k] === oldUid) d.codes[k] = uid;
        if (d.hosts.includes(oldUid)) d.hosts = [...d.hosts.filter((x) => x !== oldUid), uid];
        save(d);
      }
      const name =
        d.rsvps.find((r) => r.user_id === uid)?.name ??
        d.dishes.filter((x) => x.user_id === uid).at(-1)?.guest_name ??
        null;
      return { name, userId: uid };
    },

    async joinAs(name) {
      const d = load();
      const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
      const n = norm(name);
      const target = [...d.rsvps].sort((a, b) => (a.created_at < b.created_at ? -1 : 1)).find((r) => norm(r.name) === n)?.user_id;
      if (!n || !target || target === uid) return uid;
      const mine = d.rsvps.find((r) => r.user_id === uid);
      if (!mine || norm(mine.name) === n) {
        // Same person on another device: bring this device's entries along.
        d.rsvps = d.rsvps.filter((r) => r.user_id !== uid);
        for (const x of d.dishes) if (x.user_id === uid) x.user_id = target;
        for (const x of d.suggestions ?? []) if (x.user_id === uid) x.user_id = target;
        if (d.hosts.includes(uid) && !d.hosts.includes(target)) d.hosts.push(target);
        save(d);
      }
      uid = target;
      store.set(UID_KEY, uid);
      return uid;
    },

    async resetIdentity() {
      uid = uuid();
      store.set(UID_KEY, uid);
      return uid;
    },

    resetDemo() {
      save(seed());
    },
  };
}

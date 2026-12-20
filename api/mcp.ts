/**
 * /api/mcp — an MCP server (Streamable HTTP, stateless JSON) for the Phamily Xmas Dinner.
 *
 * Add https://<your-site>/api/mcp as a custom connector in Claude (or any MCP
 * client). Anyone can ask about the dinner, guests can do what they can do on
 * the page, and the host (with the host PIN) can do what host mode can do.
 *
 *  - Reading uses the public anon key: the same data the page shows everyone.
 *  - Guest actions name the guest. Like "Yes, that's me" on the page, naming a
 *    guest is enough to act as them: this is a family dinner, not a bank.
 *  - Host actions need the host PIN, checked by the database (verify_host_pin,
 *    with its rate limit). The PIN is never stored here.
 *  - Every change runs as its own short anonymous session, so Row Level Security
 *    and the database functions enforce the same rules as on the page.
 *  - Removing is always a soft delete that the host can restore.
 *
 * Set MCP_READ_ONLY=1 to offer only the reading tools.
 * Without Supabase settings it answers from a small built-in sample menu.
 */
import { similarDishes } from '../src/lib/similar.js';
import type { CategoryId, Dish, EventDetails, Rsvp, TagId } from '../src/lib/types.js';
import { Session, UserError, isConfigured, loadSnapshot, sameName, type Snapshot } from './_lib/potluckDb.js';

const SERVER_INFO = { name: 'phamily-xmas-dinner', title: 'Phamily Xmas Dinner', version: '2.0.0' };
const PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];

const COURSES: { id: CategoryId; label: string }[] = [
  { id: 'mains', label: 'Mains' },
  { id: 'sides', label: 'Sides' },
  { id: 'desserts', label: 'Desserts' },
  { id: 'drinks', label: 'Drinks' },
];
const COURSE_IDS = COURSES.map((c) => c.id);
const TAG_LABEL: Record<TagId, string> = {
  vegetarian: 'vegetarian',
  vegan: 'vegan',
  gluten_free: 'gluten-free',
  dairy_free: 'dairy-free',
  contains_nuts: 'contains nuts',
  contains_alcohol: 'contains alcohol',
};
const TAG_IDS = Object.keys(TAG_LABEL) as TagId[];
const LIMITS = { name: 40, dish: 60, notes: 140, title: 80, time: 60, venue: 120, hostNote: 280 };

const readOnly = () => /^(1|true|yes)$/i.test(process.env.MCP_READ_ONLY ?? '');

const READ_INSTRUCTIONS = `The Phamily Xmas Dinner, a family Christmas potluck: each guest brings a dish.

Reading: get_event, list_menu, list_guests, check_dish and whats_needed answer questions about the dinner.`;

const WRITE_INSTRUCTIONS = `

Guests: join_dinner puts someone on the guest list (being on it means they are coming). claim_dish, edit_dish, remove_dish, rename_guest and leave_dinner act as a named guest, who can only change their own dishes. Ask the person who they are rather than guessing a name, and run check_dish before claiming. Confirm with the person before remove_dish or leave_dinner.

Host: tools starting host_ need the host PIN. Only use a PIN the person gives you in this conversation; never guess one. With host_pin, edit_dish, remove_dish and rename_guest can change anyone's. Removing is always a soft delete that the host can undo with host_list_removed and host_restore.`;

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

interface Data extends Snapshot {
  sample: boolean;
}

/** The page shows each dish under its guest's current name; do the same. */
function withCurrentNames(s: Snapshot): Snapshot {
  const names = new Map(s.rsvps.map((r) => [r.user_id, r.name]));
  return { ...s, dishes: s.dishes.map((d) => ({ ...d, guest_name: names.get(d.user_id) ?? d.guest_name })) };
}

async function loadData(): Promise<Data> {
  if (!isConfigured()) return sampleData();
  return { ...withCurrentNames(await loadSnapshot()), sample: false };
}

function sampleData(): Data {
  const at = new Date(0).toISOString();
  const guest = (id: string, name: string): Rsvp => ({ id, user_id: id, name, created_at: at, updated_at: at, deleted_at: null });
  const dish = (id: string, user: string, name: string, dish_name: string, category: CategoryId, tags: TagId[] = []): Dish => ({
    id, user_id: user, guest_name: name, dish_name, category, tags, notes: '', created_at: at, updated_at: at, deleted_at: null,
  });
  return {
    sample: true,
    event: {
      id: 1,
      title: 'Phamily Xmas Dinner 2026',
      event_date: '2026-12-25',
      event_time: 'TBC',
      venue: 'TBC',
      host_note: 'Bring your dish ready to serve, plus a serving spoon.',
      category_targets: { mains: 3, sides: 4, desserts: 3, drinks: 3 },
      updated_at: at,
    },
    rsvps: [guest('g1', 'Mai'), guest('g2', 'Linh'), guest('g3', 'Sam')],
    dishes: [
      dish('d1', 'g1', 'Mai', 'Honey-glazed ham', 'mains'),
      dish('d2', 'g2', 'Linh', 'Roast potatoes', 'sides', ['vegan', 'gluten_free']),
      dish('d3', 'g3', 'Sam', 'Mulled wine', 'drinks', ['contains_alcohol']),
    ],
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type Args = Record<string, unknown>;

const courseOf = (id: string) => COURSES.find((c) => c.id === id)?.label ?? id;
const describeDish = (d: Dish) => {
  const extras = [...d.tags.map((t) => TAG_LABEL[t] ?? t), d.notes.trim()].filter(Boolean);
  return `${d.dish_name} (${d.guest_name}${extras.length ? `; ${extras.join(', ')}` : ''})`;
};
const dishJson = (d: Dish) => ({ id: d.id, dish: d.dish_name, guest: d.guest_name, course: d.category, tags: d.tags, notes: d.notes });
const sampleNote = (data: Data) => (data.sample ? '\n\n(Sample data: this site has no database connected yet.)' : '');
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function courseStatus(data: Data, course: CategoryId) {
  const dishes = data.dishes.filter((d) => d.category === course);
  const target = data.event.category_targets?.[course] ?? 0;
  return { dishes, target, needed: Math.max(0, target - dishes.length) };
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');

/** A text argument, trimmed and length-checked. Undefined when absent and optional. */
function field(args: Args, key: string, label: string, max: number, required: true): string;
function field(args: Args, key: string, label: string, max: number, required?: false): string | undefined;
function field(args: Args, key: string, label: string, max: number, required = false): string | undefined {
  const raw = args[key];
  if (raw === undefined || raw === null) {
    if (required) throw new UserError(`${label} is needed.`);
    return undefined;
  }
  if (typeof raw !== 'string') throw new UserError(`${label} must be text.`);
  const v = key === 'notes' || key === 'host_note' ? raw.trim() : str(raw);
  if (required && !v) throw new UserError(`${label} is needed.`);
  if (v.length > max) throw new UserError(`${label} can be at most ${max} characters.`);
  return v;
}

function course(args: Args, required: boolean): CategoryId | undefined {
  if (args.course === undefined) {
    if (required) throw new UserError(`Pick a course: ${COURSE_IDS.join(', ')}.`);
    return undefined;
  }
  if (!COURSE_IDS.includes(args.course as CategoryId)) throw new UserError(`course must be one of: ${COURSE_IDS.join(', ')}.`);
  return args.course as CategoryId;
}

function tags(args: Args): TagId[] | undefined {
  if (args.tags === undefined) return undefined;
  if (!Array.isArray(args.tags) || args.tags.some((t) => !TAG_IDS.includes(t as TagId))) {
    throw new UserError(`tags must be a list of: ${TAG_IDS.join(', ')}.`);
  }
  return [...new Set(args.tags as TagId[])];
}

/** The active guest with this name, or a helpful error. */
function findGuest(data: Snapshot, name: string): Rsvp {
  const g = data.rsvps.find((r) => sameName(r.name, name));
  if (g) return g;
  const close = data.rsvps.filter((r) => r.name.toLowerCase().includes(name.toLowerCase())).map((r) => r.name);
  throw new UserError(
    `Nobody called "${name}" is on the guest list.${close.length ? ` Did you mean ${close.join(' or ')}?` : ' Use join_dinner to add them.'}`,
  );
}

/** A dish by id or by name among `pool`. */
function findDish(pool: Dish[], ref: string, whose: string): Dish {
  const byId = pool.find((d) => d.id === ref);
  if (byId) return byId;
  const exact = pool.filter((d) => sameName(d.dish_name, ref));
  const matches = exact.length ? exact : pool.filter((d) => d.dish_name.toLowerCase().includes(ref.toLowerCase()));
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) {
    throw new UserError(`More than one dish matches "${ref}": ${matches.map((d) => `${d.dish_name} (${d.guest_name}, id ${d.id})`).join('; ')}. Pass the id.`);
  }
  throw new UserError(`${whose} has no dish called "${ref}".${pool.length ? ` There is: ${pool.map((d) => d.dish_name).join(', ')}.` : ''}`);
}

const now = () => new Date().toISOString();

/**
 * Who this action runs as.
 *  - host_pin given: the host (checked by the database). guest_name, if given,
 *    only picks whose entry or dishes to work on.
 *  - otherwise: the named guest, linked the same way as "Yes, that's me".
 */
async function actAs(s: Session, args: Args): Promise<{ data: Snapshot; guest: Rsvp | null; host: boolean }> {
  const pin = str(args.host_pin);
  const name = str(args.guest_name);
  if (!pin && !name) throw new UserError('Say which guest you are acting as (guest_name), or give the host PIN.');
  if (pin) await s.becomeHost(pin);
  const data = withCurrentNames(await loadSnapshot());
  const guest = name ? findGuest(data, name) : null;
  if (!pin) await s.joinAs(guest!.name);
  return { data, guest, host: !!pin };
}

/** The dishes this action may touch: one guest's, or (host only) everyone's. */
const dishPool = (data: Snapshot, guest: Rsvp | null) => (guest ? data.dishes.filter((d) => d.user_id === guest.user_id) : data.dishes);

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------

type ToolResult = { text: string; structured?: Record<string, unknown> };
type Kind = 'read' | 'write' | 'destructive';

interface Tool {
  name: string;
  title: string;
  description: string;
  kind: Kind;
  inputSchema: Record<string, unknown>;
  run: (args: Args) => Promise<ToolResult>;
}

const obj = (properties: Record<string, unknown>, required: string[] = []) => ({
  type: 'object',
  properties,
  ...(required.length ? { required } : {}),
  additionalProperties: false,
});
const P = {
  course: { type: 'string', enum: COURSE_IDS, description: 'mains, sides, desserts or drinks' },
  courseFilter: { type: 'string', enum: COURSE_IDS, description: 'Optional: one course. Leave out for all.' },
  guest: { type: 'string', maxLength: LIMITS.name, description: 'The guest you are acting as, as on the guest list. Ask the person; never guess.' },
  pin: { type: 'string', description: 'The host PIN, only if the person gave it to you in this conversation.' },
  dish: { type: 'string', description: 'The dish name as on the menu, or its id from list_menu.' },
  dishName: { type: 'string', maxLength: LIMITS.dish, description: 'The dish, e.g. "Roast potatoes".' },
  tags: { type: 'array', items: { type: 'string', enum: TAG_IDS }, description: 'Dietary tags.' },
  notes: { type: 'string', maxLength: LIMITS.notes, description: 'Optional short note, e.g. "needs oven space".' },
};

const READ_TOOLS: Tool[] = [
  {
    name: 'get_event',
    title: 'Event details',
    kind: 'read',
    description: 'The dinner itself: title, date, time, venue, the host note and how many guests are coming.',
    inputSchema: obj({}),
    run: async () => {
      const data = await loadData();
      const e = data.event;
      const date = new Date(`${String(e.event_date).slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
      });
      const lines = [
        e.title,
        `When: ${date}, ${e.event_time}`,
        `Where: ${e.venue}`,
        e.host_note ? `Host note: ${e.host_note}` : '',
        `Guests coming: ${data.rsvps.length}`,
        `Dishes claimed: ${data.dishes.length}`,
      ];
      return {
        text: lines.filter(Boolean).join('\n') + sampleNote(data),
        structured: { ...e, guest_count: data.rsvps.length, dish_count: data.dishes.length, sample: data.sample },
      };
    },
  },
  {
    name: 'list_menu',
    title: 'Menu',
    kind: 'read',
    description: "Every dish claimed so far, grouped by course, with who brings it, dietary tags, notes and ids, plus how many more each course needs against the host's target.",
    inputSchema: obj({ course: P.courseFilter }),
    run: async (args) => {
      const only = course(args, false);
      const data = await loadData();
      const sections = COURSES.filter((c) => !only || c.id === only).map((c) => {
        const s = courseStatus(data, c.id);
        const head = `${c.label}: ${s.dishes.length} of ${s.target}${s.needed ? `, ${s.needed} still needed` : ', covered'}`;
        const lines = s.dishes.length ? s.dishes.map((d) => `- ${describeDish(d)}`) : ['- nothing yet'];
        return { text: [head, ...lines].join('\n'), course: c.id, ...s };
      });
      return {
        text: sections.map((s) => s.text).join('\n\n') + sampleNote(data),
        structured: {
          sample: data.sample,
          courses: sections.map((s) => ({ course: s.course, target: s.target, still_needed: s.needed, dishes: s.dishes.map(dishJson) })),
        },
      };
    },
  },
  {
    name: 'list_guests',
    title: 'Guest list',
    kind: 'read',
    description: 'Everyone on the guest list (being on it means they are coming) and what each person is bringing. Pass a name to look up one guest.',
    inputSchema: obj({ name: { type: 'string', description: 'Optional: only guests whose name contains this.' } }),
    run: async (args) => {
      const q = str(args.name).toLowerCase();
      const data = await loadData();
      const guests = data.rsvps
        .filter((r) => !q || r.name.toLowerCase().includes(q))
        .map((r) => ({ name: r.name, dishes: data.dishes.filter((d) => d.user_id === r.user_id) }));
      const body = guests.length
        ? guests.map((g) => `- ${g.name}: ${g.dishes.length ? g.dishes.map((d) => `${d.dish_name} (${courseOf(d.category)})`).join('; ') : 'no dish yet'}`).join('\n')
        : q ? `Nobody called "${str(args.name)}" is on the guest list.` : 'Nobody has signed up yet.';
      return {
        text: `${plural(guests.length, 'guest', 'guests')}\n${body}${sampleNote(data)}`,
        structured: { sample: data.sample, guests: guests.map((g) => ({ name: g.name, dishes: g.dishes.map(dishJson) })) },
      };
    },
  },
  {
    name: 'check_dish',
    title: 'Is this dish taken?',
    kind: 'read',
    description: 'Before claiming, check whether a dish, or something very close (e.g. roasted vs steamed sprouts), is already on the menu. Same matcher as the page.',
    inputSchema: obj({ dish_name: P.dishName }, ['dish_name']),
    run: async (args) => {
      const name = field(args, 'dish_name', 'A dish name', LIMITS.dish, true);
      const data = await loadData();
      const matches = similarDishes(name, data.dishes);
      return {
        text:
          (matches.length
            ? `Already on the menu: ${matches.map((d) => `${d.dish_name} (${d.guest_name}, ${courseOf(d.category)})`).join('; ')}. Suggest something different.`
            : `Nothing like "${name}" is on the menu yet, so it's free to claim.`) + sampleNote(data),
        structured: { dish_name: name, taken: matches.length > 0, similar: matches.map(dishJson) },
      };
    },
  },
  {
    name: 'whats_needed',
    title: "What's still needed",
    kind: 'read',
    description: 'Which courses are short of their target and by how much, most needed first, plus dietary coverage. Use it to suggest what a guest should bring.',
    inputSchema: obj({ course: P.courseFilter }),
    run: async (args) => {
      const only = course(args, false);
      const data = await loadData();
      const courses = COURSES.filter((c) => !only || c.id === only)
        .map((c) => ({ ...c, ...courseStatus(data, c.id) }))
        .sort((a, b) => b.needed - a.needed);
      const diet = (['vegetarian', 'vegan', 'gluten_free', 'dairy_free'] as TagId[]).map((t) => ({
        tag: t,
        count: data.dishes.filter((d) => d.tags.includes(t)).length,
      }));
      const lines = courses.map((c) => `- ${c.label}: ${c.needed ? `${c.needed} more needed (${c.dishes.length} of ${c.target})` : `covered (${c.dishes.length} of ${c.target})`}`);
      return {
        text: [...lines, '', `Dietary: ${diet.map((d) => `${d.count} ${TAG_LABEL[d.tag]}`).join(', ')}`].join('\n') + sampleNote(data),
        structured: {
          sample: data.sample,
          courses: courses.map((c) => ({ course: c.id, target: c.target, claimed: c.dishes.length, still_needed: c.needed })),
          dietary: Object.fromEntries(diet.map((d) => [d.tag, d.count])),
        },
      };
    },
  },
];

const WRITE_TOOLS: Tool[] = [
  // ---- Guests --------------------------------------------------------------
  {
    name: 'join_dinner',
    title: 'Join the dinner',
    kind: 'write',
    description: 'Put someone on the guest list (being on it means they are coming). Names are unique: if the name is taken, ask whether that is them, or add something to tell them apart, e.g. "Linh (Hai\'s side)".',
    inputSchema: obj({ name: { type: 'string', maxLength: LIMITS.name, description: 'Their name as it should appear on the guest list.' } }, ['name']),
    run: async (args) => {
      const name = field(args, 'name', 'A name', LIMITS.name, true);
      return Session.run(async (s) => {
        const existing = (await loadSnapshot()).rsvps.find((r) => sameName(r.name, name));
        if (existing) {
          throw new UserError(
            `${existing.name} is already on the guest list. If that's them, there's nothing to do. If it's someone else, add something to tell them apart, e.g. "${name} (Hai's side)".`,
          );
        }
        const row = await s.insert<Rsvp>('rsvps', { id: crypto.randomUUID(), user_id: s.ownerUid, name });
        return { text: `${row.name} is on the guest list. Next, claim a dish (whats_needed shows what's missing).`, structured: { guest: row.name } };
      });
    },
  },
  {
    name: 'claim_dish',
    title: 'Claim a dish',
    kind: 'write',
    description: 'Claim a dish for a guest. Refuses a dish that looks like one already on the menu unless allow_similar is true (set it only after the person confirms).',
    inputSchema: obj(
      {
        guest_name: P.guest,
        dish_name: P.dishName,
        course: P.course,
        tags: P.tags,
        notes: P.notes,
        allow_similar: { type: 'boolean', description: 'Claim even though a similar dish is already on the menu.' },
      },
      ['guest_name', 'dish_name', 'course'],
    ),
    run: async (args) => {
      field(args, 'guest_name', 'guest_name', LIMITS.name, true);
      const dishName = field(args, 'dish_name', 'A dish name', LIMITS.dish, true);
      const cat = course(args, true)!;
      const tagList = tags(args) ?? [];
      const notes = field(args, 'notes', 'Notes', LIMITS.notes) ?? '';
      return Session.run(async (s) => {
        const { data, guest } = await actAs(s, { guest_name: args.guest_name });
        const similar = similarDishes(dishName, data.dishes);
        if (similar.length && args.allow_similar !== true) {
          throw new UserError(
            `Already on the menu: ${similar.map((d) => `${d.dish_name} (${d.guest_name})`).join('; ')}. Pick something else, or claim anyway with allow_similar if they're sure.`,
          );
        }
        const row = await s.insert<Dish>('dishes', {
          id: crypto.randomUUID(), user_id: s.ownerUid, guest_name: guest!.name, dish_name: dishName, category: cat, tags: tagList, notes,
        });
        return { text: `Claimed ${row.dish_name} (${courseOf(row.category)}) for ${guest!.name}.`, structured: { dish: dishJson(row) } };
      });
    },
  },
  {
    name: 'edit_dish',
    title: 'Edit a dish',
    kind: 'write',
    description: "Change a dish's name, course, tags or notes. A guest can edit their own dishes; with host_pin, any dish (add guest_name to pick from one guest's dishes).",
    inputSchema: obj({ guest_name: P.guest, host_pin: P.pin, dish: P.dish, dish_name: P.dishName, course: P.course, tags: P.tags, notes: P.notes }, ['dish']),
    run: async (args) => {
      const ref = field(args, 'dish', 'Which dish', 100, true);
      const patch: Record<string, unknown> = {};
      const dishName = field(args, 'dish_name', 'A dish name', LIMITS.dish);
      if (dishName) patch.dish_name = dishName;
      const cat = course(args, false);
      if (cat) patch.category = cat;
      const tagList = tags(args);
      if (tagList) patch.tags = tagList;
      const notes = field(args, 'notes', 'Notes', LIMITS.notes);
      if (notes !== undefined) patch.notes = notes;
      if (!Object.keys(patch).length) throw new UserError('Say what to change: dish_name, course, tags or notes.');
      return Session.run(async (s) => {
        const { data, guest } = await actAs(s, args);
        const dish = findDish(dishPool(data, guest), ref, guest?.name ?? 'The menu');
        const rows = await s.update<Dish>('dishes', `id=eq.${dish.id}`, patch);
        if (!rows.length) throw new UserError('That dish belongs to someone else.');
        const updated = { ...rows[0], guest_name: dish.guest_name };
        return { text: `Updated: ${describeDish(updated)}, ${courseOf(updated.category)}.`, structured: { dish: dishJson(updated) } };
      });
    },
  },
  {
    name: 'remove_dish',
    title: 'Remove a dish',
    kind: 'destructive',
    description: "Take a dish off the menu (the host can restore it). A guest can remove their own; with host_pin, anyone's. Confirm with the person first.",
    inputSchema: obj({ guest_name: P.guest, host_pin: P.pin, dish: P.dish }, ['dish']),
    run: async (args) => {
      const ref = field(args, 'dish', 'Which dish', 100, true);
      return Session.run(async (s) => {
        const { data, guest } = await actAs(s, args);
        const dish = findDish(dishPool(data, guest), ref, guest?.name ?? 'The menu');
        const rows = await s.update<Dish>('dishes', `id=eq.${dish.id}`, { deleted_at: now() });
        if (!rows.length) throw new UserError('That dish belongs to someone else.');
        return { text: `Removed ${dish.dish_name} (${dish.guest_name}) from the menu. The host can restore it.`, structured: { removed: dishJson(dish) } };
      });
    },
  },
  {
    name: 'rename_guest',
    title: 'Change a name',
    kind: 'write',
    description: "Change a guest's name on the list (names stay unique). A guest can rename themselves; with host_pin, anyone (guest_name is who to rename).",
    inputSchema: obj({ guest_name: P.guest, host_pin: P.pin, new_name: { type: 'string', maxLength: LIMITS.name } }, ['guest_name', 'new_name']),
    run: async (args) => {
      field(args, 'guest_name', 'guest_name', LIMITS.name, true);
      const newName = field(args, 'new_name', 'The new name', LIMITS.name, true);
      return Session.run(async (s) => {
        const { guest } = await actAs(s, args);
        const rows = await s.update<Rsvp>('rsvps', `id=eq.${guest!.id}`, { name: newName });
        if (!rows.length) throw new UserError('That is not allowed.');
        await s.update('dishes', `user_id=eq.${guest!.user_id}&deleted_at=is.null`, { guest_name: rows[0].name });
        return { text: `${guest!.name} is now ${rows[0].name} on the guest list.`, structured: { from: guest!.name, to: rows[0].name } };
      });
    },
  },
  {
    name: 'leave_dinner',
    title: 'Leave the dinner',
    kind: 'destructive',
    description: 'Take a guest and all their dishes off the board (the host can restore them). Confirm with the person first, saying how many dishes will go.',
    inputSchema: obj({ guest_name: P.guest }, ['guest_name']),
    run: async (args) => {
      field(args, 'guest_name', 'guest_name', LIMITS.name, true);
      return Session.run(async (s) => {
        const { guest } = await actAs(s, { guest_name: args.guest_name });
        const at = now();
        const dishes = await s.update<Dish>('dishes', `user_id=eq.${guest!.user_id}&deleted_at=is.null`, { deleted_at: at });
        const rows = await s.update<Rsvp>('rsvps', `user_id=eq.${guest!.user_id}&deleted_at=is.null`, { deleted_at: at });
        if (!rows.length) throw new UserError('That is not allowed.');
        return {
          text: `${guest!.name} has left the dinner${dishes.length ? `, with ${plural(dishes.length, 'dish', 'dishes')}` : ''}. The host can restore them.`,
          structured: { guest: guest!.name, dishes_removed: dishes.length },
        };
      });
    },
  },

  // ---- Host ----------------------------------------------------------------
  {
    name: 'host_update_event',
    title: 'Host: edit the event',
    kind: 'write',
    description: "Host only. Change the event's title, time, venue, host note or course targets (how many dishes each course should have).",
    inputSchema: obj(
      {
        host_pin: P.pin,
        title: { type: 'string', maxLength: LIMITS.title },
        event_time: { type: 'string', maxLength: LIMITS.time, description: 'e.g. "5pm"' },
        venue: { type: 'string', maxLength: LIMITS.venue },
        host_note: { type: 'string', maxLength: LIMITS.hostNote },
        targets: {
          type: 'object',
          description: 'Dishes wanted per course, e.g. {"desserts": 4}. Courses left out keep their target.',
          properties: Object.fromEntries(COURSE_IDS.map((c) => [c, { type: 'integer', minimum: 0, maximum: 20 }])),
          additionalProperties: false,
        },
      },
      ['host_pin'],
    ),
    run: async (args) => {
      field(args, 'host_pin', 'The host PIN', 64, true);
      const patch: Record<string, unknown> = {};
      const fields: [string, string, number][] = [
        ['title', 'The title', LIMITS.title],
        ['event_time', 'The time', LIMITS.time],
        ['venue', 'The venue', LIMITS.venue],
        ['host_note', 'The host note', LIMITS.hostNote],
      ];
      for (const [key, label, max] of fields) {
        const v = field(args, key, label, max);
        if (v === undefined) continue;
        if (key === 'title' && !v) throw new UserError('The title cannot be empty.');
        patch[key] = v;
      }
      const t = args.targets;
      if (t !== undefined) {
        const ok = typeof t === 'object' && t !== null && !Array.isArray(t) &&
          Object.entries(t).every(([k, v]) => COURSE_IDS.includes(k as CategoryId) && Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 20);
        if (!ok) throw new UserError(`targets takes ${COURSE_IDS.join(', ')}, each a whole number from 0 to 20.`);
      }
      if (!Object.keys(patch).length && t === undefined) throw new UserError('Say what to change: title, event_time, venue, host_note or targets.');
      return Session.run(async (s) => {
        const { data } = await actAs(s, { host_pin: args.host_pin });
        if (t !== undefined) patch.category_targets = { ...data.event.category_targets, ...(t as object) };
        const rows = await s.update<EventDetails>('event_details', 'id=eq.1', patch);
        if (!rows.length) throw new UserError('That is not allowed.');
        const e = rows[0];
        return {
          text: `Event updated: ${e.title}, ${e.event_time}, ${e.venue}. Targets: ${COURSES.map((c) => `${c.label} ${e.category_targets[c.id]}`).join(', ')}.`,
          structured: { event: e },
        };
      });
    },
  },
  {
    name: 'host_remove_guest',
    title: 'Host: remove a guest',
    kind: 'destructive',
    description: 'Host only. Take a guest and their dishes off the board (restorable with host_restore). Confirm with the person first.',
    inputSchema: obj({ host_pin: P.pin, guest_name: { type: 'string', description: 'The guest to remove.' } }, ['host_pin', 'guest_name']),
    run: async (args) => {
      field(args, 'host_pin', 'The host PIN', 64, true);
      field(args, 'guest_name', 'guest_name', LIMITS.name, true);
      return Session.run(async (s) => {
        const { guest } = await actAs(s, args);
        const at = now();
        const dishes = await s.update<Dish>('dishes', `user_id=eq.${guest!.user_id}&deleted_at=is.null`, { deleted_at: at });
        const rows = await s.update<Rsvp>('rsvps', `id=eq.${guest!.id}`, { deleted_at: at });
        if (!rows.length) throw new UserError('That is not allowed.');
        return {
          text: `Removed ${guest!.name}${dishes.length ? ` and ${plural(dishes.length, 'dish', 'dishes')}` : ''}. Undo with host_restore.`,
          structured: { guest: guest!.name, dishes_removed: dishes.length },
        };
      });
    },
  },
  {
    name: 'host_merge_guests',
    title: 'Host: merge two guests',
    kind: 'destructive',
    description: 'Host only. When one person is on the list twice: moves the dishes of from_name to into_name and removes the from_name entry (restorable).',
    inputSchema: obj({ host_pin: P.pin, from_name: { type: 'string' }, into_name: { type: 'string' } }, ['host_pin', 'from_name', 'into_name']),
    run: async (args) => {
      field(args, 'host_pin', 'The host PIN', 64, true);
      const from = field(args, 'from_name', 'from_name', LIMITS.name, true);
      const into = field(args, 'into_name', 'into_name', LIMITS.name, true);
      return Session.run(async (s) => {
        const { data } = await actAs(s, { host_pin: args.host_pin });
        const a = findGuest(data, from);
        const b = findGuest(data, into);
        if (a.user_id === b.user_id) throw new UserError('Those are the same guest.');
        await s.rpc('merge_guests', { from_guest: a.user_id, into_guest: b.user_id });
        const moved = data.dishes.filter((d) => d.user_id === a.user_id).length;
        return {
          text: `Merged ${a.name} into ${b.name}${moved ? `; ${plural(moved, 'dish', 'dishes')} moved` : ''}.`,
          structured: { from: a.name, into: b.name, dishes_moved: moved },
        };
      });
    },
  },
  {
    name: 'host_list_removed',
    title: 'Host: recently removed',
    kind: 'read',
    description: 'Host only. Guests and dishes removed recently (default the last 14 days), with ids, for host_restore.',
    inputSchema: obj({ host_pin: P.pin, days: { type: 'integer', minimum: 1, maximum: 60 } }, ['host_pin']),
    run: async (args) => {
      field(args, 'host_pin', 'The host PIN', 64, true);
      const days = Number.isInteger(args.days) ? Math.min(60, Math.max(1, args.days as number)) : 14;
      return Session.run(async (s) => {
        await actAs(s, { host_pin: args.host_pin });
        const since = new Date(Date.now() - days * 86_400_000).toISOString();
        const q = `deleted_at=gte.${encodeURIComponent(since)}&order=deleted_at.desc`;
        const [dishes, rsvps] = await Promise.all([s.rest<Dish[]>(`dishes?select=*&${q}`), s.rest<Rsvp[]>(`rsvps?select=*&${q}`)]);
        const when = (t: string | null) => (t ? `${new Date(t).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })} UTC` : '');
        const wentWith = (r: Rsvp) => dishes.filter((d) => d.user_id === r.user_id && d.deleted_at === r.deleted_at);
        const withGuest = new Set(rsvps.flatMap((r) => wentWith(r).map((d) => d.id)));
        const guestLines = rsvps.map((r) => {
          const w = wentWith(r);
          return `- ${r.name} (removed ${when(r.deleted_at)}${w.length ? `, with ${w.map((d) => d.dish_name).join(', ')}` : ''}) id ${r.id}`;
        });
        const dishLines = dishes.filter((d) => !withGuest.has(d.id)).map((d) => `- ${d.dish_name} (${d.guest_name}, removed ${when(d.deleted_at)}) id ${d.id}`);
        return {
          text: [
            `Removed in the last ${days} days`,
            `Guests:${guestLines.length ? `\n${guestLines.join('\n')}` : ' none'}`,
            `Dishes:${dishLines.length ? `\n${dishLines.join('\n')}` : ' none'}`,
          ].join('\n\n'),
          structured: {
            guests: rsvps.map((r) => ({ id: r.id, name: r.name, removed_at: r.deleted_at, dishes: wentWith(r).map((d) => d.dish_name) })),
            dishes: dishes.map((d) => ({ id: d.id, dish: d.dish_name, guest: d.guest_name, removed_at: d.deleted_at })),
          },
        };
      });
    },
  },
  {
    name: 'host_restore',
    title: 'Host: restore',
    kind: 'write',
    description: 'Host only. Bring back a removed guest (with the dishes that went with them) or a removed dish. Pass guest or dish: a name or an id from host_list_removed.',
    inputSchema: obj({ host_pin: P.pin, guest: { type: 'string' }, dish: { type: 'string' } }, ['host_pin']),
    run: async (args) => {
      field(args, 'host_pin', 'The host PIN', 64, true);
      const guestRef = str(args.guest);
      const dishRef = str(args.dish);
      if (!!guestRef === !!dishRef) throw new UserError('Pass either guest or dish to restore.');
      return Session.run(async (s) => {
        await actAs(s, { host_pin: args.host_pin });
        if (dishRef) {
          const removed = await s.rest<Dish[]>('dishes?select=*&deleted_at=not.is.null&order=deleted_at.desc&limit=500');
          const dish = findDish(removed, dishRef, 'Recently removed');
          const rows = await s.update<Dish>('dishes', `id=eq.${dish.id}`, { deleted_at: null });
          if (!rows.length) throw new UserError('That is not allowed.');
          return { text: `Restored ${dish.dish_name} (${dish.guest_name}).`, structured: { restored: dishJson(rows[0]) } };
        }
        const removed = await s.rest<Rsvp[]>('rsvps?select=*&deleted_at=not.is.null&order=deleted_at.desc&limit=500');
        const g = removed.find((r) => r.id === guestRef) ?? removed.find((r) => sameName(r.name, guestRef));
        if (!g) throw new UserError(`No removed guest called "${guestRef}". See host_list_removed.`);
        let rows: Rsvp[];
        try {
          rows = await s.update<Rsvp>('rsvps', `id=eq.${g.id}`, { deleted_at: null });
        } catch (e) {
          if (e instanceof UserError && /already on the/.test(e.message)) {
            throw new UserError(`Someone called ${g.name} is on the list again since, so this entry can't come back as it is. Rename one of them first, or merge.`);
          }
          throw e;
        }
        if (!rows.length) throw new UserError('That is not allowed.');
        const dishes = g.deleted_at
          ? await s.update<Dish>('dishes', `user_id=eq.${g.user_id}&deleted_at=eq.${encodeURIComponent(g.deleted_at)}`, { deleted_at: null })
          : [];
        return {
          text: `${g.name} is back on the guest list${dishes.length ? ` with ${dishes.map((d) => d.dish_name).join(', ')}` : ''}.`,
          structured: { guest: g.name, dishes_restored: dishes.map((d) => d.dish_name) },
        };
      });
    },
  },
];

const tools = () => (readOnly() ? READ_TOOLS : [...READ_TOOLS, ...WRITE_TOOLS]);

const annotations = (t: Tool) => ({
  title: t.title,
  readOnlyHint: t.kind === 'read',
  destructiveHint: t.kind === 'destructive',
  idempotentHint: t.kind === 'read',
  openWorldHint: false,
});

// ---------------------------------------------------------------------------
// JSON-RPC / MCP plumbing
// ---------------------------------------------------------------------------

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, authorization, mcp-protocol-version, mcp-session-id',
};
const reply = (body: unknown, status = 200) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
const ok = (id: Rpc['id'], result: unknown) => ({ jsonrpc: '2.0', id, result });
const fail = (id: Rpc['id'], code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
const toolError = (id: Rpc['id'], message: string) => ok(id, { isError: true, content: [{ type: 'text', text: message }] });

async function handle(msg: Rpc): Promise<object | null> {
  if (!msg || typeof msg !== 'object' || typeof msg.method !== 'string') return fail(msg?.id, -32600, 'Invalid request');
  const isNotification = msg.id === undefined || msg.id === null;
  const p = msg.params ?? {};

  switch (msg.method) {
    case 'initialize': {
      const asked = typeof p.protocolVersion === 'string' ? p.protocolVersion : '';
      return ok(msg.id, {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: readOnly() ? `${READ_INSTRUCTIONS}\n\nThis server is read-only: people make changes on the page.` : READ_INSTRUCTIONS + WRITE_INSTRUCTIONS,
      });
    }
    case 'ping':
      return ok(msg.id, {});
    case 'tools/list':
      return ok(msg.id, {
        tools: tools().map((t) => ({ name: t.name, title: t.title, description: t.description, inputSchema: t.inputSchema, annotations: annotations(t) })),
      });
    case 'tools/call': {
      const tool = tools().find((t) => t.name === p.name);
      if (!tool) return fail(msg.id, -32602, `Unknown tool: ${String(p.name)}`);
      const args = (p.arguments && typeof p.arguments === 'object' && !Array.isArray(p.arguments) ? p.arguments : {}) as Args;
      try {
        const result = await tool.run(args);
        return ok(msg.id, {
          content: [{ type: 'text', text: result.text }],
          ...(result.structured ? { structuredContent: result.structured } : {}),
        });
      } catch (e) {
        if (e instanceof UserError) return toolError(msg.id, e.message);
        console.error('mcp tool error', tool.name, e);
        return toolError(msg.id, "Couldn't reach the dinner's database right now. Try again in a minute.");
      }
    }
    default:
      if (isNotification) return null; // notifications/initialized and friends need no answer
      return fail(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reply(fail(null, -32700, 'Parse error'), 400);
  }
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handle(m as Rpc)))).filter(Boolean);
    return out.length ? reply(out) : reply(null, 202);
  }
  const out = await handle(body as Rpc);
  return out ? reply(out) : reply(null, 202);
}

/** No server-initiated stream: this server is stateless. */
export function GET(): Response {
  return new Response('This MCP server only accepts POST.', { status: 405, headers: { ...CORS, allow: 'POST, OPTIONS' } });
}

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: CORS });
}

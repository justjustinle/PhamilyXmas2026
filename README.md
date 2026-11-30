# 🎄 Phamily Christmas Dinner 2026

A cosy, real-time potluck sign-up page for the family WhatsApp group. Guests open
the link, type their name (that's them signed up) and claim a dish. No accounts, no passwords.
Every open phone updates instantly.

**Stack:** React + Vite + TypeScript, Tailwind CSS 4, Lucide icons, Supabase
(Postgres, anonymous Auth, Realtime), an optional Claude-powered recipe
assistant, deployed on Vercel.

## Try it in 30 seconds (Demo Mode)

```bash
npm install
```
```bash
npm run dev
```

Open http://localhost:5173. With no Supabase settings the app runs in **Demo
Mode**: sample dishes, guests and suggestions (labelled "Sample"), saved in your browser
only. Open a second tab to watch changes sync live. In Demo Mode any 4–8 digit
PIN unlocks host mode, and the recipe helper uses its three built-in sample
recipes.

---

## Set it up for real

### 1. Create the Supabase project

1. Go to https://supabase.com, sign in and click **New project**. Any region
   near your family is fine; the free plan is plenty for 15 people.
2. When it's ready, open **SQL Editor → New query**, paste the whole of
   [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   It creates the tables (`event_details`, `dishes`, `rsvps` (the guest
   list), `dish_suggestions`, `hosts`, `recovery_codes`, plus
   `host_pin_attempts` for rate limiting), indexes,
   Row Level Security policies, the RPC functions (`verify_host_pin`,
   `create_recovery_code`, `redeem_recovery_code`), adds the tables to Realtime,
   and seeds the event with the defaults. It is safe to run again.
   (Projects created before 30 Nov 2026 need
   `supabase/migration-2026-11-30-suggestions.sql` then
   `supabase/migration-2026-11-30-shared-guests.sql`.)
3. **Turn on anonymous sign-ins:** **Authentication → Sign In / Providers →
   Allow anonymous sign-ins** → enable → **Save**.
   (Optional but recommended: **Authentication → Attack Protection → enable
   CAPTCHA** if the link ever leaks beyond the family.)

### 2. Set the host PIN

The PIN is checked inside the database and never shipped to the browser. It
lives in **Supabase Vault**. In the SQL Editor run (use your own PIN; 6+ digits
is safer):

```sql
select vault.create_secret('482613', 'host_pin');
```

To change it later:

```sql
select vault.update_secret((select id from vault.secrets where name = 'host_pin'), 'new-pin');
```

Wrong guesses are rate-limited (5 per device and 30 overall per 15 minutes).
Anyone who enters the right PIN gets host rights on that device only. To
remove a host, run `delete from hosts;` (or tap **Leave** in host mode).

### 3. Connect the app

In Supabase open **Project Settings → API** (or **Connect**) and copy the
**Project URL** and the **anon / publishable key** (it is designed to be
public; RLS protects the data).

For local development, create `.env.local` next to `package.json`:

```bash
cp .env.example .env.local
```

then fill in:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

Restart `npm run dev`. The yellow Demo banner disappears and you're live.

### 4. (Optional) Turn on the AI recipe assistant

The **Recipe & scaling helper** asks Claude (`claude-sonnet-5-5` by default)
for a recipe scaled to the headcount, with gentler scaling for salt, spice and
leavening, real tin sizes and timings for big batches, and a Potluck Transport
& Reheating Tip. It uses structured JSON output, so the card always renders.

1. Create a key at https://console.anthropic.com → **API Keys**.
2. Add it as `ANTHROPIC_API_KEY` in `.env.local` (local) and in Vercel (below).
   It has **no** `VITE_` prefix, so it is only read by the serverless function
   in [`api/recipe.ts`](api/recipe.ts) and never reaches the browser.
3. Optional: `RECIPE_MODEL=claude-haiku-5-5` for faster, cheaper recipes.

Without a key the helper still works in **mock mode** with three festive
sample recipes (mulled wine, a vegan Wellington and a gingerbread traybake),
scaled in the browser with the same rules.

The endpoint only answers guests with a valid app session (when Supabase is
configured), allows about 8 recipes per guest every 10 minutes, and is capped at
8,000 output tokens per recipe, so a shared link can't run up a large bill.
Server-side refusal fallback is switched on for Sonnet (`fallbacks: "default"`),
so if a request is declined, a fallback model answers instead.

### 5. Deploy to Vercel

1. Push this repo to GitHub (already done if you're reading this there).
2. At https://vercel.com click **Add New → Project** and import the repo.
   Vercel detects Vite automatically: build command `npm run build`, output
   `dist`. The `api/` folder becomes the `/api/recipe` function.
3. Under **Environment Variables** add, for Production (and Preview if you
   like):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `ANTHROPIC_API_KEY` (optional)
   - `RECIPE_MODEL` (optional)
   - `VITE_SITE_URL` (optional, e.g. `https://phamily-xmas.vercel.app`; Vercel's
     production URL is used automatically if you leave it out)
4. Click **Deploy**. When you change env vars later, redeploy so the build
   picks them up.
5. In Supabase **Authentication → URL Configuration**, set **Site URL** to your
   Vercel URL.

Share the link in WhatsApp. The preview card uses `public/og-image.jpg`. To
regenerate it, run `node scripts/generate-images.cjs` (needs Playwright).

---

## How it works

| Thing | How |
| --- | --- |
| Guest list | Signing up means you're coming: no RSVP statuses or +1s. "Who's signed up" lists everyone with how many dishes they've claimed. Guests can rename themselves or choose "I can't make it after all". |
| Need an idea? | "Generate me an idea": pick Mains, Sides & Salads, Desserts or Drinks and Claude (`/api/idea`) reads the current menu and suggests three western Christmas dishes nobody has claimed or requested; each is also checked with the similar-dish matcher. "More ideas" avoids repeats. Without an AI key, a curated list is used. "Make a request" (below the list) lets guests ask for a dish; "I'll bring this" claims it and removes the request (via `dishes.suggestion_id`). |
| Similar-dish check | Claiming "steamed brussels sprouts" when "roasted brussel sprouts" is already on the menu asks "Are you sure?" first. Pure keyword matching in `src/lib/similar.ts` (cooking words stripped, plurals/accents/typos/synonyms normalised, generic words like "salad" ignored): no AI, instant, free. |
| Design | Editorial invitation: alabaster paper, charcoal ink, burgundy and antique brass, Cormorant Garamond + Plus Jakarta Sans, hairline rules and hand-drawn pine/candle line art (`src/components/Ornaments.tsx`). Colours are CSS variables in `src/index.css`; light by default; a header toggle switches to a candlelit dark palette (the welcome screen always stays light). |
| Same name, same guest | Typing a name that's already on the guest list (any device, case-insensitive) makes this device that guest: `join_as_guest` links the device's anonymous id to the existing guest via `guest_aliases`, and every ownership rule uses `my_owner_uid()`. Old duplicates collapse into the earliest entry. "Not you?" signs the phone out and starts a fresh guest. Anyone who knows a name can act as that guest, which is fine for a family page. |
| Welcome | A wrapped gift (burgundy, antique-gold ribbon) that unties and opens into the invitation card; "Skip" and reduced motion go straight to the card. |
| Guest identity | On first visit the app calls `supabase.auth.signInAnonymously()`. Each browser gets a persistent user id; their name is remembered in localStorage. |
| Permissions | RLS: anyone can read; signed-in (including anonymous) users can insert rows only with their own `user_id`; update and delete only where `user_id = auth.uid()` or the caller is in `hosts`. The UI hides buttons too, but the database is what enforces it. |
| Device recovery | After a guest's first sign-up they're offered a private "edit link" (`/#recover=<code>`), sent to themselves via WhatsApp. Only a SHA-256 hash of the code is stored. Opening it on another phone calls `redeem_recovery_code`, which moves that guest's dishes, guest-list entry and host flag to the new device. |
| Real-time | Supabase Realtime `postgres_changes` on `dishes`, `rsvps` and `event_details`. The page also resyncs on reconnect and when a phone comes back to the tab. |
| Optimistic UI | Changes appear instantly and are rolled back with a friendly message if the write fails. |
| Host mode | Footer → **Host** → PIN → `verify_host_pin` RPC compares against Vault and inserts the caller into `hosts`. Hosts can edit event details, adjust targets, edit or remove anything, and copy or send a WhatsApp summary. |

### Acceptance checks

- **Two browsers side by side:** add a dish in one and it appears in the other
  in well under a second.
- **RLS, not just UI:** in browser A, open DevTools and try
  `await fetch(...)` or the Supabase client to update a dish owned by browser
  B. Zero rows change. (The SQL tests we ran cover insert-as-someone-else,
  update and delete of others' rows, and non-host event edits.)
- **Recovery:** claim a dish in browser A → "Save your edit link" → copy it →
  open it in browser B. B can now edit the dish; A can't.
- **PIN not in the bundle:** `npm run build && grep -r "your-pin" dist`
  finds nothing. The PIN only exists in Supabase Vault.
- **360 px, dark mode, reduced motion:** nothing overflows at 360 px; colours
  follow the system theme; snow, twinkling, confetti and transitions all
  switch off under `prefers-reduced-motion`.

## Project layout

```
api/recipe.ts                 Claude recipe function (Vercel serverless)
supabase/schema.sql           Tables, RLS, RPCs, realtime, seed
src/lib/supabaseBackend.ts    Live data layer
src/lib/demoBackend.ts        Demo Mode (localStorage, cross-tab sync)
src/lib/sampleRecipes.ts      Mock-mode recipes + scaling rules
src/state/potluck.tsx         State, optimistic updates, realtime merge
src/components/               UI (header, balance bars, menu board, forms, host, recipe helper)
public/og-image.jpg           WhatsApp / social preview card
```

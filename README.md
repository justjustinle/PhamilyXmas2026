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
Mode**: sample dishes and guests (labelled "Sample"), saved in your browser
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

## Design decisions

The page is made for one family dinner, opened from WhatsApp on phones. Every
choice below favours "obvious on a phone, in one tap" over features.

### Look and feel

- **Editorial invitation, not an app.** Alabaster paper, charcoal ink, burgundy
  and antique brass; Cormorant Garamond for headings and dish names, Plus
  Jakarta Sans for small UI text. Colours are CSS variables in `src/index.css`,
  light by default, with a candlelit dark palette behind the header toggle.
- **One hand-drawn style.** All art (tree, turkey, pudding, Santa, course
  icons, elves) is inline SVG in `src/components/Illustrations.tsx`, with thin
  ink strokes and burgundy, brass and pine accents taken from the theme, so it
  follows dark mode.
- **Few lines.** Sections are separated by space and small illustrated
  vignettes rather than boxes and rules. Lists such as the Guest list have no
  dividers or dot leaders.
- **Centred section titles.** Menu, Guest list and the rest all use the shared
  `Section` component, which centres the title.
- **The dish is the star.** On the Menu the dish name is large serif text; the
  guest's name sits under it, small and light grey, with no "brought by".
- **Christmas, not a barbecue.** The second course is **Sides** (no salads),
  shown with a roasting dish of roast potatoes. The AI prompts steer sides
  toward roast potatoes, vegetables, stuffing and trimmings.
- **Motion with restraint.** The welcome gift unties, confetti marks a claim and
  elves deliver presents while the AI works. Everything stops under
  `prefers-reduced-motion`.

### Phone layout

- **Sticky bottom bar.** Once the header scrolls away, phones get **Claim a
  dish** plus an **Ideas** button, both one tap from anywhere.
- **Full-width buttons, stacked.** Actions are big buttons rather than inline
  links that wrap awkwardly on narrow screens.
- **Sheets, not pages.** Forms, recipes and guest details slide up from the
  bottom. Sheets opened from inside a section are portalled to `document.body`
  so the sticky bar never covers them.

### Claiming a dish

- **Short form.** Just the dish name (placeholder "E.g. Roasted potatoes") and
  the course. Notes were removed to keep it quick.
- **See the recipe before you commit.** **Generate a recipe** on the claim form
  reads the dish name and opens a recipe straight away. **Claim this dish** is
  pinned to the bottom of the recipe and claims it in one tap, keeping the
  course chosen on the form. **Claim it** still claims directly from the form.
- **Recipes are sized for the real party.** The headcount is everyone on the
  Guest list plus anyone they're bringing, clamped to 4–40.
- **Similar-dish check.** Claiming something close to a dish already on the
  Menu asks "Are you sure?" once (keyword matching in `src/lib/similar.ts`).
- **No "Bring something similar".** It confused people, so it was removed.

### Ideas

- **One idea flow.** "Need an idea?" in the header and the **Ideas** button in
  the bottom bar both open **Generate me an idea** directly. Pick a course and
  the AI suggests dishes nobody has claimed.
- **Each idea leads to its recipe.** Ideas show **See the recipe** rather than
  "I'll bring this", so guests read the recipe and claim from there.
- **No requests board.** The "Need an idea?" section and "Request a dish" were
  removed. Old requests stay in the database and are still avoided by the idea
  generator, but aren't shown.
- **Waiting is fun.** AI waits show the elves animation with a short line such
  as "The elves are reading the menu…".

### Guests

- **Guest list.** Renamed from "Who's signed up". A centred grid of names, each
  with "1 dish", "2 dishes" or "no dish yet".
- **Tap a name to see their dishes.** Your own dishes have an **Edit** link,
  and **Edit my details** opens your guest details (hosts can edit anyone).
- **Leave.** A **Leave** link in the footer, after a confirmation that says how
  many dishes will go, removes your dishes and guest-list entry, then clears
  your name on this phone and returns to the welcome screen.
- **No edit links in the UI.** The "My edit link" button and the pop-up after a
  first dish were removed as confusing. Links already sent still work.

## How it works

| Thing | How |
| --- | --- |
| Guest list | Signing up means you're coming: no RSVP statuses or +1s. Tapping a guest shows their dishes. Guests can rename themselves, say they can't make it, or **Leave** (removes their dishes too). |
| Ideas | "Generate me an idea": pick Mains, Sides, Desserts or Drinks and Claude (`/api/idea`) reads the current menu and suggests western Christmas dishes nobody has claimed; each is also checked with the similar-dish matcher. "More ideas" avoids repeats. Without an AI key, a curated list is used. **See the recipe** opens the recipe helper for that dish. |
| Recipe helper | `/api/recipe` returns a recipe scaled to the headcount as structured JSON (ingredients, kit, method, scaling notes, transport and reheating tips). Opened from an idea or the claim form it generates straight away; from "Cooking for a crowd?" it shows the form first. The recipe can be claimed in one tap. |
| Similar-dish check | Claiming "steamed brussels sprouts" when "roasted brussel sprouts" is already on the menu asks "Are you sure?" first. Pure keyword matching in `src/lib/similar.ts` (cooking words stripped, plurals/accents/typos/synonyms normalised, generic words ignored): no AI, instant, free. |
| Same name, same guest | Typing a name that's already on the guest list (any device, case-insensitive) makes this device that guest: `join_as_guest` links the device's anonymous id to the existing guest via `guest_aliases`, and every ownership rule uses `my_owner_uid()`. Old duplicates collapse into the earliest entry. "Not you?" signs the phone out and starts a fresh guest. Anyone who knows a name can act as that guest, which is fine for a family page. |
| Welcome | A wrapped gift (burgundy, antique-gold ribbon) that unties and opens into the invitation card; "Skip" and reduced motion go straight to the card. |
| Guest identity | On first visit the app calls `supabase.auth.signInAnonymously()`. Each browser gets a persistent user id; their name is remembered in localStorage. |
| Permissions | RLS: anyone can read; signed-in (including anonymous) users can insert rows only with their own `user_id`; update and delete only where `user_id = auth.uid()` or the caller is in `hosts`. The UI hides buttons too, but the database is what enforces it. |
| Device recovery | Older private edit links (`/#recover=<code>`) still work: opening one calls `redeem_recovery_code`, which moves that guest's dishes, guest-list entry and host flag to the new device. Only a SHA-256 hash of the code is stored. The app no longer offers new links. |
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
- **Leave:** claim a dish, tap **Leave** in the footer and confirm. The dish
  and your guest-list entry disappear in every open browser, and this one
  returns to the welcome screen.
- **PIN not in the bundle:** `npm run build && grep -r "your-pin" dist`
  finds nothing. The PIN only exists in Supabase Vault.
- **360 px, dark mode, reduced motion:** nothing overflows at 360 px; colours
  follow the system theme; snow, twinkling, confetti and transitions all
  switch off under `prefers-reduced-motion`.

## Project layout

```
api/recipe.ts                 Claude recipe function (Vercel serverless)
api/idea.ts                   Claude dish-idea function (Vercel serverless)
supabase/schema.sql           Tables, RLS, RPCs, realtime, seed
src/lib/supabaseBackend.ts    Live data layer
src/lib/demoBackend.ts        Demo Mode (localStorage, cross-tab sync)
src/lib/sampleRecipes.ts      Mock-mode recipes + scaling rules
src/state/potluck.tsx         State, optimistic updates, realtime merge
src/components/               UI (header, menu, guest list, forms, ideas, host, recipe helper)
src/components/Illustrations.tsx  Hand-drawn SVG art, course icons and the elves animation
public/og-image.jpg           WhatsApp / social preview card
```

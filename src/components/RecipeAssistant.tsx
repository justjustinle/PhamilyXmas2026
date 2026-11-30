import {
  ArrowLeft,
  Check,
  ChefHat,
  ClipboardList,
  Clock,
  CookingPot,
  Flame,
  Minus,
  Plus,
  Printer,
  Sparkles,
  Truck,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { CATEGORY_BY_ID, TAG_BY_ID } from '../lib/constants';
import { celebrate } from '../lib/motion';
import { RecipeError, fetchRecipe } from '../lib/recipeClient';
import {
  DIET_LABEL,
  RECIPE_LIMITS,
  type DietFilter,
  type PortionStyle,
  type Recipe,
  type RecipeResponse,
} from '../lib/recipeTypes';
import { copyText } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { useToast } from '../state/toasts';
import { Button, Card, Field, Sheet, inputClass } from './ui';

export interface ClaimFromRecipe {
  dishName: string;
  category: Recipe['category'];
  tags: Recipe['tags'];
  notes: string;
}

const DIETS: DietFilter[] = ['vegan', 'gluten_free', 'nut_free', 'dairy_free'];
const LOADING_LINES = [
  'Stirring the pot…',
  'Doing the maths for a crowd…',
  'Going easy on the salt…',
  'Finding a big enough tin…',
  'Wrapping it up for the car…',
];

/** Small card on the page that opens the assistant. */
export function RecipeHelperCard({ onOpen }: { onOpen: () => void }) {
  return (
    <Card className="!p-0 overflow-hidden">
      <button
        type="button"
        onClick={onOpen}
        className="group flex w-full items-center gap-4 p-4 text-left sm:p-5"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-cranberry-700 to-candle-500 text-white shadow-md">
          <ChefHat className="size-6" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-display block text-lg leading-tight font-semibold text-pine-900 dark:text-snow">
            Not sure how much to make?
          </span>
          <span className="mt-0.5 block text-sm text-pine-900/70 dark:text-snow/70">
            The recipe helper scales any dish for the crowd, with transport and reheating tips.
          </span>
        </span>
        <Sparkles className="size-5 shrink-0 text-candle-500 transition group-hover:rotate-12 motion-reduce:transition-none" aria-hidden />
      </button>
    </Card>
  );
}

export function RecipeAssistant({
  open,
  initialDish,
  onClose,
  onClaim,
}: {
  open: boolean;
  initialDish: string;
  onClose: () => void;
  onClaim: (c: ClaimFromRecipe) => void;
}) {
  const { accessToken, mode } = usePotluck();
  const toast = useToast();
  const [dish, setDish] = useState('');
  const [people, setPeople] = useState(12);
  const [portion, setPortion] = useState<PortionStyle>('tasting');
  const [diet, setDiet] = useState<DietFilter[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [line, setLine] = useState(0);
  const [result, setResult] = useState<RecipeResponse | null>(null);
  const [have, setHave] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!open) return;
    if (initialDish) {
      setDish(initialDish);
      setResult(null);
    }
    setError('');
  }, [open, initialDish]);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setLine((l) => (l + 1) % LOADING_LINES.length), 1800);
    return () => clearInterval(t);
  }, [loading]);

  async function generate(e?: FormEvent) {
    e?.preventDefault();
    const d = dish.trim();
    if (!d) return setError('Which dish are you thinking of making?');
    setError('');
    setLoading(true);
    setLine(0);
    try {
      const res = await fetchRecipe({ dish: d, people, portion, diet }, await accessToken());
      setResult(res);
      setHave(new Set());
    } catch (err) {
      setError(err instanceof RecipeError ? err.message : "Couldn't make that recipe. Try again.");
    } finally {
      setLoading(false);
    }
  }

  function claim(r: Recipe) {
    const portionText = r.portion_style === 'tasting' ? 'tasting portions' : 'full portions';
    onClaim({
      dishName: r.title,
      category: r.category,
      tags: r.tags,
      notes: `Serves ${r.servings} (${portionText}).`,
    });
  }

  async function copyShopping(r: Recipe) {
    const items = r.ingredients
      .map((ing, i) => ({ ing, i }))
      .filter(({ i }) => !have.has(i))
      .map(({ ing }) => `☐ ${[ing.quantity === 'to taste' ? '' : ing.quantity, ing.unit, ing.item].filter(Boolean).join(' ')}`);
    const text = `🛒 ${r.title} (serves ${r.servings})\n${items.join('\n')}`;
    if (await copyText(text)) toast.success(`Copied ${items.length} item${items.length === 1 ? '' : 's'} to your clipboard.`);
    else toast.error("Couldn't copy. Try selecting the list instead.");
  }

  const recipe = result?.recipe;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={recipe ? 'Your scaled recipe' : 'Recipe & scaling helper'}
      icon={<ChefHat className="size-5" />}
      printable={!!recipe}
      wide
    >
      {loading ? (
        <div className="grid min-h-72 place-items-center py-10 text-center" aria-live="polite" aria-busy="true">
          <div>
            <CookingPot className="mx-auto mb-4 size-12 text-cranberry-700 motion-safe:animate-bounce dark:text-candle-400" aria-hidden />
            <p className="font-display text-xl text-pine-900 dark:text-snow">{LOADING_LINES[line]}</p>
            <p className="mt-1 text-sm text-pine-900/60 dark:text-snow/60">
              Scaling {dish} for {people}. This takes a few seconds.
            </p>
          </div>
        </div>
      ) : recipe && result ? (
        <RecipeCard
          result={result}
          have={have}
          onToggle={(i) =>
            setHave((s) => {
              const n = new Set(s);
              if (n.has(i)) n.delete(i);
              else n.add(i);
              return n;
            })
          }
          onCopy={() => copyShopping(recipe)}
          onClaim={() => {
            celebrate();
            claim(recipe);
          }}
          onBack={() => setResult(null)}
          demo={mode === 'demo'}
        />
      ) : (
        <form onSubmit={generate} noValidate>
          <p className="mb-4 text-[15px] text-pine-900/75 dark:text-snow/75">
            Tell me what you'd like to bring. I'll scale it for the crowd (going gently on salt and spice), size the tins and
            add tips for getting it there hot.
          </p>
          <Field label="Dish" htmlFor="rx-dish" error={error} count={dish.length} max={RECIPE_LIMITS.dish}>
            <input
              id="rx-dish"
              className={inputClass}
              value={dish}
              onChange={(e) => setDish(e.target.value)}
              maxLength={RECIPE_LIMITS.dish}
              placeholder="e.g. Spiced mulled wine, Vegan Wellington"
              autoComplete="off"
              enterKeyHint="go"
            />
          </Field>

          <div className="mb-4">
            <label htmlFor="rx-people" className="mb-1.5 block text-sm font-bold text-pine-900 dark:text-snow">
              People to feed
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPeople((p) => Math.max(RECIPE_LIMITS.minPeople, p - 1))}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-pine-900 ring-1 ring-pine-900/15 hover:bg-pine-50 dark:bg-white/5 dark:text-snow dark:ring-white/15"
                aria-label="Fewer people"
              >
                <Minus className="size-5" />
              </button>
              <input
                id="rx-people"
                type="range"
                min={RECIPE_LIMITS.minPeople}
                max={RECIPE_LIMITS.maxPeople}
                value={people}
                onChange={(e) => setPeople(Number(e.target.value))}
                className="h-11 min-w-0 flex-1 accent-cranberry-700 dark:accent-candle-500"
              />
              <button
                type="button"
                onClick={() => setPeople((p) => Math.min(RECIPE_LIMITS.maxPeople, p + 1))}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-pine-900 ring-1 ring-pine-900/15 hover:bg-pine-50 dark:bg-white/5 dark:text-snow dark:ring-white/15"
                aria-label="More people"
              >
                <Plus className="size-5" />
              </button>
              <output className="font-display w-10 text-center text-2xl font-semibold text-pine-900 tabular-nums dark:text-snow" htmlFor="rx-people">
                {people}
              </output>
            </div>
          </div>

          <fieldset className="mb-4">
            <legend className="mb-1.5 text-sm font-bold text-pine-900 dark:text-snow">Portion style</legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup">
              {(
                [
                  ['tasting', 'Potluck tasting', 'A little of everything'],
                  ['full', 'Full meal', 'A proper plateful'],
                ] as const
              ).map(([id, label, sub]) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={portion === id}
                  onClick={() => setPortion(id)}
                  className={`min-h-14 rounded-2xl px-3 py-2 text-left ring-1 transition ${
                    portion === id
                      ? 'bg-pine-800 text-snow ring-pine-800 dark:bg-emerald-600 dark:ring-emerald-600'
                      : 'bg-white text-pine-900 ring-pine-900/15 hover:bg-pine-50 dark:bg-white/5 dark:text-snow dark:ring-white/15'
                  }`}
                >
                  <span className="block text-sm font-extrabold">{label}</span>
                  <span className="block text-xs opacity-75">{sub}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mb-5">
            <legend className="mb-1.5 text-sm font-bold text-pine-900 dark:text-snow">
              Dietary needs <span className="font-normal text-pine-900/55 dark:text-snow/60">(optional)</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {DIETS.map((d) => {
                const on = diet.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => setDiet((cur) => (on ? cur.filter((x) => x !== d) : [...cur, d]))}
                    className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold ring-1 transition ${
                      on
                        ? 'bg-pine-800 text-snow ring-pine-800 dark:bg-emerald-600 dark:ring-emerald-600'
                        : 'bg-white text-pine-900 ring-pine-900/15 hover:bg-pine-50 dark:bg-white/5 dark:text-snow dark:ring-white/15'
                    }`}
                  >
                    {on && <Check className="size-4" aria-hidden />}
                    {DIET_LABEL[d]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <Button type="submit" className="w-full">
            <Sparkles className="size-5" aria-hidden /> Scale my recipe
          </Button>
        </form>
      )}
    </Sheet>
  );
}

function RecipeCard({
  result,
  have,
  onToggle,
  onCopy,
  onClaim,
  onBack,
  demo,
}: {
  result: RecipeResponse;
  have: Set<number>;
  onToggle: (i: number) => void;
  onCopy: () => void;
  onClaim: () => void;
  onBack: () => void;
  demo: boolean;
}) {
  const r = result.recipe;
  const cat = CATEGORY_BY_ID[r.category];
  return (
    <article className="recipe-print">
      {result.source === 'sample' && (
        <p className="no-print mb-4 rounded-xl bg-candle-500/15 px-3 py-2 text-sm font-semibold text-candle-900 ring-1 ring-candle-500/30 dark:text-candle-200">
          ✨ Sample recipe: the AI isn't connected{demo ? ' in demo mode' : ' on this site yet'}, so here's the closest of our
          three festive recipes, scaled for you.
        </p>
      )}

      <header className="mb-4 rounded-2xl bg-gradient-to-br from-pine-900 to-pine-800 p-4 text-snow print:bg-none print:p-0 print:text-black">
        <p className="mb-1 text-xs font-extrabold tracking-[0.14em] text-candle-300 uppercase print:text-black">
          {cat?.emoji} {cat?.label}
        </p>
        <h3 className="font-display text-2xl leading-tight font-semibold sm:text-3xl">{r.title}</h3>
        <p className="mt-2 text-[15px] text-snow/85 print:text-black">{r.summary}</p>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm font-bold">
          <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 print:ring-1 print:ring-black/20">
            <Users className="size-4 text-candle-400" aria-hidden /> Serves {r.servings}{' '}
            {r.portion_style === 'tasting' ? '(tasting)' : '(full)'}
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 print:ring-1 print:ring-black/20">
            <Clock className="size-4 text-candle-400" aria-hidden /> Prep {r.prep_minutes} min
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 print:ring-1 print:ring-black/20">
            <Flame className="size-4 text-candle-400" aria-hidden /> Cook {r.cook_minutes} min
          </li>
        </ul>
        {r.tags.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {r.tags.map((t) => {
              const m = TAG_BY_ID[t];
              if (!m) return null;
              return (
                <li key={t} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${m.badge}`}>
                  <m.icon className="size-3" aria-hidden /> {m.label}
                </li>
              );
            })}
          </ul>
        )}
      </header>

      <section className="mb-5">
        <div className="mb-2 flex items-end justify-between gap-2">
          <h4 className="font-display text-lg font-semibold text-pine-900 dark:text-snow">Ingredients</h4>
          <p className="no-print text-xs text-pine-900/55 dark:text-snow/55">Tick what you already have</p>
        </div>
        <ul className="divide-y divide-pine-900/8 rounded-2xl bg-white/70 ring-1 ring-pine-900/8 dark:divide-white/10 dark:bg-white/5 dark:ring-white/10">
          {r.ingredients.map((ing, i) => {
            const checked = have.has(i);
            return (
              <li key={i}>
                <label className="flex min-h-12 cursor-pointer items-start gap-3 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(i)}
                    className="mt-0.5 size-5 shrink-0 accent-pine-600 dark:accent-emerald-500"
                  />
                  <span className={`min-w-0 flex-1 text-[15px] ${checked ? 'text-pine-900/45 line-through dark:text-snow/40' : 'text-pine-900 dark:text-snow'}`}>
                    <span className="font-extrabold tabular-nums">
                      {ing.quantity !== 'to taste' && `${ing.quantity}${ing.unit ? ` ${ing.unit}` : ''}`}
                    </span>{' '}
                    {ing.item}
                    {ing.quantity === 'to taste' && <span className="text-pine-900/60 dark:text-snow/60">, to taste</span>}
                    {ing.scaling === 'reduced' && (
                      <span className="ml-1.5 rounded-full bg-candle-500/20 px-1.5 py-0.5 align-middle text-[11px] font-extrabold text-candle-800 dark:text-candle-300">
                        scaled gently
                      </span>
                    )}
                    {ing.note && <span className="mt-0.5 block text-sm text-pine-900/60 no-underline dark:text-snow/60">{ing.note}</span>}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <Button variant="outline" className="no-print mt-2 w-full" onClick={onCopy}>
          <ClipboardList className="size-4" aria-hidden /> Copy ingredients for grocery run
        </Button>
      </section>

      {r.equipment.length > 0 && (
        <section className="mb-5">
          <h4 className="font-display mb-2 text-lg font-semibold text-pine-900 dark:text-snow">Pans & kit</h4>
          <ul className="space-y-1.5 text-[15px] text-pine-900 dark:text-snow">
            {r.equipment.map((e, i) => (
              <li key={i} className="flex gap-2">
                <CookingPot className="mt-0.5 size-4 shrink-0 text-cranberry-700 dark:text-candle-400" aria-hidden />
                <span>
                  <span className="font-bold">{e.item}</span>
                  {e.note && <span className="text-pine-900/65 dark:text-snow/65"> · {e.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mb-5">
        <h4 className="font-display mb-2 text-lg font-semibold text-pine-900 dark:text-snow">Method</h4>
        <ol className="space-y-2.5">
          {r.steps.map((s, i) => (
            <li key={i} className="flex gap-3 text-[15px] text-pine-900 dark:text-snow">
              <span className="font-display grid size-7 shrink-0 place-items-center rounded-full bg-cranberry-700 text-sm font-semibold text-white print:bg-transparent print:text-black print:ring-1 print:ring-black">
                {i + 1}
              </span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
      </section>

      {r.scaling_notes.length > 0 && (
        <section className="mb-5 rounded-2xl bg-pine-900/5 p-4 dark:bg-white/5">
          <h4 className="mb-2 text-sm font-extrabold tracking-wider text-pine-900/70 uppercase dark:text-snow/70">
            How we scaled it
          </h4>
          <ul className="list-disc space-y-1 pl-5 text-sm text-pine-900/80 dark:text-snow/80">
            {r.scaling_notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="mb-5 rounded-2xl bg-candle-500/12 p-4 ring-1 ring-candle-500/35">
        <h4 className="font-display mb-2 flex items-center gap-2 text-lg font-semibold text-pine-900 dark:text-snow">
          <Truck className="size-5 text-candle-600 dark:text-candle-400" aria-hidden /> Potluck Transport & Reheating Tip
        </h4>
        <dl className="space-y-2 text-[15px] text-pine-900 dark:text-snow">
          <div>
            <dt className="inline font-extrabold">Getting it there: </dt>
            <dd className="inline">{r.transport_tip.transport}</dd>
          </div>
          <div>
            <dt className="inline font-extrabold">Reheating: </dt>
            <dd className="inline">{r.transport_tip.reheating}</dd>
          </div>
          <div>
            <dt className="inline font-extrabold">On the table: </dt>
            <dd className="inline">{r.transport_tip.serving}</dd>
          </div>
        </dl>
      </section>

      <div className="no-print sticky bottom-0 -mx-5 grid gap-2 border-t border-pine-900/10 bg-snow/95 px-5 pt-3 pb-1 backdrop-blur dark:border-white/10 dark:bg-pine-900/95">
        <Button onClick={onClaim} className="w-full !min-h-12 text-base">
          <UtensilsCrossed className="size-5" aria-hidden /> Claim This Dish on the Potluck Board
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={onBack}>
            <ArrowLeft className="size-4" aria-hidden /> Change it
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="size-4" aria-hidden /> Print
          </Button>
        </div>
      </div>
      {result.source === 'ai' && (
        <p className="mt-3 text-center text-xs text-pine-900/50 dark:text-snow/50">
          AI-generated: check allergens and cooking temperatures before serving.
        </p>
      )}
    </article>
  );
}

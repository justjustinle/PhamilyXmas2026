import { Check, Sparkles, Trash2, UtensilsCrossed } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { CATEGORIES, LIMITS, TAGS } from '../lib/constants';
import { celebrate } from '../lib/motion';
import type { CategoryId, Dish, TagId } from '../lib/types';
import { KEYS, store } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { Button, Field, Sheet, inputClass } from './ui';

export type DishFormTarget =
  | { kind: 'new'; category?: CategoryId; tags?: TagId[]; similarTo?: string; dishName?: string; notes?: string; fromRecipe?: boolean; fromIdea?: boolean; suggestionId?: string }
  | { kind: 'edit'; dish: Dish };

export function DishForm({
  target,
  onClose,
  onSaved,
  onDelete,
  onRecipeHelp,
}: {
  onRecipeHelp: (dishName: string) => void;
  target: DishFormTarget | null;
  onClose: () => void;
  onSaved: (isNew: boolean) => void;
  onDelete: (d: Dish) => void;
}) {
  const { saveDish, dishes, event } = usePotluck();
  const [name, setName] = useState('');
  const [dish, setDish] = useState('');
  const [category, setCategory] = useState<CategoryId>('starters');
  const [tags, setTags] = useState<TagId[]>([]);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<{ name?: string; dish?: string }>({});
  const [busy, setBusy] = useState(false);

  // Reset the form each time it opens.
  useEffect(() => {
    if (!target) return;
    setErrors({});
    setBusy(false);
    if (target.kind === 'edit') {
      const d = target.dish;
      setName(d.guest_name);
      setDish(d.dish_name);
      setCategory(d.category);
      setTags(d.tags);
      setNotes(d.notes);
    } else {
      setName(store.get(KEYS.name) ?? '');
      setDish((target.dishName ?? '').slice(0, LIMITS.dish));
      setCategory(target.category ?? suggestCategory());
      setTags(target.tags ?? []);
      setNotes((target.notes ?? '').slice(0, LIMITS.notes));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  function suggestCategory(): CategoryId {
    const counts: Record<string, number> = {};
    for (const d of dishes) counts[d.category] = (counts[d.category] ?? 0) + 1;
    const t = event.category_targets;
    let best: CategoryId = 'starters';
    let ratio = Infinity;
    for (const c of CATEGORIES) {
      const r = (counts[c.id] ?? 0) / Math.max(1, t?.[c.id] ?? 1);
      if (r < ratio) {
        ratio = r;
        best = c.id;
      }
    }
    return best;
  }

  function toggleTag(id: TagId) {
    setTags((cur) => {
      if (cur.includes(id)) return cur.filter((t) => t !== id);
      const next = [...cur, id];
      // Vegan implies vegetarian and dairy-free.
      if (id === 'vegan') for (const t of ['vegetarian', 'dairy_free'] as TagId[]) if (!next.includes(t)) next.push(t);
      return next;
    });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, ' ');
    const d = dish.trim().replace(/\s+/g, ' ');
    const errs: typeof errors = {};
    if (!n) errs.name = 'Please add your name so everyone knows who is bringing it.';
    else if (n.length > LIMITS.name) errs.name = `Keep it under ${LIMITS.name} characters.`;
    if (!d) errs.dish = 'What are you bringing?';
    else if (d.length > LIMITS.dish) errs.dish = `Keep it under ${LIMITS.dish} characters.`;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    const isNew = target?.kind !== 'edit';
    const order = TAGS.map((t) => t.id);
    const input = {
      guest_name: n,
      dish_name: d,
      category,
      tags: [...tags].sort((a, b) => order.indexOf(a) - order.indexOf(b)),
      notes: notes.trim().slice(0, LIMITS.notes),
      // Only link to the suggestion if they still bring that dish.
      ...(target?.kind === 'new' && target.suggestionId && d === (target.dishName ?? '').slice(0, LIMITS.dish)
        ? { suggestion_id: target.suggestionId }
        : {}),
    };
    // Optimistic: close and celebrate immediately; the provider rolls back on failure.
    if (isNew) celebrate();
    onClose();
    const ok = await saveDish(input, target?.kind === 'edit' ? target.dish : undefined);
    if (ok) onSaved(isNew);
  }

  const editing = target?.kind === 'edit';
  return (
    <Sheet
      open={!!target}
      onClose={onClose}
      title={editing ? 'Edit your dish' : target?.kind === 'new' && target.fromRecipe ? 'Claim your recipe' : target?.kind === 'new' && target.fromIdea ? 'Bring this dish' : target?.similarTo ? `Something like ${target.similarTo}` : 'Claim a dish'}
      icon={<UtensilsCrossed className="size-5" />}
    >
      <form onSubmit={submit} noValidate>
        <Field label="Your name" htmlFor="dish-guest" error={errors.name} count={name.length} max={LIMITS.name}>
          <input
            id="dish-guest"
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={LIMITS.name}
            autoComplete="given-name"
            enterKeyHint="next"
            placeholder="e.g. Auntie Mai"
            aria-invalid={!!errors.name}
          />
        </Field>
        <Field label="Dish" htmlFor="dish-name" error={errors.dish} count={dish.length} max={LIMITS.dish}>
          <input
            id="dish-name"
            className={inputClass}
            value={dish}
            onChange={(e) => setDish(e.target.value)}
            maxLength={LIMITS.dish}
            autoComplete="off"
            enterKeyHint="next"
            placeholder="e.g. Garlic butter prawns"
            aria-invalid={!!errors.dish}
          />
        </Field>
        {!editing && !(target?.kind === 'new' && (target.fromRecipe || target.fromIdea)) && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onRecipeHelp(dish.trim());
            }}
            className="-mt-2 mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-1 text-sm font-bold text-cranberry-700 hover:underline dark:text-candle-400"
          >
            <Sparkles className="size-4" aria-hidden /> Need a recipe scaled for the crowd? Ask the recipe helper
          </button>
        )}
        <Field label="Course" htmlFor="dish-category">
          <select
            id="dish-category"
            className={`${inputClass} appearance-none bg-[length:1.25rem] bg-[right_0.75rem_center] bg-no-repeat pr-10`}
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23B91C1C' stroke-width='2.5' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
            }}
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryId)}
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.label}
              </option>
            ))}
          </select>
        </Field>
        <fieldset className="mb-4">
          <legend className="mb-1.5 text-sm font-bold text-pine-900 dark:text-snow">
            Dietary tags <span className="font-normal text-pine-900/55 dark:text-snow/60">(tap all that apply)</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {TAGS.map((t) => {
              const on = tags.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggleTag(t.id)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold ring-1 transition ${
                    on
                      ? t.warning
                        ? 'bg-cranberry-700 text-white ring-cranberry-700'
                        : 'bg-pine-800 text-snow ring-pine-800 dark:bg-emerald-600 dark:ring-emerald-600'
                      : 'bg-white text-pine-900 ring-pine-900/15 hover:bg-pine-50 dark:bg-white/5 dark:text-snow dark:ring-white/15 dark:hover:bg-white/10'
                  }`}
                >
                  {on ? <Check className="size-4" aria-hidden /> : <t.icon className="size-4" aria-hidden />}
                  {t.label}
                </button>
              );
            })}
          </div>
        </fieldset>
        <Field label="Notes" hint="(optional)" htmlFor="dish-notes" count={notes.length} max={LIMITS.notes}>
          <textarea
            id="dish-notes"
            className={`${inputClass} min-h-20 resize-none`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={LIMITS.notes}
            rows={2}
            placeholder="e.g. Needs 15 mins in the oven · Serves 8"
          />
        </Field>
        <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          {editing ? (
            <Button
              variant="danger"
              onClick={() => {
                onClose();
                onDelete(target.dish);
              }}
            >
              <Trash2 className="size-4" aria-hidden /> Remove dish
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={busy} className="w-full sm:w-auto">
            <Check className="size-5" aria-hidden />
            {editing ? 'Save changes' : 'Claim it'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

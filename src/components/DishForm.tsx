import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CATEGORIES, LIMITS, TAGS, TAG_BY_ID } from '../lib/constants';
import { celebrate } from '../lib/motion';
import { similarDishes } from '../lib/similar';
import type { CategoryId, Dish, TagId } from '../lib/types';
import { KEYS, store } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { Button, Field, Sheet, Toggle, inputClass } from './ui';

export type DishFormTarget =
  | {
      kind: 'new';
      category?: CategoryId;
      tags?: TagId[];
      similarTo?: string;
      dishName?: string;
      notes?: string;
      fromRecipe?: boolean;
      fromIdea?: boolean;
      suggestionId?: string;
    }
  | { kind: 'edit'; dish: Dish };

/** Claim (or edit) a dish. The guest's name comes from their sign-up, so there is no name field. */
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
  const { saveDish, dishes, rsvps, event, myRsvp } = usePotluck();
  const [dish, setDish] = useState('');
  const [category, setCategory] = useState<CategoryId>('mains');
  const [tags, setTags] = useState<TagId[]>([]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmSimilar, setConfirmSimilar] = useState(false);

  useEffect(() => {
    if (!target) return;
    setError('');
    setConfirmSimilar(false);
    if (target.kind === 'edit') {
      const d = target.dish;
      setDish(d.dish_name);
      setCategory(d.category);
      setTags(d.tags.filter((t) => TAG_BY_ID[t]));
      setNotes(d.notes);
    } else {
      setDish((target.dishName ?? '').slice(0, LIMITS.dish));
      setCategory(target.category ?? suggestCategory());
      setTags((target.tags ?? []).filter((t) => TAG_BY_ID[t]));
      setNotes((target.notes ?? '').slice(0, LIMITS.notes));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  function suggestCategory(): CategoryId {
    const counts: Record<string, number> = {};
    for (const d of dishes) counts[d.category] = (counts[d.category] ?? 0) + 1;
    const t = event.category_targets;
    let best: CategoryId = 'mains';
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

  const editingId = target?.kind === 'edit' ? target.dish.id : undefined;
  const lookalikes = useMemo(() => similarDishes(dish, dishes, editingId), [dish, dishes, editingId]);
  const ownerName = (d: Dish) => rsvps.find((r) => r.user_id === d.user_id)?.name ?? d.guest_name;
  const lookalikeText = lookalikes
    .slice(0, 2)
    .map((d) => `${ownerName(d)} is already bringing ${d.dish_name}`)
    .join('; ');

  function toggleTag(id: TagId) {
    setTags((cur) => {
      if (cur.includes(id)) return cur.filter((t) => t !== id);
      const next = [...cur, id];
      if (id === 'vegan' && !next.includes('vegetarian')) next.push('vegetarian');
      return next;
    });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const d = dish.trim().replace(/\s+/g, ' ');
    if (!d) return setError('What are you bringing?');
    if (d.length > LIMITS.dish) return setError(`Keep it under ${LIMITS.dish} characters.`);
    // Too close to something already on the menu? Ask once before saving.
    if (lookalikes.length && !confirmSimilar) {
      setConfirmSimilar(true);
      return;
    }

    const isNew = target?.kind !== 'edit';
    const guestName =
      target?.kind === 'edit'
        ? target.dish.guest_name
        : (myRsvp?.name || store.get(KEYS.name) || 'A guest').slice(0, LIMITS.name);
    const order = TAGS.map((t) => t.id);
    const input = {
      guest_name: guestName,
      dish_name: d,
      category,
      tags: [...tags].sort((a, b) => order.indexOf(a) - order.indexOf(b)),
      notes: notes.trim().slice(0, LIMITS.notes),
      // Claiming from a request always takes it off the "Need an idea?" list.
      ...(target?.kind === 'new' && target.suggestionId ? { suggestion_id: target.suggestionId } : {}),
    };
    if (isNew) celebrate();
    onClose();
    const ok = await saveDish(input, target?.kind === 'edit' ? target.dish : undefined);
    if (ok) onSaved(isNew);
  }

  const editing = target?.kind === 'edit';
  const title = editing
    ? 'Edit your dish'
    : target?.kind === 'new' && (target.fromRecipe || target.fromIdea)
      ? 'Bring this dish'
      : target?.similarTo
        ? 'Something similar'
        : 'Claim a dish';

  return (
    <Sheet open={!!target} onClose={onClose} kicker={editing ? 'The menu' : 'For the table'} title={title}>
      <form onSubmit={submit} noValidate className="pt-2">
        <Field label="Your dish" htmlFor="dish-name" error={error} count={dish.length} max={LIMITS.dish}>
          <input
            id="dish-name"
            className={`${inputClass} font-display !text-[1.5rem]`}
            value={dish}
            onChange={(e) => {
              setDish(e.target.value);
              setConfirmSimilar(false);
              if (error) setError('');
            }}
            maxLength={LIMITS.dish}
            autoComplete="off"
            enterKeyHint="next"
            placeholder="E.g. Garlic butter prawns"
            aria-invalid={!!error}
            aria-describedby={lookalikes.length ? 'dish-similar' : undefined}
          />
          {lookalikes.length > 0 && (
            <p
              id="dish-similar"
              role={confirmSimilar ? 'alert' : undefined}
              className="font-display mt-2.5 text-[1.1rem] leading-snug text-wine italic"
            >
              {confirmSimilar ? `Are you sure? ${lookalikeText}.` : `Heads up: ${lookalikeText}.`}
            </p>
          )}
          {!editing && !(target?.kind === 'new' && (target.fromRecipe || target.fromIdea)) && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onRecipeHelp(dish.trim());
              }}
              className="mt-2 min-h-11 text-[0.8125rem] text-ink-soft underline decoration-rule underline-offset-4 hover:text-wine"
            >
              Cooking for a crowd? Scale a recipe
            </button>
          )}
        </Field>

        <Field label="Course" htmlFor="dish-category">
          <select
            id="dish-category"
            className={inputClass}
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryId)}
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>

        <fieldset className="mb-7">
          <legend className="smallcaps mb-1 text-ink-soft">Good to know</legend>
          <div className="grid grid-cols-2 gap-x-4">
            {TAGS.map((t) => (
              <Toggle key={t.id} checked={tags.includes(t.id)} onClick={() => toggleTag(t.id)}>
                {t.label}
              </Toggle>
            ))}
          </div>
        </fieldset>

        <Field label="Notes" hint="optional" htmlFor="dish-notes" count={notes.length} max={LIMITS.notes}>
          <input
            id="dish-notes"
            className={inputClass}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={LIMITS.notes}
            placeholder="E.g. Needs 15 minutes in the oven"
          />
        </Field>

        <Button type="submit" arrow className="w-full">
          {confirmSimilar ? 'Yes, add it anyway' : editing ? 'Save changes' : 'Claim it'}
        </Button>
        {editing && (
          <div className="mt-4 text-center">
            <Button
              variant="danger"
              onClick={() => {
                onClose();
                onDelete(target.dish);
              }}
            >
              Remove this dish
            </Button>
          </div>
        )}
      </form>
    </Sheet>
  );
}

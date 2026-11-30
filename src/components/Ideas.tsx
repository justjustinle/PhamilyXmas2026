import { Check, ChevronDown, Lightbulb, Plus, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { CATEGORIES, CATEGORY_BY_ID, LIMITS, TAG_BY_ID } from '../lib/constants';
import { BUILTIN_IDEAS, sameDish } from '../lib/ideas';
import type { CategoryId, DishSuggestion, TagId } from '../lib/types';
import { KEYS, categoryCounts, store, targetsOf } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { useToast } from '../state/toasts';
import { Button, Card, Field, SectionTitle, Sheet, inputClass } from './ui';

export interface PickedIdea {
  dishName: string;
  category: CategoryId;
  tags: TagId[];
  notes: string;
  suggestionId?: string;
}

type Idea =
  | { kind: 'family'; key: string; s: DishSuggestion }
  | { kind: 'classic'; key: string; dish_name: string; category: CategoryId; tags: TagId[]; note: string };

/** "Need an idea?": open family suggestions first, then classic ideas for courses still short. */
export function IdeasBoard({ onPick, onSuggest }: { onPick: (i: PickedIdea) => void; onSuggest: () => void }) {
  const { suggestions, dishes, event, canEdit, deleteSuggestion } = usePotluck();
  const [showAll, setShowAll] = useState(false);
  const counts = categoryCounts(dishes);
  const targets = targetsOf(event);
  const need = (c: CategoryId) => (targets[c] > 0 ? counts[c] / targets[c] : 1);

  const taken = new Set(dishes.map((d) => d.suggestion_id).filter(Boolean));
  const open = suggestions.filter((s) => !taken.has(s.id));
  const family: Idea[] = open
    .slice()
    .sort((a, b) => need(a.category) - need(b.category))
    .map((s) => ({ kind: 'family', key: s.id, s }));

  const alreadyThere = (name: string) =>
    dishes.some((d) => sameDish(d.dish_name, name)) || open.some((s) => sameDish(s.dish_name, name));
  const classic: Idea[] = CATEGORIES.filter((c) => counts[c.id] < targets[c.id])
    .sort((a, b) => need(a.id) - need(b.id))
    .flatMap((c) =>
      BUILTIN_IDEAS.filter((i) => i.category === c.id && !alreadyThere(i.dish_name))
        .slice(0, 2)
        .map((i) => ({ kind: 'classic' as const, key: `classic-${i.dish_name}`, ...i })),
    );

  const ideas = [...family, ...classic];
  const FIRST = 4;
  const visible = showAll ? ideas : ideas.slice(0, FIRST);

  return (
    <Card id="ideas">
      <SectionTitle
        icon={<Lightbulb className="size-5" />}
        aside={
          <Button variant="outline" onClick={onSuggest} className="!min-h-10 !px-3 text-sm">
            <Plus className="size-4" aria-hidden /> Suggest
          </Button>
        }
      >
        Need an idea?
      </SectionTitle>
      <p className="-mt-2 mb-4 text-[15px] text-pine-900/70 dark:text-snow/70">
        Tap one to bring it. Family suggestions first, then a few classics for the courses we're short on.
      </p>

      {ideas.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-pine-900/15 px-4 py-5 text-center text-pine-900/70 dark:border-white/15 dark:text-snow/70">
          Every course is covered! 🎉 Got a craving? Suggest a dish for someone to bring.
        </p>
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {visible.map((idea) => {
            const name = idea.kind === 'family' ? idea.s.dish_name : idea.dish_name;
            const category = idea.kind === 'family' ? idea.s.category : idea.category;
            const tags = idea.kind === 'family' ? idea.s.tags : idea.tags;
            const note = idea.kind === 'family' ? idea.s.note : idea.note;
            const cat = CATEGORY_BY_ID[category];
            return (
              <li
                key={idea.key}
                className={`card-in relative flex flex-col rounded-2xl p-3.5 ring-1 ${
                  idea.kind === 'family'
                    ? 'bg-candle-500/10 ring-candle-500/40'
                    : 'bg-white/80 ring-pine-900/8 dark:bg-white/5 dark:ring-white/10'
                }`}
              >
                <p className="text-xs font-extrabold tracking-wider text-pine-900/55 uppercase dark:text-snow/55">
                  {cat.emoji} {cat.short}
                  <span className="font-bold tracking-normal normal-case">
                    {' · '}
                    {idea.kind === 'family' ? `Suggested by ${idea.s.suggested_by}` : 'Classic idea'}
                  </span>
                </p>
                <p className="font-display mt-1 pr-8 text-lg leading-snug font-semibold text-pine-900 dark:text-snow">{name}</p>
                {note && <p className="mt-0.5 text-sm text-pine-900/65 dark:text-snow/65">{note}</p>}
                {tags.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-1">
                    {tags.map((t) => {
                      const m = TAG_BY_ID[t];
                      return m ? (
                        <li key={t} className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-bold ${m.badge}`}>
                          <m.icon className="size-3" aria-hidden /> {m.label}
                        </li>
                      ) : null;
                    })}
                  </ul>
                )}
                <Button
                  variant="primary"
                  className="mt-3 w-full"
                  onClick={() =>
                    onPick({
                      dishName: name,
                      category,
                      tags,
                      notes: note,
                      suggestionId: idea.kind === 'family' ? idea.s.id : undefined,
                    })
                  }
                >
                  <Check className="size-4" aria-hidden /> I'll bring this
                </Button>
                {idea.kind === 'family' && canEdit(idea.s) && (
                  <button
                    type="button"
                    onClick={() => void deleteSuggestion(idea.s)}
                    className="absolute top-1.5 right-1.5 grid size-11 place-items-center rounded-full text-pine-900/50 transition hover:bg-pine-900/5 hover:text-cranberry-700 dark:text-snow/50 dark:hover:bg-white/10"
                    aria-label={`Remove suggestion ${name}`}
                  >
                    <X className="size-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {ideas.length > FIRST && (
        <Button variant="ghost" className="mt-2 w-full" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
          <ChevronDown className={`size-4 transition ${showAll ? 'rotate-180' : ''}`} aria-hidden />
          {showAll ? 'Show fewer ideas' : `Show ${ideas.length - FIRST} more ideas`}
        </Button>
      )}
    </Card>
  );
}

/** Anyone can suggest a dish for someone else to bring. */
export function SuggestForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { saveSuggestion, dishes, event } = usePotluck();
  const toast = useToast();
  const [dish, setDish] = useState('');
  const [category, setCategory] = useState<CategoryId>('starters');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setDish('');
    setNote('');
    setError('');
    // Default to the course that needs the most help.
    const counts = categoryCounts(dishes);
    const t = targetsOf(event);
    const best = [...CATEGORIES].sort((a, b) => counts[a.id] / Math.max(1, t[a.id]) - counts[b.id] / Math.max(1, t[b.id]))[0];
    setCategory(best.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const d = dish.trim().replace(/\s+/g, ' ');
    if (!d) return setError('Which dish would you love to see?');
    onClose();
    const ok = await saveSuggestion({
      suggested_by: (store.get(KEYS.name) || 'A guest').slice(0, LIMITS.name),
      dish_name: d.slice(0, LIMITS.dish),
      category,
      tags: [],
      note: note.trim().slice(0, LIMITS.notes),
    });
    if (ok) toast.success('Suggestion added. Someone will snap it up!');
  }

  return (
    <Sheet open={open} onClose={onClose} title="Suggest a dish" icon={<Lightbulb className="size-5" />}>
      <form onSubmit={submit} noValidate>
        <p className="mb-4 text-[15px] text-pine-900/75 dark:text-snow/75">
          Fancy something on the table? Suggest it and anyone can tap "I'll bring this".
        </p>
        <Field label="Dish" htmlFor="sug-dish" error={error} count={dish.length} max={LIMITS.dish}>
          <input
            id="sug-dish"
            className={inputClass}
            value={dish}
            onChange={(e) => setDish(e.target.value)}
            maxLength={LIMITS.dish}
            placeholder="e.g. Cranberry sauce"
            autoComplete="off"
          />
        </Field>
        <Field label="Course" htmlFor="sug-cat">
          <select id="sug-cat" className={inputClass} value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Note" hint="(optional)" htmlFor="sug-note" count={note.length} max={LIMITS.notes}>
          <input
            id="sug-note"
            className={inputClass}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={LIMITS.notes}
            placeholder="e.g. Grandma's recipe, please!"
          />
        </Field>
        <Button type="submit" variant="gold" className="w-full">
          <Plus className="size-5" aria-hidden /> Add suggestion
        </Button>
      </form>
    </Sheet>
  );
}

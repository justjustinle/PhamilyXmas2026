import { Sparkles } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { CATEGORIES, CATEGORY_BY_ID, LIMITS } from '../lib/constants';
import type { CategoryId, TagId } from '../lib/types';
import { KEYS, categoryCounts, store, targetsOf } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { useToast } from '../state/toasts';
import { fetchIdeas, IdeaError } from '../lib/ideaClient';
import { IDEA_COURSES, type Idea, type IdeaCourse } from '../lib/ideaTypes';
import { ElvesAtWork } from './Illustrations';
import { Button, Field, Section, Sheet, Toggle, inputClass } from './ui';

export interface PickedIdea {
  dishName: string;
  category: CategoryId;
  tags: TagId[];
  notes: string;
  suggestionId?: string;
}

/**
 * "Need an idea?": dishes guests have asked for. Claiming one links the dish
 * to the suggestion, which takes it off this list (it returns if that dish is
 * later removed).
 */
export function IdeasBoard({
  onPick,
  onSuggest,
  onGenerate,
}: {
  onPick: (i: PickedIdea) => void;
  onSuggest: () => void;
  onGenerate: () => void;
}) {
  const { suggestions, dishes, event, canEdit, deleteSuggestion } = usePotluck();
  const counts = categoryCounts(dishes);
  const targets = targetsOf(event);
  const need = (c: CategoryId) => (targets[c] > 0 ? counts[c] / targets[c] : 1);
  const taken = new Set(dishes.map((d) => d.suggestion_id).filter(Boolean));
  const open = suggestions.filter((s) => !taken.has(s.id)).sort((a, b) => need(a.category) - need(b.category));

  return (
    <Section id="ideas" title="Need an idea?">
      {open.length === 0 ? (
        <p className="font-display text-center text-[1.2rem] leading-snug text-balance text-ink-soft italic">
          No requests yet. Let us suggest something, or ask for a dish you're craving.
        </p>
      ) : (
        <ul className="divide-y divide-rule border-y border-rule">
          {open.map((s) => {
            const cat = CATEGORY_BY_ID[s.category];
            return (
              <li key={s.id} className="rise py-6">
                <p className="smallcaps text-brass">
                  {cat.numeral}. {cat.short}
                </p>
                <p className="font-display mt-1.5 text-[1.6rem] leading-[1.1] break-words text-ink">{s.dish_name}</p>
                <p className="mt-1.5 text-[0.9375rem] text-ink-soft">
                  <span className="font-display text-[1.1rem] italic">requested by</span> {s.suggested_by}
                </p>
                {s.note && <p className="mt-2 text-[0.9375rem] break-words text-ink-soft">{s.note}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-x-6">
                  <Button
                    variant="link"
                    arrow
                    className="!text-wine !decoration-wine/30"
                    onClick={() =>
                      onPick({ dishName: s.dish_name, category: s.category, tags: s.tags, notes: s.note, suggestionId: s.id })
                    }
                  >
                    I'll bring this
                  </Button>
                  {canEdit(s) && (
                    <button
                      type="button"
                      onClick={() => void deleteSuggestion(s)}
                      className="min-h-11 text-[0.8125rem] text-ink-faint underline decoration-rule underline-offset-4 hover:text-wine"
                      aria-label={`Remove request ${s.dish_name}`}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Button onClick={onGenerate} className="w-full">
          <Sparkles className="size-4" strokeWidth={1.75} aria-hidden />
          Generate an idea
        </Button>
        <Button variant="secondary" onClick={onSuggest} className="w-full">
          Request a dish
        </Button>
      </div>
    </Section>
  );
}

/** Anyone can request a dish for someone else to bring. */
export function SuggestForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { saveSuggestion, dishes, event } = usePotluck();
  const toast = useToast();
  const [dish, setDish] = useState('');
  const [category, setCategory] = useState<CategoryId>('mains');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setDish('');
    setNote('');
    setError('');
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
    if (ok) toast.success('Request added.');
  }

  return (
    <Sheet open={open} onClose={onClose} kicker="For someone to bring" title="Make a request">
      <form onSubmit={submit} noValidate className="pt-2">
        <Field label="Dish" htmlFor="sug-dish" error={error} count={dish.length} max={LIMITS.dish}>
          <input
            id="sug-dish"
            className={`${inputClass} font-display !text-[1.4rem]`}
            value={dish}
            onChange={(e) => setDish(e.target.value)}
            maxLength={LIMITS.dish}
            placeholder="E.g. Cranberry sauce"
            autoComplete="off"
          />
        </Field>
        <Field label="Course" htmlFor="sug-cat">
          <select id="sug-cat" className={inputClass} value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Note" hint="optional" htmlFor="sug-note" count={note.length} max={LIMITS.notes}>
          <input
            id="sug-note"
            className={inputClass}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={LIMITS.notes}
            placeholder="E.g. Grandma's recipe, please"
          />
        </Field>
        <Button type="submit" arrow className="w-full">
          Add request
        </Button>
      </form>
    </Sheet>
  );
}

const COURSE_LABEL: Record<IdeaCourse, string> = {
  mains: 'Mains',
  sides: 'Sides & Salads',
  desserts: 'Desserts',
  drinks: 'Drinks',
};

/** "Generate me an idea": pick a course, the AI reads the menu and suggests dishes nobody has claimed. */
export function IdeaGenerator({
  open,
  onClose,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (i: PickedIdea) => void;
}) {
  const { dishes, suggestions, event, accessToken } = usePotluck();
  const [course, setCourse] = useState<IdeaCourse>('mains');
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [source, setSource] = useState<'ai' | 'sample'>('ai');
  const [shown, setShown] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setIdeas(null);
    setShown([]);
    setError('');
    // Start on the course that needs the most help.
    const counts = categoryCounts(dishes);
    const t = targetsOf(event);
    const best = [...CATEGORIES].sort((a, b) => counts[a.id] / Math.max(1, t[a.id]) - counts[b.id] / Math.max(1, t[b.id]))[0];
    setCourse(best.id as IdeaCourse);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function generate(more = false) {
    setLoading(true);
    setError('');
    const avoid = more ? shown : [];
    try {
      const existing = [
        ...dishes.map((d) => ({ dish: d.dish_name, course: d.category })),
        ...suggestions.map((s) => ({ dish: s.dish_name, course: s.category })),
      ];
      const res = await fetchIdeas({ course, existing, avoid }, await accessToken());
      setIdeas(res.ideas);
      setSource(res.source);
      setShown([...avoid, ...res.ideas.map((i) => i.dish_name)]);
    } catch (e) {
      setError(e instanceof IdeaError ? e.message : 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} kicker="Need an idea?" title="Generate me an idea">
      <fieldset className="mb-8 pt-2">
        <legend className="smallcaps mb-1 text-ink-soft">I'd like to bring</legend>
        <div className="grid grid-cols-2 gap-x-4" role="radiogroup">
          {IDEA_COURSES.map((c) => (
            <Toggle
              key={c}
              role="radio"
              checked={course === c}
              onClick={() => {
                setCourse(c);
                setIdeas(null);
                setShown([]);
              }}
            >
              {COURSE_LABEL[c]}
            </Toggle>
          ))}
        </div>
      </fieldset>

      {loading ? (
        <div className="py-6 text-center" aria-live="polite" aria-busy="true">
          <ElvesAtWork className="mx-auto h-24 w-full max-w-xs" />
          <p className="font-display mt-4 text-[1.4rem] text-ink-soft italic">The elves are reading the menu…</p>
        </div>
      ) : ideas ? (
        <div aria-live="polite">
          {ideas.length === 0 ? (
            <p className="font-display border-y border-rule py-6 text-[1.2rem] text-ink-soft italic">
              Everything we'd suggest is already on the table. Try another course.
            </p>
          ) : (
            <ul className="divide-y divide-rule border-y border-rule">
              {ideas.map((i) => (
                <li key={i.dish_name} className="rise py-5">
                  <p className="font-display text-[1.5rem] leading-[1.1] text-ink">{i.dish_name}</p>
                  {i.description && <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-soft">{i.description}</p>}
                  <Button
                    variant="link"
                    arrow
                    className="mt-1 !text-wine !decoration-wine/30"
                    onClick={() => onPick({ dishName: i.dish_name, category: course, tags: [], notes: '' })}
                  >
                    I'll bring this
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {source === 'sample' && (
            <p className="mt-3 text-[0.8125rem] text-ink-faint italic">A few classics while the AI is away.</p>
          )}
          <div className="mt-6 text-center">
            <Button variant="link" onClick={() => void generate(true)}>
              More ideas
            </Button>
          </div>
        </div>
      ) : (
        <>
          {error && (
            <p role="alert" className="mb-4 text-sm text-wine">
              {error}
            </p>
          )}
          <Button arrow className="w-full" onClick={() => void generate()}>
            Generate
          </Button>
        </>
      )}
    </Sheet>
  );
}

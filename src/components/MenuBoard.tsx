import { CopyPlus, NotebookText, Pencil, Trash2, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES, CATEGORY_BY_ID, TAGS, TAG_BY_ID } from '../lib/constants';
import { SAMPLE_PREFIX } from '../lib/demoBackend';
import type { CategoryId, Dish, TagId } from '../lib/types';
import { usePotluck } from '../state/potluck';
import { Card, SectionTitle } from './ui';

export function MenuBoard({
  onEdit,
  onSimilar,
  onClaim,
  onDelete,
}: {
  onEdit: (d: Dish) => void;
  onSimilar: (d: Dish) => void;
  onClaim: (c?: CategoryId) => void;
  onDelete: (d: Dish) => void;
}) {
  const { dishes } = usePotluck();
  const [cat, setCat] = useState<CategoryId | 'all'>('all');
  const [tag, setTag] = useState<TagId | null>(null);

  const visible = dishes.filter((d) => (cat === 'all' || d.category === cat) && (!tag || d.tags.includes(tag)));
  const groups = (cat === 'all' ? CATEGORIES : [CATEGORY_BY_ID[cat]]).map((c) => ({
    meta: c,
    items: visible.filter((d) => d.category === c.id),
  }));

  return (
    <Card id="menu">
      <SectionTitle icon={<UtensilsCrossed className="size-5" />}>The menu board</SectionTitle>

      {/* Category filter: one horizontally scrollable row */}
      <div className="-mx-4 mb-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 [scrollbar-width:none]">
        <div className="flex w-max gap-2" role="group" aria-label="Filter by course">
          <Chip active={cat === 'all'} onClick={() => setCat('all')}>
            All
          </Chip>
          {CATEGORIES.map((c) => (
            <Chip key={c.id} active={cat === c.id} onClick={() => setCat(cat === c.id ? 'all' : c.id)}>
              <span aria-hidden>{c.emoji}</span> {c.short}
            </Chip>
          ))}
        </div>
      </div>
      <div className="-mx-4 mb-4 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 [scrollbar-width:none]">
        <div className="flex w-max items-center gap-2" role="group" aria-label="Show only dishes that are">
          <span className="text-xs font-bold tracking-wide text-pine-900/55 uppercase dark:text-snow/55">Show only</span>
          {TAGS.map((t) => (
            <Chip key={t.id} small active={tag === t.id} onClick={() => setTag(tag === t.id ? null : t.id)}>
              <t.icon className="size-3.5" aria-hidden /> {t.label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        {groups.map(({ meta, items }) => (
          <div key={meta.id}>
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-extrabold tracking-wider text-pine-900/70 uppercase dark:text-snow/70">
              <meta.icon className="size-4 text-cranberry-700 dark:text-candle-400" aria-hidden />
              {meta.label}
              <span className="font-bold text-pine-900/40 dark:text-snow/40">{items.length}</span>
            </h3>
            {items.length === 0 ? (
              <EmptyState
                text={tag ? `No ${TAG_BY_ID[tag].label.toLowerCase()} ${meta.short.toLowerCase()} yet.` : meta.empty}
                onClaim={() => onClaim(meta.id)}
              />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {items.map((d) => (
                  <DishCard key={d.id} dish={d} onEdit={onEdit} onSimilar={onSimilar} onDelete={onDelete} />
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

function Chip({
  active,
  small,
  onClick,
  children,
}: {
  active: boolean;
  small?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 font-bold whitespace-nowrap ring-1 transition ${
        small ? 'text-[13px]' : 'text-sm'
      } ${
        active
          ? 'bg-pine-900 text-snow ring-pine-900 dark:bg-candle-500 dark:text-pine-950 dark:ring-candle-500'
          : 'bg-white/70 text-pine-900 ring-pine-900/12 hover:bg-white dark:bg-white/5 dark:text-snow dark:ring-white/15 dark:hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  );
}

function EmptyState({ text, onClaim }: { text: string; onClaim: () => void }) {
  return (
    <button
      type="button"
      onClick={onClaim}
      className="flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 border-dashed border-pine-900/15 px-4 py-3 text-left text-[15px] text-pine-900/70 transition hover:border-cranberry-700/40 hover:bg-cranberry-700/5 dark:border-white/15 dark:text-snow/70 dark:hover:border-candle-400/40 dark:hover:bg-candle-400/5"
    >
      <span className="text-2xl" aria-hidden>
        🎁
      </span>
      <span className="flex-1">
        {text} <span className="font-bold text-cranberry-700 underline-offset-2 dark:text-candle-400">Claim one →</span>
      </span>
    </button>
  );
}

function DishCard({
  dish,
  onEdit,
  onSimilar,
  onDelete,
}: {
  dish: Dish;
  onEdit: (d: Dish) => void;
  onSimilar: (d: Dish) => void;
  onDelete: (d: Dish) => void;
}) {
  const { canEdit, userId, mode } = usePotluck();
  const mine = dish.user_id === userId;
  const editable = canEdit(dish);
  const sample = mode === 'demo' && dish.user_id.startsWith(SAMPLE_PREFIX);

  return (
    <li
      className={`card-in group relative flex flex-col rounded-2xl bg-white/90 p-3.5 shadow-sm ring-1 transition hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0 dark:bg-pine-950/50 ${
        mine ? 'ring-2 ring-candle-500/70' : 'ring-pine-900/8 dark:ring-white/10'
      }`}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-snug font-semibold break-words text-pine-900 dark:text-snow">
            {dish.dish_name}
          </p>
          <p className="mt-0.5 text-sm text-pine-900/65 dark:text-snow/65">
            from <span className="font-bold text-pine-900 dark:text-snow">{dish.guest_name}</span>
            {mine && <span className="ml-1.5 rounded-full bg-candle-500/20 px-1.5 py-0.5 text-[11px] font-extrabold text-candle-800 uppercase dark:text-candle-300">You</span>}
            {sample && <span className="ml-1.5 rounded-full bg-pine-900/10 px-1.5 py-0.5 text-[11px] font-extrabold text-pine-900/60 uppercase dark:bg-white/10 dark:text-snow/60">Sample</span>}
          </p>
        </div>
      </div>

      {dish.tags.length > 0 && (
        <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Dietary tags">
          {dish.tags.map((t) => {
            const m = TAG_BY_ID[t];
            if (!m) return null;
            return (
              <li key={t} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${m.badge}`}>
                <m.icon className="size-3" aria-hidden />
                {m.label}
              </li>
            );
          })}
        </ul>
      )}

      {dish.notes && (
        <p className="mt-2.5 flex gap-1.5 text-sm text-pine-900/75 dark:text-snow/75">
          <NotebookText className="mt-0.5 size-3.5 shrink-0 text-pine-900/40 dark:text-snow/40" aria-hidden />
          <span className="break-words">{dish.notes}</span>
        </p>
      )}

      <div className="mt-3 -mb-1.5 flex flex-wrap items-center gap-1 border-t border-pine-900/8 pt-1.5 dark:border-white/10">
        <button
          type="button"
          onClick={() => onSimilar(dish)}
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-bold text-pine-700 transition hover:bg-pine-900/5 dark:text-emerald-300 dark:hover:bg-white/10"
        >
          <CopyPlus className="size-4" aria-hidden /> Bring something similar
        </button>
        {editable && (
          <span className="ml-auto flex">
            <button
              type="button"
              onClick={() => onEdit(dish)}
              className="grid size-11 place-items-center rounded-xl text-pine-900/70 transition hover:bg-pine-900/5 hover:text-pine-900 dark:text-snow/70 dark:hover:bg-white/10 dark:hover:text-snow"
              aria-label={`Edit ${dish.dish_name}`}
            >
              <Pencil className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(dish)}
              className="-mr-2 grid size-11 place-items-center rounded-xl text-cranberry-700/80 transition hover:bg-cranberry-50 hover:text-cranberry-700 dark:text-cranberry-300/80 dark:hover:bg-cranberry-900/30"
              aria-label={`Remove ${dish.dish_name}`}
            >
              <Trash2 className="size-4" />
            </button>
          </span>
        )}
      </div>
    </li>
  );
}

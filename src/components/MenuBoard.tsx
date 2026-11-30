import { useState } from 'react';
import { CATEGORIES, CATEGORY_BY_ID } from '../lib/constants';
import { SAMPLE_PREFIX } from '../lib/demoBackend';
import type { CategoryId, Dish } from '../lib/types';
import { usePotluck } from '../state/potluck';
import { Section } from './ui';

/** The live menu, set like a printed dinner menu. */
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

  const visible = dishes.filter((d) => cat === 'all' || d.category === cat);
  const groups = (cat === 'all' ? CATEGORIES : [CATEGORY_BY_ID[cat]]).map((c) => ({
    meta: c,
    items: visible.filter((d) => d.category === c.id),
  }));

  return (
    <Section id="menu" title="The menu">
      <nav className="-mx-6 overflow-x-auto px-6 [scrollbar-width:none]" aria-label="Filter by course">
        <div className="flex w-max gap-6 border-b border-rule">
          <Tab active={cat === 'all'} onClick={() => setCat('all')}>
            All
          </Tab>
          {CATEGORIES.map((c) => (
            <Tab key={c.id} active={cat === c.id} onClick={() => setCat(cat === c.id ? 'all' : c.id)}>
              {c.short}
            </Tab>
          ))}
        </div>
      </nav>
      <div className="mt-10 space-y-14">
        {groups.map(({ meta, items }) => (
          <div key={meta.id}>
            <h3 className="smallcaps mb-2 text-brass">
              {meta.numeral}. {meta.label}
            </h3>
            {items.length === 0 ? (
              <p className="border-t border-rule pt-5">
                <span className="font-display text-[1.25rem] text-ink-soft italic">
                  {meta.empty}
                </span>{' '}
                <button
                  type="button"
                  onClick={() => onClaim(meta.id)}
                  className="min-h-11 text-[0.9375rem] text-wine underline decoration-wine/30 underline-offset-[6px] hover:decoration-wine"
                >
                  Claim one
                </button>
              </p>
            ) : (
              <ul className="divide-y divide-rule border-t border-rule">
                {items.map((d) => (
                  <DishRow key={d.id} dish={d} onEdit={onEdit} onSimilar={onSimilar} onDelete={onDelete} />
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`smallcaps -mb-px min-h-11 border-b whitespace-nowrap transition-colors ${
        active ? 'border-wine text-wine' : 'border-transparent text-ink-soft hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}

function DishRow({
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
  const { canEdit, userId, mode, rsvps } = usePotluck();
  // Show the owner's current name, so renaming yourself updates your dishes too.
  const who = rsvps.find((r) => r.user_id === dish.user_id)?.name ?? dish.guest_name;
  const mine = dish.user_id === userId;
  const editable = canEdit(dish);
  const sample = mode === 'demo' && dish.user_id.startsWith(SAMPLE_PREFIX);

  return (
    <li className="rise py-6">
      <p className="font-display text-[1.6rem] leading-[1.1] break-words text-ink">{dish.dish_name}</p>
      <p className="mt-1.5 text-[0.9375rem] text-ink-soft">
        <span className="font-display text-[1.1rem] italic">brought by</span> {who}
        {mine && <span className="text-brass"> (you)</span>}
        {sample && <span className="text-ink-faint"> · sample</span>}
      </p>
      {dish.notes && <p className="mt-2.5 text-[0.9375rem] leading-relaxed break-words text-ink-soft">{dish.notes}</p>}
      <p className="mt-2 flex flex-wrap items-center gap-x-5 text-[0.8125rem]">
        <button type="button" onClick={() => onSimilar(dish)} className="min-h-11 text-ink-soft underline decoration-rule underline-offset-4 hover:text-wine">
          Bring something similar
        </button>
        {editable && (
          <>
            <button type="button" onClick={() => onEdit(dish)} className="min-h-11 text-ink-soft underline decoration-rule underline-offset-4 hover:text-ink" aria-label={`Edit ${dish.dish_name}`}>
              Edit
            </button>
            <button type="button" onClick={() => onDelete(dish)} className="min-h-11 text-wine underline decoration-wine/30 underline-offset-4" aria-label={`Remove ${dish.dish_name}`}>
              Remove
            </button>
          </>
        )}
      </p>
    </li>
  );
}

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { CATEGORY_BY_ID } from '../lib/constants';
import { SAMPLE_PREFIX } from '../lib/demoBackend';
import type { Dish, Rsvp } from '../lib/types';
import { usePotluck } from '../state/potluck';
import { Button, Section, Sheet } from './ui';

/** Everyone who signed up, with how many dishes each has claimed. Tap a name to see their dishes. */
export function GuestList({
  onEdit,
  onEditDish,
  onJoin,
}: {
  onEdit: (r: Rsvp) => void;
  onEditDish: (d: Dish) => void;
  onJoin: () => void;
}) {
  const { rsvps, dishes, userId, mode, myRsvp, phase } = usePotluck();
  const [viewing, setViewing] = useState<Rsvp | null>(null);
  const guests = rsvps.filter((r) => r.status !== 'no');
  const dishCount = (uid: string) => dishes.filter((d) => d.user_id === uid).length;

  return (
    <Section
      id="guests"
      title="Guest list"
      aside={
        phase === 'ready' &&
        !myRsvp && (
          <Button variant="link" onClick={onJoin}>
            Count me in
          </Button>
        )
      }
    >
      {guests.length === 0 ? (
        <p className="font-display text-center text-[1.25rem] text-ink-soft italic">
          Nobody yet. The table is waiting.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3">
          {guests.map((r) => {
            const mine = r.user_id === userId;
            const sample = mode === 'demo' && r.user_id.startsWith(SAMPLE_PREFIX);
            const n = dishCount(r.user_id);
            const label = n === 0 ? 'no dish yet' : `${n} ${n === 1 ? 'dish' : 'dishes'}`;
            const row = (
              <>
                <span className="font-display block text-[1.35rem] leading-tight break-words text-ink transition-colors">
                  {r.name}
                  {mine && <span className="text-brass"> (you)</span>}
                </span>
                <span className={`mt-0.5 block text-[0.8125rem] ${n > 0 ? 'text-ink-soft' : 'text-ink-faint italic'}`}>
                  {label}
                  {sample && ' · sample'}
                </span>
              </>
            );
            return (
              <li key={r.id} className="text-center">
                <button
                  type="button"
                  onClick={() => setViewing(r)}
                  className="w-full rounded-sm py-1 hover:[&>span:first-child]:text-wine"
                  aria-label={`${r.name}, ${label}. See dishes`}
                >
                  {row}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <GuestDishes
        guest={viewing}
        onClose={() => setViewing(null)}
        onEdit={(r) => {
          setViewing(null);
          onEdit(r);
        }}
        onEditDish={(d) => {
          setViewing(null);
          onEditDish(d);
        }}
      />
    </Section>
  );
}

/** A guest's claimed dishes, opened from the guest list. */
function GuestDishes({
  guest,
  onClose,
  onEdit,
  onEditDish,
}: {
  guest: Rsvp | null;
  onClose: () => void;
  onEdit: (r: Rsvp) => void;
  onEditDish: (d: Dish) => void;
}) {
  const { dishes, userId, canEdit } = usePotluck();
  // Keep the last guest while the sheet animates closed.
  const [last, setLast] = useState<Rsvp | null>(guest);
  if (guest && guest !== last) setLast(guest);
  const g = guest ?? last;
  const theirs = g ? dishes.filter((d) => d.user_id === g.user_id) : [];
  const mine = g?.user_id === userId;

  // Portal so the sheet sits above the sticky dock, outside the section's stacking context.
  return createPortal(
    <Sheet open={!!guest} onClose={onClose} kicker={mine ? 'Your dishes' : 'Bringing'} title={g?.name ?? ''}>
      {theirs.length === 0 ? (
        <p className="font-display py-4 text-[1.25rem] text-ink-soft italic">
          {mine ? "You haven't claimed a dish yet." : 'Nothing claimed yet.'}
        </p>
      ) : (
        <ul className="space-y-6 pt-2">
          {theirs.map((d) => (
            <li key={d.id}>
              <p className="smallcaps text-brass">{CATEGORY_BY_ID[d.category].short}</p>
              <p className="font-display mt-1 text-[1.5rem] leading-[1.1] break-words text-ink">{d.dish_name}</p>
              {d.notes && <p className="mt-1.5 text-[0.9375rem] leading-relaxed break-words text-ink-soft">{d.notes}</p>}
              {canEdit(d) && (
                <button
                  type="button"
                  onClick={() => onEditDish(d)}
                  className="mt-1 min-h-11 text-[0.8125rem] text-ink-soft underline decoration-rule underline-offset-4 hover:text-ink"
                  aria-label={`Edit ${d.dish_name}`}
                >
                  Edit
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {g && canEdit(g) && (
        <Button variant="secondary" className="mt-8 w-full" onClick={() => onEdit(g)}>
          {mine ? 'Edit my details' : 'Edit details'}
        </Button>
      )}
    </Sheet>,
    document.body,
  );
}

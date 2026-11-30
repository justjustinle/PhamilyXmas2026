import { SAMPLE_PREFIX } from '../lib/demoBackend';
import type { Rsvp } from '../lib/types';
import { usePotluck } from '../state/potluck';
import { Button, Section } from './ui';

/** Everyone who signed up, with how many dishes each has claimed (dot leaders, like a place-card list). */
export function GuestList({ onEdit, onJoin }: { onEdit: (r: Rsvp) => void; onJoin: () => void }) {
  const { rsvps, dishes, userId, canEdit, mode, myRsvp, phase } = usePotluck();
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
                {canEdit(r) ? (
                  <button
                    type="button"
                    onClick={() => onEdit(r)}
                    className="w-full rounded-sm py-1 hover:[&>span:first-child]:text-wine"
                    aria-label={`${r.name}, ${label}. Edit`}
                  >
                    {row}
                  </button>
                ) : (
                  <div className="py-1">{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

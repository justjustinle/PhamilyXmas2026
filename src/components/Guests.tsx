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
      title="Who's signed up"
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
        <p className="font-display border-t border-rule pt-5 text-[1.25rem] text-ink-soft italic">
          Nobody yet. The table is waiting.
        </p>
      ) : (
        <ul className="border-t border-rule">
          {guests.map((r) => {
            const mine = r.user_id === userId;
            const sample = mode === 'demo' && r.user_id.startsWith(SAMPLE_PREFIX);
            const n = dishCount(r.user_id);
            const label = `${n} ${n === 1 ? 'dish' : 'dishes'}`;
            const row = (
              <>
                <span className="font-display text-[1.35rem] leading-tight text-ink">
                  {r.name}
                  {mine && <span className="text-brass"> (you)</span>}
                  {sample && <span className="text-[0.9rem] text-ink-faint"> · sample</span>}
                </span>
                <span className="leader" aria-hidden />
                <span className={`shrink-0 text-sm tabular-nums ${n > 0 ? 'text-ink' : 'text-ink-faint italic'}`}>{label}</span>
              </>
            );
            return (
              <li key={r.id} className="border-b border-rule/70">
                {canEdit(r) ? (
                  <button
                    type="button"
                    onClick={() => onEdit(r)}
                    className="flex min-h-14 w-full items-baseline gap-3 py-3 text-left transition-colors hover:[&>span:first-child]:text-wine"
                    aria-label={`${r.name}, ${label}. Edit`}
                  >
                    {row}
                  </button>
                ) : (
                  <div className="flex min-h-14 items-baseline gap-3 py-3">{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

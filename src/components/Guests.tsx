import { HeartHandshake, Pencil, ShieldAlert, Users } from 'lucide-react';
import { TAGS } from '../lib/constants';
import { SAMPLE_PREFIX } from '../lib/demoBackend';
import type { Rsvp } from '../lib/types';
import { usePotluck } from '../state/potluck';
import { Button, Card, SectionTitle } from './ui';

/** Everyone who signed up, with how many dishes each has claimed. */
export function GuestList({ onEdit, onJoin }: { onEdit: (r: Rsvp) => void; onJoin: () => void }) {
  const { rsvps, dishes, userId, canEdit, mode, myRsvp, phase } = usePotluck();
  const guests = rsvps.filter((r) => r.status !== 'no');
  const dishCount = (uid: string) => dishes.filter((d) => d.user_id === uid).length;

  return (
    <Card id="guests">
      <SectionTitle
        icon={<Users className="size-5" />}
        aside={
          phase === 'ready' &&
          !myRsvp && (
            <Button variant="gold" onClick={onJoin} className="!min-h-10 !px-3 text-sm">
              Count me in
            </Button>
          )
        }
      >
        Who's signed up
      </SectionTitle>
      {guests.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-pine-900/15 px-4 py-5 text-center text-pine-900/70 dark:border-white/15 dark:text-snow/70">
          Nobody yet. The table is waiting! 🎄
        </p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {guests.map((r) => {
            const mine = r.user_id === userId;
            const sample = mode === 'demo' && r.user_id.startsWith(SAMPLE_PREFIX);
            const editable = canEdit(r);
            const n = dishCount(r.user_id);
            const body = (
              <>
                <span className="min-w-0 flex-1 truncate text-left">
                  <span className="font-bold">{r.name}</span>
                  {mine && <span className="ml-1.5 text-[11px] font-extrabold text-candle-700 uppercase dark:text-candle-300">You</span>}
                  {sample && <span className="ml-1.5 text-[11px] font-extrabold text-pine-900/45 uppercase dark:text-snow/45">Sample</span>}
                  {r.dietary.trim() && (
                    <span className="ml-1.5 inline-block size-1.5 rounded-full bg-candle-500 align-middle" title="Has dietary needs" aria-label="has dietary needs" />
                  )}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm font-extrabold tabular-nums ${
                    n > 0
                      ? 'bg-pine-800 text-snow dark:bg-emerald-600'
                      : 'bg-pine-900/8 text-pine-900/55 dark:bg-white/10 dark:text-snow/55'
                  }`}
                >
                  {n} {n === 1 ? 'dish' : 'dishes'}
                </span>
                {editable && <Pencil className="size-3.5 shrink-0 opacity-45" aria-hidden />}
              </>
            );
            const cls = `card-in flex min-h-12 w-full items-center gap-2 rounded-2xl px-3.5 py-2 text-[15px] ring-1 transition ${
              mine
                ? 'bg-candle-500/15 ring-2 ring-candle-500/60 text-pine-900 dark:text-snow'
                : 'bg-white/80 ring-pine-900/10 text-pine-900 dark:bg-white/5 dark:ring-white/10 dark:text-snow'
            }`;
            return (
              <li key={r.id}>
                {editable ? (
                  <button
                    type="button"
                    className={`${cls} hover:bg-white dark:hover:bg-white/10`}
                    onClick={() => onEdit(r)}
                    aria-label={`${r.name}, ${n} ${n === 1 ? 'dish' : 'dishes'}. Edit`}
                  >
                    {body}
                  </button>
                ) : (
                  <span className={cls}>{body}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export function DietaryPanel({ onAdd }: { onAdd: () => void }) {
  const { rsvps, dishes } = usePotluck();
  const needs = rsvps.filter((r) => r.status !== 'no' && r.dietary.trim());
  const tagCounts = TAGS.map((t) => ({ ...t, n: dishes.filter((d) => d.tags.includes(t.id)).length }));
  const allergyWords = /allerg|anaphyla|epi ?pen|coeliac|celiac|severe/i;

  return (
    <Card id="dietary">
      <SectionTitle icon={<HeartHandshake className="size-5" />}>Dietary needs in the room</SectionTitle>
      {needs.length === 0 ? (
        <p className="text-pine-900/70 dark:text-snow/70">Nobody has mentioned any dietary needs yet.</p>
      ) : (
        <ul className="divide-y divide-pine-900/8 dark:divide-white/10">
          {needs.map((r) => {
            const serious = allergyWords.test(r.dietary);
            return (
              <li key={r.id} className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0">
                {serious ? (
                  <ShieldAlert className="mt-0.5 size-5 shrink-0 text-cranberry-700 dark:text-cranberry-300" aria-label="Allergy" />
                ) : (
                  <span className="mt-2 ml-1.5 size-2 shrink-0 rounded-full bg-candle-500" aria-hidden />
                )}
                <p className="min-w-0 text-[15px] text-pine-900 dark:text-snow">
                  <span className="font-bold">{r.name}</span>
                  <span className="text-pine-900/50 dark:text-snow/50"> · </span>
                  <span className={`break-words ${serious ? 'font-bold text-cranberry-700 dark:text-cranberry-300' : ''}`}>{r.dietary}</span>
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <button
        type="button"
        onClick={onAdd}
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-1 text-sm font-bold text-cranberry-700 hover:underline dark:text-candle-400"
      >
        + Add or change your dietary needs
      </button>
      <div className="mt-2 border-t border-pine-900/8 pt-3 dark:border-white/10">
        <p className="mb-2 text-xs font-bold tracking-wider text-pine-900/55 uppercase dark:text-snow/55">On the menu so far</p>
        <ul className="flex flex-wrap gap-1.5">
          {tagCounts.map((t) => (
            <li key={t.id} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${t.badge} ${t.n === 0 ? 'opacity-50' : ''}`}>
              <t.icon className="size-3" aria-hidden />
              {t.n} {t.label}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

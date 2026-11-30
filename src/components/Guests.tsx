import { HeartHandshake, Pencil, ShieldAlert, Users } from 'lucide-react';
import { STATUS_LABEL, TAGS } from '../lib/constants';
import { SAMPLE_PREFIX } from '../lib/demoBackend';
import type { Rsvp, RsvpStatus } from '../lib/types';
import { usePotluck } from '../state/potluck';
import { Button, Card, SectionTitle } from './ui';

const STATUS_STYLE: Record<RsvpStatus, { dot: string; emoji: string }> = {
  coming: { dot: 'bg-emerald-500', emoji: '🎉' },
  maybe: { dot: 'bg-candle-500', emoji: '🤔' },
  no: { dot: 'bg-cranberry-600', emoji: '😢' },
};

export function GuestList({ onEdit, onRsvp }: { onEdit: (r: Rsvp) => void; onRsvp: () => void }) {
  const { rsvps, userId, canEdit, mode, myRsvp } = usePotluck();

  return (
    <Card id="guests">
      <SectionTitle
        icon={<Users className="size-5" />}
        aside={
          !myRsvp && (
            <Button variant="gold" onClick={onRsvp} className="!min-h-10 !px-3 text-sm">
              RSVP
            </Button>
          )
        }
      >
        Who's coming
      </SectionTitle>
      {rsvps.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-pine-900/15 px-4 py-5 text-center text-pine-900/70 dark:border-white/15 dark:text-snow/70">
          No RSVPs yet. Be the first to say yes! 🎄
        </p>
      ) : (
        <div className="space-y-4">
          {(['coming', 'maybe', 'no'] as const).map((status) => {
            const list = rsvps.filter((r) => r.status === status);
            if (!list.length) return null;
            const heads = list.reduce((n, r) => n + 1 + r.extra_people, 0);
            return (
              <div key={status}>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold tracking-wider text-pine-900/70 uppercase dark:text-snow/70">
                  <span className={`size-2.5 rounded-full ${STATUS_STYLE[status].dot}`} aria-hidden />
                  {STATUS_LABEL[status]}
                  <span className="text-pine-900/40 dark:text-snow/40">{status === 'no' ? list.length : heads}</span>
                </h3>
                <ul className="flex flex-wrap gap-2">
                  {list.map((r) => {
                    const mine = r.user_id === userId;
                    const sample = mode === 'demo' && r.user_id.startsWith(SAMPLE_PREFIX);
                    const editable = canEdit(r);
                    const body = (
                      <>
                        <span aria-hidden>{STATUS_STYLE[status].emoji}</span>
                        <span className="font-bold">{r.name}</span>
                        {r.extra_people > 0 && (
                          <span className="rounded-full bg-pine-900/8 px-1.5 text-xs font-extrabold dark:bg-white/10">+{r.extra_people}</span>
                        )}
                        {mine && <span className="text-[11px] font-extrabold text-candle-700 uppercase dark:text-candle-300">You</span>}
                        {sample && <span className="text-[11px] font-extrabold text-pine-900/45 uppercase dark:text-snow/45">Sample</span>}
                        {editable && <Pencil className="size-3.5 opacity-50" aria-hidden />}
                      </>
                    );
                    const cls = `card-in inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-[15px] ring-1 transition ${
                      mine
                        ? 'bg-candle-500/15 ring-2 ring-candle-500/60 text-pine-900 dark:text-snow'
                        : 'bg-white/80 ring-pine-900/10 text-pine-900 dark:bg-white/5 dark:ring-white/10 dark:text-snow'
                    } ${status === 'no' ? 'opacity-70' : ''}`;
                    return (
                      <li key={r.id}>
                        {editable ? (
                          <button type="button" className={`${cls} hover:bg-white dark:hover:bg-white/10`} onClick={() => onEdit(r)} aria-label={`Edit RSVP for ${r.name}`}>
                            {body}
                          </button>
                        ) : (
                          <span className={cls}>{body}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export function DietaryPanel() {
  const { rsvps, dishes } = usePotluck();
  const needs = rsvps.filter((r) => r.status !== 'no' && r.dietary.trim());
  const tagCounts = TAGS.map((t) => ({ ...t, n: dishes.filter((d) => d.tags.includes(t.id)).length }));
  const allergyWords = /allerg|anaphyla|epi ?pen|coeliac|celiac|severe/i;

  return (
    <Card id="dietary">
      <SectionTitle icon={<HeartHandshake className="size-5" />}>Dietary needs in the room</SectionTitle>
      {needs.length === 0 ? (
        <p className="text-pine-900/70 dark:text-snow/70">
          Nobody has mentioned any dietary needs yet. Add yours when you RSVP so the cooks can plan.
        </p>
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
                  {r.extra_people > 0 && <span className="text-pine-900/55 dark:text-snow/55"> (+{r.extra_people})</span>}
                  <span className="text-pine-900/50 dark:text-snow/50"> · </span>
                  <span className={`break-words ${serious ? 'font-bold text-cranberry-700 dark:text-cranberry-300' : ''}`}>{r.dietary}</span>
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-4 border-t border-pine-900/8 pt-3 dark:border-white/10">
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

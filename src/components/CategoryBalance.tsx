import { ChartNoAxesColumn, Plus } from 'lucide-react';
import { CATEGORIES } from '../lib/constants';
import type { CategoryId } from '../lib/types';
import { categoryCounts, neediestCategory, targetsOf } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { Card, SectionTitle } from './ui';

export function CategoryBalance({ onClaim }: { onClaim: (c: CategoryId) => void }) {
  const { dishes, event } = usePotluck();
  const counts = categoryCounts(dishes);
  const targets = targetsOf(event);
  const neediest = neediestCategory(dishes, event);

  return (
    <Card>
      <SectionTitle icon={<ChartNoAxesColumn className="size-5" />}>What's on the table</SectionTitle>
      <ul className="space-y-3.5">
        {CATEGORIES.map((c) => {
          const n = counts[c.id];
          const t = targets[c.id];
          const pct = t > 0 ? Math.min(100, (n / t) * 100) : 100;
          const full = n >= t;
          const needy = neediest === c.id;
          return (
            <li key={c.id}>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="text-lg leading-none" aria-hidden>
                  {c.emoji}
                </span>
                <span className="min-w-0 flex-1 truncate font-bold text-pine-900 dark:text-snow">{c.label}</span>
                <span
                  className={`text-sm font-bold tabular-nums ${full ? 'text-pine-600 dark:text-emerald-300' : 'text-pine-900/60 dark:text-snow/60'}`}
                  aria-label={`${n} of ${t} claimed`}
                >
                  {n}/{t}
                  {full && ' ✓'}
                </span>
                <button
                  type="button"
                  onClick={() => onClaim(c.id)}
                  className="-my-2 -mr-2 grid size-11 place-items-center rounded-full text-cranberry-700 transition hover:bg-cranberry-700/10 dark:text-candle-400 dark:hover:bg-candle-400/10"
                  aria-label={`Claim a ${c.short.toLowerCase()} dish`}
                >
                  <Plus className="size-5" />
                </button>
              </div>
              <div
                className="h-3 overflow-hidden rounded-full bg-pine-900/8 ring-1 ring-pine-900/5 dark:bg-white/10 dark:ring-white/5"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={t}
                aria-valuenow={n}
                aria-label={c.label}
              >
                <div
                  className={`progress-fill h-full rounded-full ${
                    full
                      ? 'bg-gradient-to-r from-pine-600 to-emerald-500'
                      : 'bg-gradient-to-r from-cranberry-700 to-candle-500'
                  }`}
                  style={{ width: `${Math.max(pct, n > 0 ? 6 : 0)}%` }}
                />
              </div>
              {needy && (
                <button
                  type="button"
                  onClick={() => onClaim(c.id)}
                  className="needy-hint mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-candle-500/15 px-3 py-1 text-sm font-bold text-candle-800 ring-1 ring-candle-500/30 transition hover:bg-candle-500/25 dark:text-candle-300"
                >
                  <span aria-hidden>🕯️</span> We need more of these
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

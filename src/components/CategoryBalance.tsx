import { CATEGORIES } from '../lib/constants';
import type { CategoryId } from '../lib/types';
import { categoryCounts, neediestCategory, targetsOf } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { CourseIcon } from './Illustrations';
import { Section } from './ui';

/** Course-by-course balance: hairline bars, the neediest course gently called out. */
export function CategoryBalance({ onClaim }: { onClaim: (c: CategoryId) => void }) {
  const { dishes, event } = usePotluck();
  const counts = categoryCounts(dishes);
  const targets = targetsOf(event);
  const neediest = neediestCategory(dishes, event);

  return (
    <Section title="Menu">
      <ul className="divide-y divide-rule border-y border-rule">
        {CATEGORIES.map((c) => {
          const n = counts[c.id];
          const t = targets[c.id];
          const pct = t > 0 ? Math.min(100, (n / t) * 100) : 100;
          const needy = neediest === c.id;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onClaim(c.id)}
                className="group block w-full py-4 text-left"
                aria-label={`${c.label}: ${n} of ${t}. Claim a ${c.short.toLowerCase()} dish`}
              >
                <span className="flex items-baseline gap-3">
                  <span className="w-7 shrink-0 font-display text-[0.95rem] text-brass">{c.numeral}.</span>
                  <CourseIcon course={c.id} className="h-5 w-7 shrink-0 self-center" />
                  <span className="font-display min-w-0 flex-1 text-[1.35rem] leading-tight text-ink transition-colors group-hover:text-wine">
                    {c.label}
                  </span>
                  <span className="shrink-0 text-sm text-ink-soft tabular-nums">
                    {n} <span className="text-ink-faint">of</span> {t}
                  </span>
                </span>
                <span className="mt-3 ml-[4.75rem] block h-px bg-rule">
                  <span
                    className={`progress-fill block h-[2px] -translate-y-[0.5px] ${n >= t ? 'bg-pine' : 'bg-wine'}`}
                    style={{ width: `${pct}%` }}
                  />
                </span>
                {needy && (
                  <span className="font-display mt-2.5 ml-[4.75rem] block text-[1.05rem] text-wine italic">
                    We need more of these
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

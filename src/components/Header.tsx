import { CalendarHeart, Clock, MapPin, NotebookPen, UtensilsCrossed, Users } from 'lucide-react';
import { forwardRef } from 'react';
import { usePotluck } from '../state/potluck';
import { daysUntil, formatEventDate, headcount } from '../lib/util';
import { FairyLights } from './FairyLights';

export const Header = forwardRef<
  HTMLDivElement,
  { onClaim: () => void; onRsvp: () => void; guestName: string; onSwitchGuest: () => void }
>(
  function Header({ onClaim, onRsvp, guestName, onSwitchGuest }, ctaRef) {
    const { event, dishes, rsvps, myRsvp, connection, phase } = usePotluck();
    const { coming, maybe } = headcount(rsvps);
    const days = daysUntil(event.event_date);

    return (
      <header className="relative z-10 overflow-hidden rounded-b-[2rem] bg-gradient-to-b from-pine-900 via-pine-900 to-pine-800 px-4 pt-14 pb-6 text-snow shadow-xl shadow-pine-950/30 sm:px-8 sm:pb-8 dark:from-pine-950 dark:via-pine-950 dark:to-pine-900">
        <FairyLights />
        {/* warm candle glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-candle-500/15 blur-3xl"
        />
        <div className="relative mx-auto max-w-3xl">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs font-bold tracking-[0.14em] text-candle-300 uppercase">
            <span>
              {days > 1 ? `${days} sleeps to go` : days === 1 ? 'Tomorrow!' : days === 0 ? "It's today!" : 'Merry Christmas'}
            </span>
            <span className="flex items-center gap-1.5 font-semibold tracking-normal normal-case text-snow/70" title="Updates appear instantly">
              <span
                className={`size-2 rounded-full ${
                  connection === 'live'
                    ? 'bg-emerald-400 motion-safe:animate-pulse'
                    : connection === 'connecting'
                      ? 'bg-candle-400'
                      : 'bg-cranberry-400'
                }`}
              />
              {connection === 'live' ? 'Live' : connection === 'connecting' ? 'Connecting…' : 'Offline'}
            </span>
          </div>

          {guestName && (
            <p className="mb-1.5 flex flex-wrap items-baseline gap-x-2 text-[15px] text-snow/85">
              <span>
                Hi, <span className="font-bold text-snow">{guestName}</span> 👋
              </span>
              <button
                type="button"
                onClick={onSwitchGuest}
                className="-my-3 min-h-11 text-sm text-snow/55 underline underline-offset-2 hover:text-snow"
              >
                Not you?
              </button>
            </p>
          )}
          <h1 className="font-display text-[2rem] leading-[1.05] font-semibold text-balance sm:text-5xl">
            {event.title}
          </h1>

          <ul className="mt-4 flex flex-wrap gap-2 text-sm">
            <li className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/10">
              <CalendarHeart className="size-4 text-candle-400" aria-hidden />
              {formatEventDate(event.event_date)}
            </li>
            <li className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/10">
              <Clock className="size-4 text-candle-400" aria-hidden />
              <span className="sr-only">Time:</span>
              {event.event_time || 'TBC'}
            </li>
            <li className="flex max-w-full items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/10">
              <MapPin className="size-4 shrink-0 text-candle-400" aria-hidden />
              <span className="sr-only">Venue:</span>
              <span className="truncate">{event.venue || 'TBC'}</span>
            </li>
          </ul>

          {event.host_note && (
            <p className="mt-4 flex gap-2.5 rounded-2xl bg-candle-500/12 px-3.5 py-3 text-[15px] leading-snug text-snow/95 ring-1 ring-candle-400/25">
              <NotebookPen className="mt-0.5 size-4 shrink-0 text-candle-400" aria-hidden />
              <span>
                <span className="font-bold text-candle-300">From the host: </span>
                {event.host_note}
              </span>
            </p>
          )}

          <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
            <Stat label="Coming" value={coming} icon={<Users className="size-4" aria-hidden />} loading={phase === 'loading'} />
            <Stat label="Maybe" value={maybe} loading={phase === 'loading'} />
            <Stat
              label="Dishes"
              value={dishes.length}
              icon={<UtensilsCrossed className="size-4" aria-hidden />}
              loading={phase === 'loading'}
            />
          </dl>

          <div ref={ctaRef} className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onClaim}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-cranberry-700 px-3 text-base font-extrabold text-white shadow-lg shadow-black/25 ring-1 ring-white/10 transition hover:bg-cranberry-600 focus-visible:ring-3 focus-visible:ring-candle-400 focus-visible:outline-none motion-safe:active:scale-[0.98]"
            >
              <UtensilsCrossed className="size-5" aria-hidden />
              Claim a dish
            </button>
            <button
              type="button"
              onClick={onRsvp}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-candle-500 px-3 text-base font-extrabold text-pine-950 shadow-lg shadow-black/25 transition hover:bg-candle-400 focus-visible:ring-3 focus-visible:ring-white focus-visible:outline-none motion-safe:active:scale-[0.98]"
            >
              <CalendarHeart className="size-5" aria-hidden />
              {myRsvp ? 'Update RSVP' : 'RSVP'}
            </button>
          </div>
        </div>
      </header>
    );
  },
);

function Stat({ label, value, icon, loading }: { label: string; value: number; icon?: React.ReactNode; loading: boolean }) {
  return (
    <div className="rounded-2xl bg-white/[0.07] px-2 py-2.5 ring-1 ring-white/10">
      <dt className="flex items-center justify-center gap-1 text-[11px] font-bold tracking-wider text-snow/70 uppercase">
        {icon}
        {label}
      </dt>
      <dd className="font-display mt-0.5 text-3xl leading-none font-semibold text-candle-300 tabular-nums">
        {loading ? '–' : <span key={value} className="count-pop inline-block">{value}</span>}
      </dd>
    </div>
  );
}

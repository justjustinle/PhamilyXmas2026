import { ArrowRight, CalendarHeart } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { LIMITS } from '../lib/constants';
import { formatEventDate } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { FairyLights } from './FairyLights';
import { Snow } from './Snow';

/** Big drifting snowflake glyphs layered over the canvas snow (pure CSS, decorative). */
const FLAKES = Array.from({ length: 14 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 12 + ((i * 7) % 16),
  duration: 11 + ((i * 5) % 9),
  delay: -((i * 3.7) % 14),
  drift: i % 2 ? 24 : -24,
  opacity: 0.35 + ((i * 13) % 40) / 100,
}));

/** First-visit welcome: just a name. Identity is the anonymous session underneath. */
export function Welcome({ onDone }: { onDone: (name: string) => void }) {
  const { event } = usePotluck();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, ' ');
    if (!n) return setError('Pop your name in so everyone knows who you are.');
    if (n.length > LIMITS.name) return setError(`Keep it under ${LIMITS.name} characters.`);
    onDone(n);
  }

  return (
    <div className="welcome fixed inset-0 z-20 overflow-y-auto bg-gradient-to-b from-pine-950 via-pine-900 to-pine-800 text-snow">
      <FairyLights />
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* candle glow */}
        <div className="welcome-glow absolute -bottom-40 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-candle-500/25 blur-3xl" />
        {FLAKES.map((f, i) => (
          <span
            key={i}
            className="welcome-flake absolute top-0 select-none"
            style={
              {
                left: `${f.left}%`,
                fontSize: `${f.size}px`,
                opacity: f.opacity,
                animationDuration: `${f.duration}s`,
                animationDelay: `${f.delay}s`,
                '--drift': `${f.drift}px`,
              } as React.CSSProperties
            }
          >
            ❄
          </span>
        ))}
        {/* soft snowdrift along the bottom */}
        <svg className="absolute inset-x-0 bottom-0 h-24 w-full" viewBox="0 0 400 60" preserveAspectRatio="none">
          <path d="M0 40 Q 50 18 100 34 T 200 30 T 300 36 T 400 26 V60 H0 Z" fill="#fffdf8" opacity="0.10" />
          <path d="M0 50 Q 60 34 130 46 T 260 44 T 400 40 V60 H0 Z" fill="#fffdf8" opacity="0.16" />
        </svg>
      </div>

      <Snow />
      <main className="relative flex min-h-full flex-col items-center justify-center px-5 pt-20 pb-28">
        <div className="w-full max-w-sm text-center">
          <div className="welcome-rise mb-5 text-6xl" style={{ animationDelay: '0ms' }} aria-hidden>
            <span className="welcome-bob inline-block">🎄</span>
          </div>
          <h1
            className="welcome-rise font-display text-6xl leading-none font-semibold text-candle-300 drop-shadow-[0_2px_20px_rgba(245,158,11,0.35)]"
            style={{ animationDelay: '120ms' }}
          >
            Welcome!
          </h1>
          <p className="welcome-rise font-display mt-4 text-2xl leading-tight text-balance" style={{ animationDelay: '240ms' }}>
            {event.title}
          </p>
          <p
            className="welcome-rise mt-2 inline-flex items-center gap-1.5 text-[15px] font-semibold text-snow/75"
            style={{ animationDelay: '320ms' }}
          >
            <CalendarHeart className="size-4 text-candle-400" aria-hidden />
            {formatEventDate(event.event_date)}
          </p>

          <form
            onSubmit={submit}
            noValidate
            className="welcome-rise frost-dark mt-8 rounded-3xl p-5 text-left"
            style={{ animationDelay: '440ms' }}
          >
            <label htmlFor="welcome-name" className="mb-2 block text-base font-bold">
              What should we call you?
            </label>
            <input
              id="welcome-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              maxLength={LIMITS.name}
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint="go"
              placeholder="e.g. Auntie Mai"
              aria-invalid={!!error}
              aria-describedby={error ? 'welcome-error' : 'welcome-hint'}
              className="block min-h-12 w-full rounded-xl border border-white/20 bg-white/95 px-4 text-base text-pine-900 placeholder:text-pine-900/40 shadow-inner focus:border-candle-400 focus:ring-3 focus:ring-candle-400/40 focus:outline-none"
            />
            {error ? (
              <p id="welcome-error" role="alert" className="mt-2 text-sm font-semibold text-cranberry-300">
                {error}
              </p>
            ) : (
              <p id="welcome-hint" className="mt-2 text-sm text-snow/65">
                No password, no sign-up. Just your name, so the family knows who's bringing what.
              </p>
            )}
            <button
              type="submit"
              className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-cranberry-700 px-4 text-base font-extrabold text-white shadow-lg shadow-black/30 ring-1 ring-white/10 transition hover:bg-cranberry-600 focus-visible:ring-3 focus-visible:ring-candle-400 focus-visible:outline-none motion-safe:active:scale-[0.98]"
            >
              Join the feast <ArrowRight className="size-5" aria-hidden />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LIMITS } from '../lib/constants';
import { prefersReducedMotion } from '../lib/motion';
import { formatEventDate } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { GiftBox } from './Gift';
import { Feast } from './Illustrations';
import { GoldFlecks } from './Ornaments';
import { Button, inputClass } from './ui';

type Stage = 'wrapped' | 'opening' | 'open';
const OPEN_MS = 1750;

/**
 * First-visit welcome. It starts as a wrapped gift; tapping it unties the
 * ribbon, lifts the lid and the invitation card rises out of the box.
 * "Skip" (or reduced motion) goes straight to the card.
 */
export function Welcome({ onDone }: { onDone: (name: string) => void }) {
  const { event } = usePotluck();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [stage, setStage] = useState<Stage>(() => (prefersReducedMotion() ? 'open' : 'wrapped'));
  const timer = useRef<number | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function unwrap() {
    if (stage !== 'wrapped') return;
    setStage('opening');
    timer.current = window.setTimeout(() => setStage('open'), OPEN_MS);
  }

  function skip() {
    window.clearTimeout(timer.current);
    setStage('open');
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, ' ');
    if (!n) return setError('Please tell us your name.');
    if (n.length > LIMITS.name) return setError(`Keep it under ${LIMITS.name} characters.`);
    onDone(n);
  }

  const cardClass = stage === 'wrapped' ? 'reveal-wait' : stage === 'opening' ? 'reveal-in' : '';

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-paper text-ink">
      <GoldFlecks />

      {stage !== 'open' && (
        <button
          type="button"
          onClick={skip}
          className="fixed top-4 right-5 z-30 min-h-11 text-[0.8125rem] text-ink-faint underline decoration-rule underline-offset-4 transition-colors hover:text-ink"
        >
          Skip
        </button>
      )}

      <main className="relative flex min-h-full flex-col items-center justify-center px-7 py-16">
        {stage !== 'open' && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-7">
            <p className={`gift-hint smallcaps text-brass ${stage === 'opening' ? 'is-hidden' : ''}`}>You're invited</p>
            <button
              type="button"
              onClick={unwrap}
              disabled={stage !== 'wrapped'}
              className="gift-button pointer-events-auto mt-8 cursor-pointer rounded-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-8 focus-visible:outline-brass disabled:cursor-default"
              aria-label="Unwrap your invitation"
            >
              <GiftBox opening={stage === 'opening'} />
            </button>
            <p
              className={`gift-hint font-display mt-8 text-[1.35rem] text-ink-soft italic ${stage === 'opening' ? 'is-hidden' : ''}`}
              aria-hidden
            >
              Tap to unwrap
            </p>
          </div>
        )}

        <div
          className={`w-full max-w-[22rem] text-center ${cardClass}`}
          inert={stage === 'wrapped'}
          aria-hidden={stage === 'wrapped'}
        >
          <p className="smallcaps text-brass">Christmas Day · {formatEventDate(event.event_date).replace(/ \d{4}$/, '')}</p>

          <Feast className="mx-auto mt-7 w-full max-w-[19rem]" />

          <h1 className="font-display mt-6 text-[4.25rem] leading-[0.9] font-medium tracking-[-0.01em]">Welcome</h1>
          <p className="font-display mt-3 text-[1.55rem] leading-snug text-balance text-ink-soft italic">
            to the {event.title.replace(/^the\s+/i, '')}
          </p>

          <form onSubmit={submit} noValidate className="mt-14 text-left">
            <label htmlFor="welcome-name" className="smallcaps text-ink-soft">
              What's your name?
            </label>
            <input
              ref={inputRef}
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
              placeholder="E.g. Vivien"
              aria-invalid={!!error}
              aria-describedby={error ? 'welcome-error' : undefined}
              className={`${inputClass} font-display mt-1 !text-[1.6rem]`}
            />
            {error && (
              <p id="welcome-error" role="alert" className="mt-3 text-sm text-wine">
                {error}
              </p>
            )}
            <Button type="submit" arrow className="mt-10 w-full">
              Join the feast
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}

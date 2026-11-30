import { useState, type FormEvent } from 'react';
import { LIMITS } from '../lib/constants';
import { formatEventDate } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { CandleGarland, GoldFlecks } from './Ornaments';
import { Button, inputClass } from './ui';

/** First-visit welcome: an invitation card asking only for a name. */
export function Welcome({ onDone }: { onDone: (name: string) => void }) {
  const { event } = usePotluck();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, ' ');
    if (!n) return setError('Please tell us your name.');
    if (n.length > LIMITS.name) return setError(`Keep it under ${LIMITS.name} characters.`);
    onDone(n);
  }

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-paper text-ink">
      <GoldFlecks />
      <main className="relative flex min-h-full flex-col items-center justify-center px-7 py-16">
        <div className="w-full max-w-[22rem] text-center">
          <p className="rise smallcaps text-brass" style={{ animationDelay: '0ms' }}>
            Christmas Day · {formatEventDate(event.event_date).replace(/ \d{4}$/, '')}
          </p>

          <CandleGarland className="rise mx-auto mt-8 w-56" />

          <h1
            className="rise font-display mt-6 text-[4.25rem] leading-[0.9] font-medium tracking-[-0.01em]"
            style={{ animationDelay: '120ms' }}
          >
            Welcome
          </h1>
          <p className="rise font-display mt-3 text-[1.55rem] leading-snug text-balance text-ink-soft italic" style={{ animationDelay: '220ms' }}>
            to the {event.title.replace(/^the\s+/i, '')}
          </p>

          <form onSubmit={submit} noValidate className="rise mt-14 text-left" style={{ animationDelay: '360ms' }}>
            <label htmlFor="welcome-name" className="smallcaps text-ink-soft">
              What's your name?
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
              placeholder="E.g. Vivien"
              aria-invalid={!!error}
              aria-describedby={error ? 'welcome-error' : 'welcome-note'}
              className={`${inputClass} font-display mt-1 !text-[1.6rem]`}
            />
            {error ? (
              <p id="welcome-error" role="alert" className="mt-3 text-sm text-wine">
                {error}
              </p>
            ) : (
              event.host_note && (
                <p id="welcome-note" className="mt-3 text-sm leading-relaxed text-ink-soft">
                  {event.host_note}
                </p>
              )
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

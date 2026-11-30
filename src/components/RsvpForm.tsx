import { CalendarHeart, Check, Minus, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { LIMITS } from '../lib/constants';
import { celebrate } from '../lib/motion';
import type { Rsvp, RsvpStatus } from '../lib/types';
import { KEYS, store } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { Button, Field, Sheet, inputClass } from './ui';

const OPTIONS: { id: RsvpStatus; label: string; emoji: string; on: string }[] = [
  { id: 'coming', label: 'Coming', emoji: '🎉', on: 'bg-pine-800 text-snow ring-pine-800 dark:bg-emerald-600 dark:ring-emerald-600' },
  { id: 'maybe', label: 'Maybe', emoji: '🤔', on: 'bg-candle-500 text-pine-950 ring-candle-500' },
  { id: 'no', label: "Can't make it", emoji: '😢', on: 'bg-cranberry-700 text-white ring-cranberry-700' },
];

/** `target` is undefined when closed, null for "my RSVP", or a row when a host edits someone else's. */
export function RsvpForm({
  open,
  editing,
  onClose,
  onSaved,
  onDelete,
}: {
  open: boolean;
  editing: Rsvp | undefined;
  onClose: () => void;
  onSaved: (isNew: boolean) => void;
  onDelete: (r: Rsvp) => void;
}) {
  const { saveRsvp } = usePotluck();
  const [name, setName] = useState('');
  const [status, setStatus] = useState<RsvpStatus>('coming');
  const [extra, setExtra] = useState(0);
  const [dietary, setDietary] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setName(editing?.name ?? store.get(KEYS.name) ?? '');
    setStatus(editing?.status ?? 'coming');
    setExtra(editing?.extra_people ?? 0);
    setDietary(editing?.dietary ?? '');
  }, [open, editing]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, ' ');
    if (!n) return setError('Please add your name.');
    if (n.length > LIMITS.name) return setError(`Keep it under ${LIMITS.name} characters.`);
    const isNew = !editing;
    if (status !== 'no') celebrate();
    onClose();
    const ok = await saveRsvp(
      { name: n, status, extra_people: status === 'no' ? 0 : extra, dietary: dietary.trim().slice(0, LIMITS.dietary) },
      editing,
    );
    if (ok) onSaved(isNew);
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editing ? 'Update RSVP' : 'RSVP'}
      icon={<CalendarHeart className="size-5" />}
    >
      <form onSubmit={submit} noValidate>
        <Field label="Your name" htmlFor="rsvp-name" error={error} count={name.length} max={LIMITS.name}>
          <input
            id="rsvp-name"
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={LIMITS.name}
            autoComplete="given-name"
            placeholder="e.g. Uncle Tuan"
            aria-invalid={!!error}
          />
        </Field>

        <fieldset className="mb-4">
          <legend className="mb-1.5 text-sm font-bold text-pine-900 dark:text-snow">Can you make it?</legend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup">
            {OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={status === o.id}
                onClick={() => setStatus(o.id)}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-sm leading-tight font-bold ring-1 transition ${
                  status === o.id
                    ? o.on
                    : 'bg-white text-pine-900 ring-pine-900/15 hover:bg-pine-50 dark:bg-white/5 dark:text-snow dark:ring-white/15 dark:hover:bg-white/10'
                }`}
              >
                <span className="text-xl" aria-hidden>
                  {o.emoji}
                </span>
                {o.label}
              </button>
            ))}
          </div>
        </fieldset>

        {status !== 'no' && (
          <div className="mb-4">
            <p id="extra-label" className="mb-1.5 text-sm font-bold text-pine-900 dark:text-snow">
              Bringing anyone? <span className="font-normal text-pine-900/55 dark:text-snow/60">(partner, kids…)</span>
            </p>
            <div className="flex items-center gap-3" role="group" aria-labelledby="extra-label">
              <button
                type="button"
                onClick={() => setExtra((x) => Math.max(0, x - 1))}
                disabled={extra === 0}
                className="grid size-12 place-items-center rounded-full bg-white text-pine-900 ring-1 ring-pine-900/15 transition hover:bg-pine-50 disabled:opacity-40 dark:bg-white/5 dark:text-snow dark:ring-white/15"
                aria-label="One fewer"
              >
                <Minus className="size-5" />
              </button>
              <output aria-live="polite" className="font-display w-16 text-center text-3xl font-semibold text-pine-900 tabular-nums dark:text-snow">
                +{extra}
              </output>
              <button
                type="button"
                onClick={() => setExtra((x) => Math.min(6, x + 1))}
                disabled={extra === 6}
                className="grid size-12 place-items-center rounded-full bg-white text-pine-900 ring-1 ring-pine-900/15 transition hover:bg-pine-50 disabled:opacity-40 dark:bg-white/5 dark:text-snow dark:ring-white/15"
                aria-label="One more"
              >
                <Plus className="size-5" />
              </button>
              <span className="text-sm text-pine-900/60 dark:text-snow/60">
                {extra === 0 ? 'Just me' : `${extra + 1} people in total`}
              </span>
            </div>
          </div>
        )}

        <Field
          label="Dietary needs or allergies"
          hint="(optional, for your whole group)"
          htmlFor="rsvp-diet"
          count={dietary.length}
          max={LIMITS.dietary}
        >
          <input
            id="rsvp-diet"
            className={inputClass}
            value={dietary}
            onChange={(e) => setDietary(e.target.value)}
            maxLength={LIMITS.dietary}
            placeholder="e.g. Nut allergy, no pork"
          />
        </Field>

        <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          {editing ? (
            <Button
              variant="danger"
              onClick={() => {
                onClose();
                onDelete(editing);
              }}
            >
              <Trash2 className="size-4" aria-hidden /> Remove RSVP
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" variant="gold" className="w-full sm:w-auto">
            <Check className="size-5" aria-hidden />
            {editing ? 'Update RSVP' : 'Send RSVP'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

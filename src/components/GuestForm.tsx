import { Check, HeartHandshake, UserMinus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { LIMITS } from '../lib/constants';
import type { Rsvp } from '../lib/types';
import { KEYS, store } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { Button, Field, Sheet, inputClass } from './ui';

/**
 * Edit a guest's name and dietary needs. Signing up means you're coming, so
 * there's no status or +1 here. `editing` is the guest's row (their own, or
 * any row for a host); undefined creates the current guest's row.
 */
export function GuestForm({
  open,
  editing,
  onClose,
  onRemove,
}: {
  open: boolean;
  editing: Rsvp | undefined;
  onClose: () => void;
  onRemove: (r: Rsvp) => void;
}) {
  const { saveRsvp, userId } = usePotluck();
  const [name, setName] = useState('');
  const [dietary, setDietary] = useState('');
  const [error, setError] = useState('');
  const mine = !editing || editing.user_id === userId;

  useEffect(() => {
    if (!open) return;
    setError('');
    setName(editing?.name ?? store.get(KEYS.name) ?? '');
    setDietary(editing?.dietary ?? '');
  }, [open, editing]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, ' ');
    if (!n) return setError('Please add a name.');
    if (n.length > LIMITS.name) return setError(`Keep it under ${LIMITS.name} characters.`);
    onClose();
    if (mine) store.remove(KEYS.notComing);
    await saveRsvp(
      { name: n, status: 'coming', extra_people: 0, dietary: dietary.trim().slice(0, LIMITS.dietary) },
      editing,
    );
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={mine ? 'Your dietary needs' : `Edit ${editing?.name ?? 'guest'}`}
      icon={<HeartHandshake className="size-5" />}
    >
      <form onSubmit={submit} noValidate>
        <p className="mb-4 text-[15px] text-pine-900/75 dark:text-snow/75">
          {mine
            ? 'Let the cooks know about any allergies or foods you avoid, so there is something delicious for you.'
            : 'Hosts can fix names and dietary notes for anyone.'}
        </p>
        <Field label="Name" htmlFor="guest-name" error={error} count={name.length} max={LIMITS.name}>
          <input
            id="guest-name"
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={LIMITS.name}
            autoComplete="given-name"
            aria-invalid={!!error}
          />
        </Field>
        <Field
          label="Dietary needs or allergies"
          hint="(leave blank if none)"
          htmlFor="guest-diet"
          count={dietary.length}
          max={LIMITS.dietary}
        >
          <input
            id="guest-diet"
            className={inputClass}
            value={dietary}
            onChange={(e) => setDietary(e.target.value)}
            maxLength={LIMITS.dietary}
            placeholder="e.g. Nut allergy, no pork, vegetarian"
          />
        </Field>
        <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          {editing ? (
            <Button
              variant="danger"
              onClick={() => {
                onClose();
                onRemove(editing);
              }}
            >
              <UserMinus className="size-4" aria-hidden />
              {mine ? "I can't make it after all" : 'Remove from guest list'}
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" variant="gold" className="w-full sm:w-auto">
            <Check className="size-5" aria-hidden /> Save
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

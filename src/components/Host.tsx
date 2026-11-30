import { ClipboardCopy, Crown, KeyRound, LogOut, MessageCircle, Settings2, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { CATEGORIES, LIMITS } from '../lib/constants';
import type { CategoryId } from '../lib/types';
import { copyText, friendlyError, targetsOf, whatsappLink, whatsappSummary } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { useToast } from '../state/toasts';
import { Button, Field, Sheet, inputClass } from './ui';

export function HostBar({ onEditEvent, onTargets }: { onEditEvent: () => void; onTargets: () => void }) {
  const { event, dishes, rsvps, leaveHost } = usePotluck();
  const toast = useToast();
  const summary = () => whatsappSummary(event, dishes, rsvps);

  return (
    <section className="relative z-10 rounded-3xl bg-gradient-to-br from-candle-500/20 to-cranberry-700/10 p-4 ring-1 ring-candle-500/40 backdrop-blur-md sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <Crown className="size-5 text-candle-600 dark:text-candle-400" aria-hidden />
        <h2 className="font-display flex-1 text-lg font-semibold text-pine-900 dark:text-snow">Host mode</h2>
        <button
          type="button"
          onClick={async () => {
            await leaveHost().catch((e) => toast.error(friendlyError(e)));
            toast.info('You left host mode on this device.');
          }}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-bold text-pine-900/70 hover:bg-white/40 dark:text-snow/70 dark:hover:bg-white/10"
        >
          <LogOut className="size-4" aria-hidden /> Leave
        </button>
      </div>
      <p className="mb-3 text-sm text-pine-900/75 dark:text-snow/75">
        You can edit or remove any dish, guest or suggestion. Tap an entry's pencil to change it.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={onEditEvent}>
          <Settings2 className="size-4" aria-hidden /> Event details
        </Button>
        <Button variant="outline" onClick={onTargets}>
          <SlidersHorizontal className="size-4" aria-hidden /> Targets
        </Button>
        <Button
          variant="primary"
          onClick={async () => {
            const ok = await copyText(summary());
            if (ok) toast.success('Summary copied. Paste it into WhatsApp!');
            else toast.error("Couldn't copy. Try the WhatsApp button instead.");
          }}
        >
          <ClipboardCopy className="size-4" aria-hidden /> Copy summary
        </Button>
        <a
          href={whatsappLink(summary())}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1f8f4e] px-4 py-2 text-[15px] font-bold text-white shadow-md transition hover:bg-[#1a7a43]"
        >
          <MessageCircle className="size-4" aria-hidden /> Send summary
        </a>
      </div>
    </section>
  );
}

export function HostPinDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { verifyHostPin, mode } = usePotluck();
  const toast = useToast();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setPin('');
      setError('');
      setBusy(false);
    }
  }, [open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!pin.trim()) return setError('Enter the host PIN.');
    setBusy(true);
    setError('');
    try {
      const ok = await verifyHostPin(pin.trim());
      if (ok) {
        toast.success('Host mode unlocked. Merry Christmas, boss!');
        onClose();
      } else {
        setError("That PIN didn't match.");
      }
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Host access" icon={<KeyRound className="size-5" />}>
      <form onSubmit={submit} noValidate>
        <p className="mb-4 text-[15px] text-pine-900/75 dark:text-snow/75">
          Hosts can edit event details, adjust targets and tidy up any entry. The PIN is checked on the server.
        </p>
        {mode === 'demo' && (
          <p className="mb-4 rounded-xl bg-candle-500/15 px-3 py-2 text-sm font-semibold text-candle-900 ring-1 ring-candle-500/30 dark:text-candle-200">
            Demo mode: there's no server, so any 4–8 digit PIN unlocks host mode.
          </p>
        )}
        <Field label="Host PIN" htmlFor="host-pin" error={error}>
          <input
            id="host-pin"
            className={`${inputClass} tracking-[0.4em]`}
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            type="password"
            maxLength={32}
            autoFocus
          />
        </Field>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Checking…' : 'Unlock host mode'}
        </Button>
      </form>
    </Sheet>
  );
}

export function EventEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { event, updateEvent } = usePotluck();
  const toast = useToast();
  const [form, setForm] = useState({ title: '', event_time: '', venue: '', host_note: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm({ title: event.title, event_time: event.event_time, venue: event.venue, host_note: event.host_note });
      setError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const patch = {
      title: form.title.trim(),
      event_time: form.event_time.trim() || 'TBC',
      venue: form.venue.trim() || 'TBC',
      host_note: form.host_note.trim(),
    };
    if (!patch.title) return setError('The event needs a title.');
    onClose();
    if (await updateEvent(patch)) toast.success('Event details updated for everyone.');
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Sheet open={open} onClose={onClose} title="Event details" icon={<Settings2 className="size-5" />}>
      <form onSubmit={submit} noValidate>
        <Field label="Title" htmlFor="ev-title" error={error} count={form.title.length} max={LIMITS.title}>
          <input id="ev-title" className={inputClass} value={form.title} onChange={set('title')} maxLength={LIMITS.title} />
        </Field>
        <Field label="Time" htmlFor="ev-time" count={form.event_time.length} max={LIMITS.time}>
          <input id="ev-time" className={inputClass} value={form.event_time} onChange={set('event_time')} maxLength={LIMITS.time} placeholder="e.g. 5pm till late" />
        </Field>
        <Field label="Venue" htmlFor="ev-venue" count={form.venue.length} max={LIMITS.venue}>
          <input id="ev-venue" className={inputClass} value={form.venue} onChange={set('venue')} maxLength={LIMITS.venue} placeholder="e.g. Grandma's house, 12 Holly Lane" />
        </Field>
        <Field label="Note for guests" htmlFor="ev-note" count={form.host_note.length} max={LIMITS.hostNote}>
          <textarea id="ev-note" className={`${inputClass} min-h-24 resize-none`} value={form.host_note} onChange={set('host_note')} maxLength={LIMITS.hostNote} rows={3} />
        </Field>
        <Button type="submit" className="w-full">
          Save for everyone
        </Button>
      </form>
    </Sheet>
  );
}

export function TargetsEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { event, updateEvent } = usePotluck();
  const toast = useToast();
  const [targets, setTargets] = useState<Record<CategoryId, number>>(targetsOf(event));

  useEffect(() => {
    if (open) setTargets(targetsOf(event));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const bump = (id: CategoryId, d: number) =>
    setTargets((t) => ({ ...t, [id]: Math.max(0, Math.min(30, t[id] + d)) }));

  return (
    <Sheet open={open} onClose={onClose} title="Category targets" icon={<SlidersHorizontal className="size-5" />}>
      <p className="mb-4 text-[15px] text-pine-900/75 dark:text-snow/75">
        How many dishes you'd like in each course. Full courses still accept extras.
      </p>
      <ul className="mb-5 space-y-2">
        {CATEGORIES.map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-white/70 px-3 py-1.5 ring-1 ring-pine-900/8 dark:bg-white/5 dark:ring-white/10">
            <span aria-hidden>{c.emoji}</span>
            <span className="flex-1 font-bold text-pine-900 dark:text-snow">{c.label}</span>
            <button type="button" onClick={() => bump(c.id, -1)} className="grid size-11 place-items-center rounded-full text-xl font-bold text-pine-900 hover:bg-pine-900/5 dark:text-snow dark:hover:bg-white/10" aria-label={`Fewer ${c.short}`}>
              −
            </button>
            <output className="font-display w-7 text-center text-xl font-semibold text-pine-900 tabular-nums dark:text-snow">{targets[c.id]}</output>
            <button type="button" onClick={() => bump(c.id, 1)} className="grid size-11 place-items-center rounded-full text-xl font-bold text-pine-900 hover:bg-pine-900/5 dark:text-snow dark:hover:bg-white/10" aria-label={`More ${c.short}`}>
              +
            </button>
          </li>
        ))}
      </ul>
      <Button
        className="w-full"
        onClick={async () => {
          onClose();
          if (await updateEvent({ category_targets: targets })) toast.success('Targets updated.');
        }}
      >
        Save targets
      </Button>
    </Sheet>
  );
}

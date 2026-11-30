import { useEffect, useState } from 'react';
import { KEYS, copyText, editLink, friendlyError, store, whatsappLink } from '../lib/util';
import { usePotluck } from '../state/potluck';
import { useToast } from '../state/toasts';
import { Button, Sheet } from './ui';

/** "Save your edit link" — lets a guest regain edit rights on another phone. */
export function RecoveryDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { createRecoveryCode, event } = usePotluck();
  const toast = useToast();
  const [code, setCode] = useState<string | null>(store.get(KEYS.recoveryCode));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || code) return;
    let cancelled = false;
    setError('');
    createRecoveryCode()
      .then((c) => {
        if (cancelled) return;
        store.set(KEYS.recoveryCode, c);
        setCode(c);
      })
      .catch((e) => !cancelled && setError(friendlyError(e)));
    return () => {
      cancelled = true;
    };
  }, [open, code, createRecoveryCode]);

  const link = code ? editLink(code) : '';
  const message =
    `🔑 My private edit link for ${event.title}.\n` +
    `Open it on any phone to edit my dishes and details. Don't share it!\n${link}`;

  const close = () => {
    store.set(KEYS.recoveryDismissed, '1');
    onClose();
  };

  return (
    <Sheet open={open} onClose={close} kicker="Keep this safe" title="Your private edit link">
      <p className="font-display mb-6 text-[1.2rem] leading-snug text-ink-soft italic">
        Switching phones? This link brings your dishes with you.
      </p>
      {error ? (
        <p role="alert" className="mb-6 text-sm text-wine">
          {error}
        </p>
      ) : (
        <p className="mb-8 truncate border-b border-rule pb-2 font-mono text-xs text-ink-faint">{link || 'Preparing your link'}</p>
      )}
      <a
        href={link ? whatsappLink(message) : undefined}
        aria-disabled={!link}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => link && store.set(KEYS.recoveryDismissed, '1')}
        className={`flex min-h-12 w-full items-center justify-center rounded-sm bg-wine-btn px-6 text-[0.8125rem] font-semibold tracking-[0.06em] text-on-wine uppercase transition-colors hover:bg-wine-btn-hover ${link ? '' : 'pointer-events-none opacity-50'}`}
      >
        Send to myself on WhatsApp
      </a>
      <div className="mt-4 flex items-center justify-center gap-8">
        <Button
          variant="link"
          disabled={!link}
          onClick={async () => {
            if (await copyText(link)) toast.success('Link copied.');
          }}
        >
          Copy link
        </Button>
        <Button variant="link" onClick={close}>
          Maybe later
        </Button>
      </div>
    </Sheet>
  );
}

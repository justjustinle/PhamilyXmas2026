import { Copy, KeyRound, MessageCircle } from 'lucide-react';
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
    <Sheet open={open} onClose={close} title="Save your edit link" icon={<KeyRound className="size-5" />}>
      <p className="mb-3 text-[15px] text-pine-900/80 dark:text-snow/80">
        There's no login here, so this phone remembers that your entries are yours. If you switch phones or
        clear your browser, this private link gets your edit rights back.
      </p>
      <p className="mb-4 text-sm font-semibold text-pine-900/65 dark:text-snow/65">
        Tip: in WhatsApp, pick <span className="font-extrabold">"Message yourself"</span> (it's at the top of the chat list).
      </p>
      {error ? (
        <p role="alert" className="mb-4 text-sm font-semibold text-cranberry-700 dark:text-cranberry-300">
          {error}
        </p>
      ) : (
        <p className="mb-4 truncate rounded-xl bg-pine-900/5 px-3 py-2.5 font-mono text-xs text-pine-900/70 dark:bg-white/5 dark:text-snow/70">
          {link || 'Creating your link…'}
        </p>
      )}
      <div className="grid gap-2">
        <a
          href={link ? whatsappLink(message) : undefined}
          aria-disabled={!link}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => link && store.set(KEYS.recoveryDismissed, '1')}
          className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#1f8f4e] px-4 text-base font-extrabold text-white shadow-md transition hover:bg-[#1a7a43] ${link ? '' : 'pointer-events-none opacity-60'}`}
        >
          <MessageCircle className="size-5" aria-hidden /> Send to myself on WhatsApp
        </a>
        <Button
          variant="outline"
          disabled={!link}
          onClick={async () => {
            if (await copyText(link)) toast.success('Edit link copied. Keep it somewhere safe.');
          }}
        >
          <Copy className="size-4" aria-hidden /> Copy link
        </Button>
        <Button variant="ghost" onClick={close}>
          Maybe later
        </Button>
      </div>
    </Sheet>
  );
}

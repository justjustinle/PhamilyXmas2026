import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

/** Bottom sheet on phones, centred dialog on larger screens. */
export function Sheet({
  open,
  onClose,
  title,
  icon,
  children,
  printable,
  wide,
}: {
  printable?: boolean;
  wide?: boolean;
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
      if (e.key === 'Tab' && panel.current) {
        const els = panel.current.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])',
        );
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    // Focus the panel itself (not an input) so the phone keyboard doesn't pop up unasked.
    requestAnimationFrame(() => panel.current?.focus());
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className={`fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6 ${printable ? 'print-sheet' : ''}`}>
      <div className="fade-in absolute inset-0 bg-pine-950/60 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`sheet-in relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-snow shadow-2xl outline-none ring-1 ring-black/5 ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'} sm:rounded-3xl dark:bg-pine-900 dark:ring-white/10`}
      >
        <div className="sheet-head flex items-center gap-3 border-b border-pine-900/10 px-5 pt-4 pb-3 dark:border-white/10">
          <span className="mx-auto mb-1 block h-1 w-10 rounded-full bg-pine-900/15 sm:hidden dark:bg-white/20 absolute top-2 left-1/2 -translate-x-1/2" aria-hidden />
          {icon && <span className="text-cranberry-700 dark:text-candle-400">{icon}</span>}
          <h2 id={titleId} className="font-display flex-1 text-xl font-semibold text-pine-900 dark:text-snow">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 grid size-11 place-items-center rounded-full text-pine-900/60 transition hover:bg-pine-900/5 hover:text-pine-900 dark:text-snow/70 dark:hover:bg-white/10 dark:hover:text-snow"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="sheet-scroll overflow-y-auto overscroll-contain px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  count,
  max,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  error?: string;
  count?: number;
  max?: number;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="mb-4">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-sm font-bold text-pine-900 dark:text-snow">
          {label}
          {hint && <span className="ml-1 font-normal text-pine-900/55 dark:text-snow/60">{hint}</span>}
        </label>
        {max != null && count != null && count > max * 0.7 && (
          <span className={`text-xs tabular-nums ${count > max ? 'text-cranberry-700 dark:text-cranberry-300' : 'text-pine-900/50 dark:text-snow/50'}`}>
            {count}/{max}
          </span>
        )}
      </div>
      {children}
      {error && (
        <p role="alert" className="mt-1.5 text-sm font-semibold text-cranberry-700 dark:text-cranberry-300">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  'block w-full min-h-11 rounded-xl border border-pine-900/15 bg-white px-3.5 py-2.5 text-base text-pine-900 placeholder:text-pine-900/35 shadow-sm transition focus:border-candle-500 focus:outline-none focus:ring-3 focus:ring-candle-500/30 dark:border-white/15 dark:bg-pine-950/60 dark:text-snow dark:placeholder:text-snow/35';

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'gold' | 'ghost' | 'danger' | 'outline';
}) {
  const styles = {
    primary:
      'bg-cranberry-700 text-white shadow-md shadow-cranberry-900/20 hover:bg-cranberry-800 active:bg-cranberry-900',
    gold: 'bg-candle-500 text-pine-950 shadow-md shadow-candle-700/20 hover:bg-candle-400 active:bg-candle-600',
    ghost:
      'text-pine-900 hover:bg-pine-900/5 dark:text-snow dark:hover:bg-white/10',
    outline:
      'border border-pine-900/15 bg-white/70 text-pine-900 hover:bg-white dark:border-white/15 dark:bg-white/5 dark:text-snow dark:hover:bg-white/10',
    danger:
      'text-cranberry-700 hover:bg-cranberry-50 dark:text-cranberry-300 dark:hover:bg-cranberry-900/30',
  }[variant];
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-[15px] font-bold transition duration-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-candle-500/50 disabled:cursor-not-allowed disabled:opacity-60 motion-safe:active:scale-[0.98] ${styles} ${className}`}
    />
  );
}

export function Card({ className = '', children, id }: { className?: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className={`frost relative z-10 rounded-3xl p-4 sm:p-6 ${className}`}>
      {children}
    </section>
  );
}

export function SectionTitle({ icon, children, aside }: { icon: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-cranberry-700/10 text-cranberry-700 dark:bg-candle-500/15 dark:text-candle-400">
        {icon}
      </span>
      <h2 className="font-display flex-1 text-xl font-semibold text-pine-900 sm:text-2xl dark:text-snow">{children}</h2>
      {aside}
    </div>
  );
}

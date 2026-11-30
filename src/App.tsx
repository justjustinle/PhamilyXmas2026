import { FlaskConical, KeyRound, Lightbulb, Link2, RotateCcw, Share2, Trash2, UtensilsCrossed } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CategoryBalance } from './components/CategoryBalance';
import { DishForm, type DishFormTarget } from './components/DishForm';
import { DietaryPanel, GuestList } from './components/Guests';
import { Header } from './components/Header';
import { EventEditor, HostBar, HostPinDialog, TargetsEditor } from './components/Host';
import { MenuBoard } from './components/MenuBoard';
import { RecipeAssistant, RecipeHelperCard } from './components/RecipeAssistant';
import { RecoveryDialog } from './components/Recovery';
import { GuestForm } from './components/GuestForm';
import { IdeasBoard, SuggestForm } from './components/Ideas';
import { Snow } from './components/Snow';
import { Welcome } from './components/Welcome';
import { Button, Sheet } from './components/ui';
import type { CategoryId, Dish, Rsvp } from './lib/types';
import { KEYS, inviteMessage, store, whatsappLink } from './lib/util';
import { initialRecoveryCode, usePotluck } from './state/potluck';
import { celebrate } from './lib/motion';
import { useToast } from './state/toasts';

type Confirm = { kind: 'dish'; dish: Dish } | { kind: 'rsvp'; rsvp: Rsvp } | null;

export default function App() {
  const p = usePotluck();
  const toast = useToast();
  const [dishTarget, setDishTarget] = useState<DishFormTarget | null>(null);
  const [guestOpen, setGuestOpen] = useState(false);
  const [guestEditing, setGuestEditing] = useState<Rsvp | undefined>();
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [eventOpen, setEventOpen] = useState(false);
  const [targetsOpen, setTargetsOpen] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [recipeOpen, setRecipeOpen] = useState(false);
  const [recipeDish, setRecipeDish] = useState('');
  const [showDock, setShowDock] = useState(false);
  const ctaRef = useRef<HTMLDivElement>(null);
  // First visit on this phone (no saved name, not arriving via an edit link): show the welcome screen.
  const [guestName, setGuestName] = useState(() => store.get(KEYS.name) ?? '');
  const [welcomed, setWelcomed] = useState(() => !!guestName || !!initialRecoveryCode);

  // Show a sticky action dock once the header buttons scroll out of view.
  useEffect(() => {
    const el = ctaRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setShowDock(!e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [p.phase, welcomed]);

  const claim = (category?: CategoryId) => setDishTarget({ kind: 'new', category });
  const openMyDetails = () => {
    setGuestEditing(p.myRsvp);
    setGuestOpen(true);
  };
  const scrollToIdeas = () =>
    document.getElementById('ideas')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  /** After a guest's first dish, offer the recovery link once. */
  const afterSave = (isNew: boolean) => {
    if (isNew && !store.get(KEYS.recoveryDismissed)) setTimeout(() => setRecoveryOpen(true), 900);
  };

  // Signing up means coming: put this guest on the list once the data has loaded.
  const joining = useRef(false);
  const { phase, userId, myRsvp, saveRsvp } = p;
  useEffect(() => {
    if (!welcomed || phase !== 'ready' || !userId || joining.current) return;
    const name = store.get(KEYS.name);
    if (!name || store.get(KEYS.notComing)) return;
    if (myRsvp) {
      if (myRsvp.name !== name) {
        joining.current = true;
        void saveRsvp({ name, status: 'coming', extra_people: 0, dietary: myRsvp.dietary }, myRsvp).finally(() => {
          joining.current = false;
        });
      }
      return;
    }
    joining.current = true;
    void saveRsvp({ name, status: 'coming', extra_people: 0, dietary: '' }).then((ok) => {
      if (!ok) joining.current = false;
    });
  }, [welcomed, phase, userId, myRsvp, saveRsvp, guestName]);

  if (!welcomed) {
    return (
      <>
        <Welcome
          onDone={(name) => {
            store.set(KEYS.name, name);
            store.remove(KEYS.notComing);
            joining.current = false;
            setGuestName(name);
            setWelcomed(true);
            window.scrollTo(0, 0);
            celebrate();
            toast.success(`Lovely to have you, ${name}! 🎄`);
          }}
        />
      </>
    );
  }

  if (p.phase === 'error') {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="frost max-w-sm rounded-3xl p-6">
          <p className="font-display mb-2 text-2xl text-pine-900 dark:text-snow">The oven's not quite warm yet</p>
          <p className="mb-4 text-pine-900/70 dark:text-snow/70">{p.error}</p>
          <Button onClick={() => window.location.reload()}>Try again</Button>
        </div>
      </main>
    );
  }

  return (
    <>
      <Snow />
      {p.mode === 'demo' && (
        <div className="relative z-20 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-candle-500 px-4 py-2 text-center text-sm font-bold text-pine-950">
          <span className="inline-flex items-center gap-1.5">
            <FlaskConical className="size-4" aria-hidden /> Demo mode: sample data, saved only in this browser
          </span>
          {p.resetDemo && (
            <button
              type="button"
              onClick={() => {
                p.resetDemo!();
                toast.info('Sample data restored.');
              }}
              className="inline-flex min-h-8 items-center gap-1 rounded-full bg-pine-950/10 px-2.5 hover:bg-pine-950/20"
            >
              <RotateCcw className="size-3.5" aria-hidden /> Reset
            </button>
          )}
        </div>
      )}

      <Header
        ref={ctaRef}
        onClaim={() => claim()}
        onIdeas={scrollToIdeas}
        guestName={p.myRsvp?.name || guestName || store.get(KEYS.name) || ''}
        onSwitchGuest={() => {
          store.remove(KEYS.name);
          setGuestName('');
          setWelcomed(false);
        }}
      />

      <main className="relative z-10 mx-auto max-w-3xl space-y-4 px-3 pt-4 pb-28 sm:space-y-5 sm:px-6 sm:pt-6">
        {p.isHost && <HostBar onEditEvent={() => setEventOpen(true)} onTargets={() => setTargetsOpen(true)} />}
        {p.phase === 'loading' ? (
          <LoadingCards />
        ) : (
          <>
            <CategoryBalance onClaim={claim} />
            <GuestList
              onJoin={() => {
                store.remove(KEYS.notComing);
                joining.current = false;
                setGuestName(store.get(KEYS.name) ?? '');
                void saveRsvp({ name: store.get(KEYS.name) || 'Guest', status: 'coming', extra_people: 0, dietary: '' });
              }}
              onEdit={(r) => {
                setGuestEditing(r);
                setGuestOpen(true);
              }}
            />
            <IdeasBoard
              onSuggest={() => setSuggestOpen(true)}
              onPick={(i) =>
                setDishTarget({
                  kind: 'new',
                  fromIdea: true,
                  dishName: i.dishName,
                  category: i.category,
                  tags: i.tags,
                  notes: i.notes,
                  suggestionId: i.suggestionId,
                })
              }
            />
            <RecipeHelperCard
              onOpen={() => {
                setRecipeDish('');
                setRecipeOpen(true);
              }}
            />
            <MenuBoard
              onClaim={claim}
              onEdit={(dish) => setDishTarget({ kind: 'edit', dish })}
              onSimilar={(d) => setDishTarget({ kind: 'new', category: d.category, tags: d.tags, similarTo: d.dish_name })}
              onDelete={(dish) => setConfirm({ kind: 'dish', dish })}
            />
            <DietaryPanel onAdd={openMyDetails} />
          </>
        )}

        <footer className="relative z-10 pt-4 pb-2 text-center">
          <a
            href={whatsappLink(inviteMessage(p.event))}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-auto mb-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#1f8f4e] px-6 text-base font-extrabold text-white shadow-lg transition hover:bg-[#1a7a43]"
          >
            <Share2 className="size-5" aria-hidden /> Share to WhatsApp
          </a>
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm font-bold text-pine-900/65 dark:text-snow/65">
            {(p.myRsvp || p.dishes.some((d) => d.user_id === p.userId)) && (
              <button type="button" onClick={() => setRecoveryOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 hover:bg-pine-900/5 dark:hover:bg-white/10">
                <Link2 className="size-4" aria-hidden /> My edit link
              </button>
            )}
            {!p.isHost && (
              <button type="button" onClick={() => setPinOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 hover:bg-pine-900/5 dark:hover:bg-white/10">
                <KeyRound className="size-4" aria-hidden /> Host
              </button>
            )}
          </div>
          <p className="font-display mt-3 text-pine-900/55 italic dark:text-snow/50">Made with love for the Phamily 🎄</p>
        </footer>
      </main>

      {/* Sticky one-tap actions on phones once the header scrolls away */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 transition duration-300 sm:hidden ${
          showDock ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'
        }`}
        aria-hidden={!showDock}
      >
        <div className="frost mx-auto grid max-w-md grid-cols-2 gap-2 rounded-2xl p-2 shadow-2xl">
          <Button tabIndex={showDock ? 0 : -1} onClick={() => claim()}>
            <UtensilsCrossed className="size-4" aria-hidden /> Claim a dish
          </Button>
          <Button tabIndex={showDock ? 0 : -1} variant="gold" onClick={scrollToIdeas}>
            <Lightbulb className="size-4" aria-hidden /> Need an idea?
          </Button>
        </div>
      </div>

      <DishForm
        target={dishTarget}
        onClose={() => setDishTarget(null)}
        onSaved={(isNew) => {
          toast.success(isNew ? 'Dish claimed! Thank you 🎄' : 'Dish updated.');
          afterSave(isNew);
        }}
        onDelete={(dish) => setConfirm({ kind: 'dish', dish })}
        onRecipeHelp={(name) => {
          setRecipeDish(name);
          setRecipeOpen(true);
        }}
      />
      <RecipeAssistant
        open={recipeOpen}
        initialDish={recipeDish}
        onClose={() => setRecipeOpen(false)}
        onClaim={(c) => {
          setRecipeOpen(false);
          setDishTarget({ kind: 'new', fromRecipe: true, dishName: c.dishName, category: c.category, tags: c.tags, notes: c.notes });
        }}
      />
      <GuestForm
        open={guestOpen}
        editing={guestEditing}
        onClose={() => setGuestOpen(false)}
        onRemove={(rsvp) => setConfirm({ kind: 'rsvp', rsvp })}
      />
      <SuggestForm open={suggestOpen} onClose={() => setSuggestOpen(false)} />
      <HostPinDialog open={pinOpen} onClose={() => setPinOpen(false)} />
      <EventEditor open={eventOpen} onClose={() => setEventOpen(false)} />
      <TargetsEditor open={targetsOpen} onClose={() => setTargetsOpen(false)} />
      <RecoveryDialog open={recoveryOpen} onClose={() => setRecoveryOpen(false)} />

      <Sheet
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === 'rsvp' ? (confirm.rsvp.user_id === p.userId ? "Can't make it?" : 'Remove from guest list?') : 'Remove this dish?'}
        icon={<Trash2 className="size-5" />}
      >
        <p className="mb-5 text-[15px] text-pine-900/80 dark:text-snow/80">
          {confirm?.kind === 'dish' && (
            <>
              <strong>{confirm.dish.dish_name}</strong> from {confirm.dish.guest_name} will disappear from everyone's menu.
            </>
          )}
          {confirm?.kind === 'rsvp' && (
            <>
              {confirm.rsvp.user_id === p.userId ? (
                <>You'll be taken off the guest list. Your dishes stay on the menu unless you remove them too.</>
              ) : (
                <>
                  <strong>{confirm.rsvp.name}</strong> will be removed from the guest list.
                </>
              )}
            </>
          )}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => setConfirm(null)}>
            Keep it
          </Button>
          <Button
            onClick={async () => {
              const c = confirm;
              setConfirm(null);
              if (!c) return;
              const self = c.kind === 'rsvp' && c.rsvp.user_id === p.userId;
              if (self) store.set(KEYS.notComing, '1');
              const ok = c.kind === 'dish' ? await p.deleteDish(c.dish) : await p.deleteRsvp(c.rsvp);
              if (!ok && self) store.remove(KEYS.notComing);
              if (ok) toast.info('Removed.');
            }}
          >
            <Trash2 className="size-4" aria-hidden /> Remove
          </Button>
        </div>
      </Sheet>
    </>
  );
}

function LoadingCards() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      {[0, 1].map((i) => (
        <div key={i} className="frost rounded-3xl p-5">
          <div className="mb-4 h-6 w-48 animate-pulse rounded-full bg-pine-900/10 motion-reduce:animate-none dark:bg-white/10" />
          {[0, 1, 2].map((j) => (
            <div key={j} className="mb-3 h-3 animate-pulse rounded-full bg-pine-900/8 motion-reduce:animate-none dark:bg-white/10" />
          ))}
        </div>
      ))}
    </div>
  );
}

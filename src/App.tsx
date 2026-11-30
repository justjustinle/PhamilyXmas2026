import { useEffect, useRef, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { CategoryBalance } from './components/CategoryBalance';
import { DishForm, type DishFormTarget } from './components/DishForm';
import { GuestList } from './components/Guests';
import { Header } from './components/Header';
import { EventEditor, HostBar, HostPinDialog, TargetsEditor } from './components/Host';
import { RecipeAssistant, RecipeHelperCard } from './components/RecipeAssistant';
import { GuestForm } from './components/GuestForm';
import { IdeaGenerator } from './components/Ideas';
import { Welcome } from './components/Welcome';
import { Button, Sheet } from './components/ui';
import { Pudding, Santa, Turkey, Vignette } from './components/Illustrations';
import { Sprig } from './components/Ornaments';
import { LIMITS } from './lib/constants';
import type { CategoryId, Dish, Rsvp } from './lib/types';
import { KEYS, inviteMessage, store, whatsappLink } from './lib/util';
import { initialRecoveryCode, usePotluck } from './state/potluck';
import { celebrate } from './lib/motion';
import { useToast } from './state/toasts';

type Confirm = { kind: 'dish'; dish: Dish } | { kind: 'rsvp'; rsvp: Rsvp } | { kind: 'leave' } | null;

export default function App() {
  const p = usePotluck();
  const toast = useToast();
  const [dishTarget, setDishTarget] = useState<DishFormTarget | null>(null);
  const [guestOpen, setGuestOpen] = useState(false);
  const [guestEditing, setGuestEditing] = useState<Rsvp | undefined>();
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [eventOpen, setEventOpen] = useState(false);
  const [targetsOpen, setTargetsOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [recipeOpen, setRecipeOpen] = useState(false);
  const [recipeDish, setRecipeDish] = useState('');
  const [recipeAuto, setRecipeAuto] = useState(false);
  /** Course chosen before opening the recipe (claim form or idea), kept when claiming from it. */
  const [recipeCategory, setRecipeCategory] = useState<CategoryId | null>(null);
  const [showDock, setShowDock] = useState(false);
  const ctaRef = useRef<HTMLDivElement>(null);
  // First visit on this phone (no saved name, not arriving via an edit link): show the welcome screen.
  const [guestName, setGuestName] = useState(() => store.get(KEYS.name) ?? '');
  const [welcomed, setWelcomed] = useState(() => !!guestName || !!initialRecoveryCode);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (store.get(KEYS.theme) === 'dark' ? 'dark' : 'light'));

  // Light by default; the dark palette only applies after the welcome screen, when chosen.
  useEffect(() => {
    const active = welcomed ? theme : 'light';
    document.documentElement.dataset.theme = active;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', active === 'dark' ? '#17130F' : '#FAF7F2');
  }, [welcomed, theme]);
  const toggleTheme = () =>
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      store.set(KEYS.theme, next);
      return next;
    });

  // Show a sticky action dock once the header buttons scroll out of view.
  useEffect(() => {
    const el = ctaRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setShowDock(!e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [p.phase, welcomed]);

  const myDishes = p.dishes.filter((d) => d.user_id === p.userId);

  /** A different person on this phone (or someone who left): start a fresh identity, then ask their name. */
  const startFresh = () => {
    store.remove(KEYS.name);
    store.remove(KEYS.recoveryCode);
    store.remove(KEYS.notComing);
    setGuestName('');
    setWelcomed(false);
    void p.resetIdentity().catch(() => {});
  };

  /** Leave: take this guest's dishes and RSVP off the board, then forget them on this device. */
  const leave = async () => {
    store.set(KEYS.notComing, '1');
    for (const d of myDishes) if (!(await p.deleteDish(d))) return void toast.error("Couldn't remove everything. Try again.");
    if (p.myRsvp && !(await p.deleteRsvp(p.myRsvp))) return void toast.error("Couldn't remove everything. Try again.");
    startFresh();
    toast.info("You've left the dinner.");
  };

  const claim = (category?: CategoryId) => setDishTarget({ kind: 'new', category });

  // Signing up means coming. Once data has loaded:
  //  - if someone with this name is already on the list (another phone, or an old duplicate),
  //    this phone becomes that guest;
  //  - otherwise add this guest to the list.
  const joining = useRef(false);
  const { phase, userId, myRsvp, saveRsvp, rsvps, joinAs } = p;
  useEffect(() => {
    if (!welcomed || phase !== 'ready' || !userId || joining.current) return;
    const name = store.get(KEYS.name);
    if (!name || store.get(KEYS.notComing)) return;
    const norm = (x: string) => x.trim().replace(/\s+/g, ' ').toLowerCase();
    const canonical = [...rsvps]
      .sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id < b.id ? -1 : 1))
      .find((r) => norm(r.name) === norm(name));
    if (canonical && canonical.user_id !== userId) {
      joining.current = true;
      void joinAs(name)
        .catch(() => {})
        .finally(() => {
          joining.current = false;
        });
      return;
    }
    if (myRsvp) {
      if (myRsvp.name !== name) {
        store.set(KEYS.name, myRsvp.name);
        setGuestName(myRsvp.name);
      }
      return;
    }
    joining.current = true;
    void saveRsvp({ name, status: 'coming', extra_people: 0, dietary: '' }).then((ok) => {
      // On failure leave `joining` set: no retry loop this page load (the error toast already showed).
      if (ok) joining.current = false;
    });
  }, [welcomed, phase, userId, myRsvp, rsvps, saveRsvp, joinAs, guestName]);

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
            toast.success(`Lovely to have you, ${name}.`);
          }}
        />
      </>
    );
  }

  if (p.phase === 'error') {
    return (
      <main className="grid min-h-dvh place-items-center px-8 text-center">
        <div className="max-w-sm">
          <Sprig className="mx-auto h-6 w-20 text-pine" />
          <p className="font-display mt-6 text-[2rem] leading-tight text-ink">The oven isn't quite warm yet</p>
          <p className="mt-3 mb-8 text-[0.9375rem] text-ink-soft">{p.error}</p>
          <Button arrow onClick={() => window.location.reload()}>
            Try again
          </Button>
        </div>
      </main>
    );
  }

  return (
    <>
      {p.mode === 'demo' && (
        <p className="border-b border-rule px-6 py-2.5 text-center text-[0.8125rem] text-ink-soft">
          <span className="font-display text-[1rem] italic">Demo mode</span> · sample guests, saved in this browser only
          {p.resetDemo && (
            <>
              {' · '}
              <button
                type="button"
                onClick={() => {
                  p.resetDemo!();
                  toast.info('Sample data restored.');
                }}
                className="min-h-8 underline decoration-rule underline-offset-4 hover:text-wine"
              >
                reset
              </button>
            </>
          )}
        </p>
      )}

      <Header
        ref={ctaRef}
        onClaim={() => claim()}
        onIdeas={() => setGeneratorOpen(true)}
        theme={theme}
        onToggleTheme={toggleTheme}
        guestName={p.myRsvp?.name || guestName || store.get(KEYS.name) || ''}
        onSwitchGuest={startFresh}
      />

      <main className="relative z-10 mx-auto max-w-2xl px-6 pb-32">
        {p.isHost && <HostBar onEditEvent={() => setEventOpen(true)} onTargets={() => setTargetsOpen(true)} />}
        {p.phase === 'loading' ? (
          <p className="font-display py-24 text-center text-[1.4rem] text-ink-faint italic" aria-busy="true">
            Setting the table…
          </p>
        ) : (
          <div className="space-y-20 pt-14">
            <CategoryBalance
              onClaim={claim}
              onEdit={(dish) => setDishTarget({ kind: 'edit', dish })}
              onDelete={(dish) => setConfirm({ kind: 'dish', dish })}
            />
            <Vignette>
              <Turkey className="h-20 w-auto" />
            </Vignette>
            <GuestList
              onEditDish={(dish) => setDishTarget({ kind: 'edit', dish })}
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
            <Vignette>
              <Pudding className="h-20 w-auto" />
            </Vignette>
            <RecipeHelperCard
              onOpen={() => {
                setRecipeDish('');
                setRecipeCategory(null);
                setRecipeAuto(false);
                setRecipeOpen(true);
              }}
            />
          </div>
        )}

        <footer className="mt-24 text-center">
          <Vignette className="mx-auto max-w-sm">
            <Santa className="h-28 w-auto" />
          </Vignette>
          <Button
            variant="secondary"
            arrow
            className="mt-12"
            onClick={() => window.open(whatsappLink(inviteMessage(p.event)), '_blank', 'noopener')}
          >
            Share on WhatsApp
          </Button>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-8 text-[0.8125rem] text-ink-soft">
            {(p.myRsvp || myDishes.length > 0) && (
              <button type="button" onClick={() => setConfirm({ kind: 'leave' })} className="min-h-11 underline decoration-rule underline-offset-4 hover:text-wine">
                Leave
              </button>
            )}
            {!p.isHost && (
              <button type="button" onClick={() => setPinOpen(true)} className="min-h-11 underline decoration-rule underline-offset-4 hover:text-wine">
                Host
              </button>
            )}
          </div>
          <p className="font-display mt-10 text-[1.25rem] text-ink-faint italic">With love, the Phamily</p>
        </footer>
      </main>

      {/* Sticky one-tap actions on phones once the header scrolls away */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-paper/95 px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm transition duration-300 sm:hidden ${
          showDock ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'
        }`}
        aria-hidden={!showDock}
      >
        <div className="mx-auto flex max-w-md items-center gap-3">
          <Button tabIndex={showDock ? 0 : -1} arrow onClick={() => claim()} className="flex-1">
            Claim a dish
          </Button>
          <Button tabIndex={showDock ? 0 : -1} variant="secondary" onClick={() => setGeneratorOpen(true)} className="shrink-0 !px-4">
            <Lightbulb className="size-4" strokeWidth={1.75} aria-hidden />
            Ideas
          </Button>
        </div>
      </div>

      <DishForm
        target={dishTarget}
        onClose={() => setDishTarget(null)}
        onSaved={(isNew) => {
          toast.success(isNew ? 'Claimed. Thank you.' : 'Saved.');
        }}
        onDelete={(dish) => setConfirm({ kind: 'dish', dish })}
        onRecipeHelp={(name, category) => {
          setRecipeDish(name);
          setRecipeCategory(category);
          setRecipeAuto(true);
          setRecipeOpen(true);
        }}
      />
      <RecipeAssistant
        open={recipeOpen}
        initialDish={recipeDish}
        autoGenerate={recipeAuto}
        onClose={() => setRecipeOpen(false)}
        onClaim={async (c) => {
          // Claim straight from the recipe: no second form to fill in.
          setRecipeOpen(false);
          const ok = await p.saveDish({
            guest_name: (p.myRsvp?.name || store.get(KEYS.name) || 'A guest').slice(0, LIMITS.name),
            dish_name: c.dishName.slice(0, LIMITS.dish),
            category: recipeCategory ?? c.category,
            tags: c.tags,
            notes: c.notes.slice(0, LIMITS.notes),
          });
          if (ok) toast.success('Claimed. Thank you.');
        }}
      />
      <GuestForm
        open={guestOpen}
        editing={guestEditing}
        onClose={() => setGuestOpen(false)}
        onRemove={(rsvp) => setConfirm({ kind: 'rsvp', rsvp })}
      />
      <IdeaGenerator
        open={generatorOpen}
        onClose={() => setGeneratorOpen(false)}
        onPick={(i) => {
          setGeneratorOpen(false);
          setRecipeDish(i.dishName);
          setRecipeCategory(i.category);
          setRecipeAuto(true);
          setRecipeOpen(true);
        }}
      />
      <HostPinDialog open={pinOpen} onClose={() => setPinOpen(false)} />
      <EventEditor open={eventOpen} onClose={() => setEventOpen(false)} />
      <TargetsEditor open={targetsOpen} onClose={() => setTargetsOpen(false)} />

      <Sheet
        open={!!confirm}
        onClose={() => setConfirm(null)}
        kicker={confirm?.kind === 'dish' ? 'The menu' : 'The guest list'}
        title={
          confirm?.kind === 'leave'
            ? 'Leave the dinner?'
            : confirm?.kind === 'rsvp'
              ? confirm.rsvp.user_id === p.userId
                ? "Can't make it?"
                : 'Remove this guest?'
              : 'Remove this dish?'
        }
      >
        <p className="font-display mb-9 text-[1.25rem] leading-snug text-ink-soft italic">
          {confirm?.kind === 'dish' && <>{confirm.dish.dish_name} will come off everyone's menu.</>}
          {confirm?.kind === 'rsvp' &&
            (confirm.rsvp.user_id === p.userId
              ? "You'll be taken off the guest list. Your dishes stay on the menu."
              : `${confirm.rsvp.name} will come off the guest list.`)}
          {confirm?.kind === 'leave' &&
            (myDishes.length > 0
              ? `You'll come off the guest list, and your ${myDishes.length === 1 ? 'dish' : `${myDishes.length} dishes`} will be removed from the menu.`
              : "You'll come off the guest list.")}
        </p>
        <Button
          className="w-full"
          onClick={async () => {
            const c = confirm;
            setConfirm(null);
            if (!c) return;
            if (c.kind === 'leave') return void leave();
            const self = c.kind === 'rsvp' && c.rsvp.user_id === p.userId;
            if (self) store.set(KEYS.notComing, '1');
            const ok = c.kind === 'dish' ? await p.deleteDish(c.dish) : await p.deleteRsvp(c.rsvp);
            if (!ok && self) store.remove(KEYS.notComing);
            if (ok) toast.info('Removed.');
          }}
        >
          {confirm?.kind === 'leave' ? 'Leave' : 'Remove'}
        </Button>
        <div className="mt-3 text-center">
          <Button variant="link" onClick={() => setConfirm(null)}>
            {confirm?.kind === 'leave' ? 'Stay' : 'Keep it'}
          </Button>
        </div>
      </Sheet>
    </>
  );
}

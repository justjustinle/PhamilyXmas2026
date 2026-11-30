import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createBackend } from '../lib/backend';
import { DEFAULT_EVENT } from '../lib/constants';
import type {
  Backend,
  Connection,
  Dish,
  DishInput,
  DishSuggestion,
  SuggestionInput,
  EventDetails,
  EventPatch,
  RowChange,
  Rsvp,
  RsvpInput,
} from '../lib/types';
import { KEYS, friendlyError, removeById, store, upsertById, uuid } from '../lib/util';
import { useToast } from './toasts';

interface State {
  phase: 'loading' | 'ready' | 'error';
  error: string;
  userId: string;
  isHost: boolean;
  connection: Connection;
  event: EventDetails;
  dishes: Dish[];
  rsvps: Rsvp[];
  suggestions: DishSuggestion[];
}

export interface PotluckApi extends State {
  mode: Backend['mode'];
  myRsvp: Rsvp | undefined;
  canEdit(row: { user_id: string }): boolean;
  saveDish(input: DishInput, existing?: Dish): Promise<boolean>;
  deleteDish(dish: Dish): Promise<boolean>;
  saveRsvp(input: RsvpInput, existing?: Rsvp): Promise<boolean>;
  deleteRsvp(rsvp: Rsvp): Promise<boolean>;
  saveSuggestion(input: SuggestionInput): Promise<boolean>;
  deleteSuggestion(s: DishSuggestion): Promise<boolean>;
  updateEvent(patch: EventPatch): Promise<boolean>;
  verifyHostPin(pin: string): Promise<boolean>;
  leaveHost(): Promise<void>;
  createRecoveryCode(): Promise<string>;
  accessToken(): Promise<string | null>;
  /** Become the existing guest with this name, if there is one. */
  joinAs(name: string): Promise<void>;
  /** Fresh identity on this device ("Not you?"). */
  resetIdentity(): Promise<void>;
  resetDemo?: () => void;
}

const Ctx = createContext<PotluckApi | null>(null);

/** Read (and immediately strip) a #recover=CODE link, once per page load. */
export const initialRecoveryCode = (() => {
  const m = window.location.hash.match(/recover=([A-Za-z0-9]+)/);
  if (!m) return null;
  history.replaceState(null, '', window.location.pathname + window.location.search);
  return m[1];
})();

export function PotluckProvider({ children }: { children: ReactNode }) {
  const backend = useMemo(() => createBackend(), []);
  const toast = useToast();
  const [state, setState] = useState<State>({
    phase: 'loading',
    error: '',
    userId: '',
    isHost: false,
    connection: 'connecting',
    event: DEFAULT_EVENT,
    dishes: [],
    rsvps: [],
    suggestions: [],
  });
  const stateRef = useRef(state);
  stateRef.current = state;

  const refresh = useCallback(async () => {
    try {
      const snap = await backend.fetchAll();
      setState((s) => ({ ...s, ...snap, phase: 'ready' }));
    } catch {
      /* keep what we have; realtime/visibility will retry */
    }
  }, [backend]);

  const applyChange = useCallback((c: RowChange) => {
    setState((s) => {
      if (c.kind === 'delete') {
        if (c.table === 'dishes') return { ...s, dishes: removeById(s.dishes, c.id) };
        if (c.table === 'rsvps') return { ...s, rsvps: removeById(s.rsvps, c.id) };
        if (c.table === 'dish_suggestions')
          return {
            ...s,
            suggestions: removeById(s.suggestions, c.id),
            // mirror "on delete set null" locally
            dishes: s.dishes.map((d) => (d.suggestion_id === c.id ? { ...d, suggestion_id: null } : d)),
          };
        return s;
      }
      if (c.table === 'dishes') return { ...s, dishes: upsertById(s.dishes, c.row) };
      if (c.table === 'rsvps') return { ...s, rsvps: upsertById(s.rsvps, c.row) };
      if (c.table === 'dish_suggestions') return { ...s, suggestions: upsertById(s.suggestions, c.row) };
      return { ...s, event: { ...s.event, ...c.row } };
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => {};
    (async () => {
      try {
        let userId = await backend.init();
        if (cancelled) return;
        if (initialRecoveryCode) {
          try {
            const res = await backend.redeemRecoveryCode(initialRecoveryCode);
            const { name } = res;
            userId = res.userId;
            store.set(KEYS.recoveryCode, initialRecoveryCode);
            store.set(KEYS.recoveryDismissed, '1');
            if (name) store.set(KEYS.name, name);
            toast.success(name ? `Welcome back, ${name}! Your entries are editable here now.` : 'Edit link applied.');
          } catch (e) {
            toast.error(friendlyError(e));
          }
        }
        const [snap, isHost] = await Promise.all([backend.fetchAll(), backend.fetchIsHost()]);
        if (cancelled) return;
        setState((s) => ({ ...s, ...snap, userId, isHost, phase: 'ready' }));
        unsubscribe = backend.subscribe(applyChange, () => void refresh(), (connection) =>
          setState((s) => ({ ...s, connection })),
        );
      } catch (e) {
        if (!cancelled) setState((s) => ({ ...s, phase: 'error', error: friendlyError(e) }));
      }
    })();
    // Phones freeze background tabs (WhatsApp in-app browser especially): resync on return.
    const onVisible = () => {
      if (document.visibilityState === 'visible' && stateRef.current.phase === 'ready') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      cancelled = true;
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
    };
  }, [backend, applyChange, refresh, toast]);

  /** Apply locally first, write in the background, roll back with a friendly message on failure. */
  const optimistic = useCallback(
    async (apply: (s: State) => State, rollback: (s: State) => State, write: () => Promise<void>) => {
      setState(apply);
      try {
        await write();
        return true;
      } catch (e) {
        setState(rollback);
        toast.error(friendlyError(e));
        return false;
      }
    },
    [toast],
  );

  const api = useMemo<PotluckApi>(() => {
    const now = () => new Date().toISOString();
    const isMine = (row: { user_id: string }) => row.user_id === state.userId;
    return {
      ...state,
      mode: backend.mode,
      myRsvp: state.rsvps.find(isMine),
      canEdit: (row) => isMine(row) || state.isHost,

      saveDish(input, existing) {
        const row: Dish = existing
          ? { ...existing, ...input, updated_at: now() }
          : {
              id: uuid(),
              user_id: state.userId,
              ...input,
              suggestion_id: input.suggestion_id ?? null,
              created_at: now(),
              updated_at: now(),
            };
        return optimistic(
          (s) => ({ ...s, dishes: upsertById(s.dishes, row) }),
          (s) => ({ ...s, dishes: existing ? upsertById(s.dishes, existing) : removeById(s.dishes, row.id) }),
          () => backend.saveDish(row, !existing),
        );
      },

      deleteDish(dish) {
        return optimistic(
          (s) => ({ ...s, dishes: removeById(s.dishes, dish.id) }),
          (s) => ({ ...s, dishes: upsertById(s.dishes, dish) }),
          () => backend.deleteDish(dish.id),
        );
      },

      saveRsvp(input, existing) {
        const row: Rsvp = existing
          ? { ...existing, ...input, updated_at: now() }
          : { id: uuid(), user_id: state.userId, ...input, created_at: now(), updated_at: now() };
        if (!existing || isMine(existing)) store.set(KEYS.name, input.name);
        return optimistic(
          (s) => ({ ...s, rsvps: upsertById(s.rsvps, row) }),
          (s) => ({ ...s, rsvps: existing ? upsertById(s.rsvps, existing) : removeById(s.rsvps, row.id) }),
          () => backend.saveRsvp(row, !existing),
        );
      },

      saveSuggestion(input) {
        const row: DishSuggestion = { id: uuid(), user_id: state.userId, ...input, created_at: now() };
        return optimistic(
          (s) => ({ ...s, suggestions: upsertById(s.suggestions, row) }),
          (s) => ({ ...s, suggestions: removeById(s.suggestions, row.id) }),
          () => backend.saveSuggestion(row),
        );
      },

      deleteSuggestion(sug) {
        return optimistic(
          (s) => ({ ...s, suggestions: removeById(s.suggestions, sug.id) }),
          (s) => ({ ...s, suggestions: upsertById(s.suggestions, sug) }),
          () => backend.deleteSuggestion(sug.id),
        );
      },

      deleteRsvp(rsvp) {
        return optimistic(
          (s) => ({ ...s, rsvps: removeById(s.rsvps, rsvp.id) }),
          (s) => ({ ...s, rsvps: upsertById(s.rsvps, rsvp) }),
          () => backend.deleteRsvp(rsvp.id),
        );
      },

      updateEvent(patch) {
        const before = state.event;
        return optimistic(
          (s) => ({ ...s, event: { ...s.event, ...patch } }),
          (s) => ({ ...s, event: before }),
          () => backend.updateEvent(patch),
        );
      },

      async verifyHostPin(pin) {
        const ok = await backend.verifyHostPin(pin);
        if (ok) setState((s) => ({ ...s, isHost: true }));
        return ok;
      },

      async leaveHost() {
        await backend.leaveHost();
        setState((s) => ({ ...s, isHost: false }));
      },

      createRecoveryCode: () => backend.createRecoveryCode(),
      accessToken: () => backend.accessToken(),

      async joinAs(name) {
        const id = await backend.joinAs(name);
        const [snap, isHost] = await Promise.all([backend.fetchAll(), backend.fetchIsHost()]);
        setState((s) => ({ ...s, ...snap, userId: id, isHost }));
      },

      async resetIdentity() {
        const id = await backend.resetIdentity();
        setState((s) => ({ ...s, userId: id, isHost: false }));
      },

      resetDemo: backend.resetDemo
        ? () => {
            backend.resetDemo!();
            void refresh();
          }
        : undefined,
    };
  }, [state, backend, optimistic, refresh]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function usePotluck(): PotluckApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('usePotluck outside PotluckProvider');
  return ctx;
}

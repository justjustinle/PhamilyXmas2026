import { createClient } from '@supabase/supabase-js';
import type { Backend, Dish, DishSuggestion, EventDetails, Rsvp, RowChange } from './types';

function check(error: { message: string; code?: string } | null) {
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
}

/** PostgREST returns 200 with zero rows when RLS hides the row, so treat that as "not allowed". */
function requireRows(data: unknown[] | null) {
  if (!data || data.length === 0) throw new Error('NOT_ALLOWED');
}

export function createSupabaseBackend(url: string, anonKey: string): Backend {
  const sb = createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'phamily-auth' },
  });
  let initPromise: Promise<string> | null = null;
  let authUid = ''; // this browser's anonymous user
  let uid = ''; // the guest this browser acts as (may be linked to another device's guest)
  const whoami = async () => {
    const { data, error } = await sb.rpc('my_owner_uid');
    check(error);
    uid = String(data ?? authUid);
    return uid;
  };

  return {
    mode: 'live',

    init() {
      initPromise ??= (async () => {
        const { data } = await sb.auth.getSession();
        let session = data.session;
        if (!session) {
          const res = await sb.auth.signInAnonymously();
          check(res.error);
          session = res.data.session;
        }
        if (!session) throw new Error('Could not start a guest session.');
        authUid = session.user.id;
        return whoami();
      })().catch((e) => {
        initPromise = null;
        throw e;
      });
      return initPromise;
    },

    async accessToken() {
      const { data } = await sb.auth.getSession();
      return data.session?.access_token ?? null;
    },

    async fetchAll() {
      const [ev, dishes, rsvps, suggestions] = await Promise.all([
        sb.from('event_details').select('*').eq('id', 1).single(),
        sb.from('dishes').select('*').order('created_at'),
        sb.from('rsvps').select('*').order('created_at'),
        sb.from('dish_suggestions').select('*').order('created_at'),
      ]);
      check(ev.error);
      check(dishes.error);
      check(rsvps.error);
      check(suggestions.error);
      return {
        event: ev.data as EventDetails,
        dishes: (dishes.data ?? []) as Dish[],
        rsvps: (rsvps.data ?? []) as Rsvp[],
        suggestions: (suggestions.data ?? []) as DishSuggestion[],
      };
    },

    async fetchIsHost() {
      const { data, error } = await sb.rpc('is_host');
      check(error);
      return data === true;
    },

    subscribe(onChange, onResync, onConnection) {
      onConnection('connecting');
      const handle = (table: 'dishes' | 'rsvps' | 'event_details' | 'dish_suggestions') => (p: {
        eventType: string;
        new: Record<string, unknown>;
        old: Record<string, unknown>;
      }) => {
        if (p.eventType === 'DELETE') {
          const id = p.old?.id;
          if (id != null) onChange({ table, kind: 'delete', id: String(id) });
        } else {
          onChange({ table, kind: 'upsert', row: p.new } as unknown as RowChange);
        }
      };
      const channel = sb
        .channel('potluck-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'dishes' }, handle('dishes'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'rsvps' }, handle('rsvps'))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'dish_suggestions' },
          handle('dish_suggestions'),
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'event_details' },
          handle('event_details'),
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            onConnection('live');
            // Catch anything that changed while we were (re)connecting.
            onResync();
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            onConnection('offline');
          }
        });
      return () => {
        void sb.removeChannel(channel);
      };
    },

    async saveDish(d, isNew) {
      if (isNew) {
        const { error } = await sb.from('dishes').insert({
          id: d.id,
          user_id: d.user_id,
          guest_name: d.guest_name,
          dish_name: d.dish_name,
          category: d.category,
          tags: d.tags,
          notes: d.notes,
          suggestion_id: d.suggestion_id,
        });
        check(error);
      } else {
        const { data, error } = await sb
          .from('dishes')
          .update({
            guest_name: d.guest_name,
            dish_name: d.dish_name,
            category: d.category,
            tags: d.tags,
            notes: d.notes,
          })
          .eq('id', d.id)
          .select('id');
        check(error);
        requireRows(data);
      }
    },

    async deleteDish(id) {
      const { data, error } = await sb.from('dishes').delete().eq('id', id).select('id');
      check(error);
      requireRows(data);
    },

    async saveRsvp(r, isNew) {
      const fields = {
        name: r.name,
        status: r.status,
        extra_people: r.extra_people,
        dietary: r.dietary,
      };
      if (isNew) {
        const { error } = await sb.from('rsvps').insert({ id: r.id, user_id: r.user_id, ...fields });
        if (error?.code === '23505') {
          // Already RSVP'd from this identity (e.g. another tab): update instead.
          const res = await sb.from('rsvps').update(fields).eq('user_id', r.user_id).select('id');
          check(res.error);
          requireRows(res.data);
          return;
        }
        check(error);
      } else {
        const { data, error } = await sb.from('rsvps').update(fields).eq('id', r.id).select('id');
        check(error);
        requireRows(data);
      }
    },

    async saveSuggestion(s) {
      const { error } = await sb.from('dish_suggestions').insert({
        id: s.id,
        user_id: s.user_id,
        suggested_by: s.suggested_by,
        dish_name: s.dish_name,
        category: s.category,
        tags: s.tags,
        note: s.note,
      });
      check(error);
    },

    async deleteSuggestion(id) {
      const { data, error } = await sb.from('dish_suggestions').delete().eq('id', id).select('id');
      check(error);
      requireRows(data);
    },

    async deleteRsvp(id) {
      const { data, error } = await sb.from('rsvps').delete().eq('id', id).select('id');
      check(error);
      requireRows(data);
    },

    async updateEvent(patch) {
      const { data, error } = await sb.from('event_details').update(patch).eq('id', 1).select('id');
      check(error);
      requireRows(data);
    },

    async verifyHostPin(pin) {
      const { data, error } = await sb.rpc('verify_host_pin', { pin });
      check(error);
      return data === true;
    },

    async leaveHost() {
      const { error } = await sb.from('hosts').delete().in('user_id', [authUid, uid]);
      check(error);
    },

    async createRecoveryCode() {
      const { data, error } = await sb.rpc('create_recovery_code');
      check(error);
      return String(data);
    },

    async redeemRecoveryCode(code) {
      const { data, error } = await sb.rpc('redeem_recovery_code', { code });
      check(error);
      const res = (data ?? {}) as { name?: string | null };
      return { name: res.name ?? null, userId: await whoami() };
    },

    async joinAs(name) {
      const { data, error } = await sb.rpc('join_as_guest', { guest_name: name });
      check(error);
      uid = String(data ?? uid);
      return uid;
    },

    async resetIdentity() {
      await sb.auth.signOut({ scope: 'local' });
      const res = await sb.auth.signInAnonymously();
      check(res.error);
      if (!res.data.session) throw new Error('Could not start a guest session.');
      authUid = res.data.session.user.id;
      initPromise = Promise.resolve(authUid);
      return whoami();
    },
  };
}

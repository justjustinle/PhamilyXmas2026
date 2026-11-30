export type CategoryId = 'mains' | 'sides' | 'desserts' | 'drinks';

export type TagId =
  | 'vegetarian'
  | 'vegan'
  | 'gluten_free'
  | 'dairy_free'
  | 'contains_nuts'
  | 'contains_alcohol';

export type RsvpStatus = 'coming' | 'maybe' | 'no';

export interface Dish {
  id: string;
  user_id: string;
  guest_name: string;
  dish_name: string;
  category: CategoryId;
  tags: TagId[];
  notes: string;
  /** Set when the dish was claimed from a suggestion. */
  suggestion_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DishSuggestion {
  id: string;
  user_id: string;
  suggested_by: string;
  dish_name: string;
  category: CategoryId;
  tags: TagId[];
  note: string;
  created_at: string;
}

export interface Rsvp {
  id: string;
  user_id: string;
  name: string;
  status: RsvpStatus;
  extra_people: number;
  dietary: string;
  created_at: string;
  updated_at: string;
}

export interface EventDetails {
  id: number;
  title: string;
  event_date: string; // YYYY-MM-DD
  event_time: string;
  venue: string;
  host_note: string;
  category_targets: Record<CategoryId, number>;
  updated_at: string;
}

export type DishInput = Pick<Dish, 'guest_name' | 'dish_name' | 'category' | 'tags' | 'notes'> & {
  suggestion_id?: string | null;
};
export type SuggestionInput = Pick<DishSuggestion, 'suggested_by' | 'dish_name' | 'category' | 'tags' | 'note'>;
export type RsvpInput = Pick<Rsvp, 'name' | 'status' | 'extra_people' | 'dietary'>;
export type EventPatch = Partial<
  Pick<EventDetails, 'title' | 'event_time' | 'venue' | 'host_note' | 'category_targets'>
>;

export interface Snapshot {
  event: EventDetails;
  dishes: Dish[];
  rsvps: Rsvp[];
  suggestions: DishSuggestion[];
}

export type RowChange =
  | { table: 'dishes'; kind: 'upsert'; row: Dish }
  | { table: 'rsvps'; kind: 'upsert'; row: Rsvp }
  | { table: 'event_details'; kind: 'upsert'; row: EventDetails }
  | { table: 'dish_suggestions'; kind: 'upsert'; row: DishSuggestion }
  | { table: 'dishes' | 'rsvps' | 'event_details' | 'dish_suggestions'; kind: 'delete'; id: string };

export type Connection = 'connecting' | 'live' | 'offline';

/** Everything the UI needs from a data source. Implemented by Supabase and by Demo Mode. */
export interface Backend {
  mode: 'live' | 'demo';
  /** Signs in (anonymously) and resolves with this device's user id. */
  init(): Promise<string>;
  fetchAll(): Promise<Snapshot>;
  fetchIsHost(): Promise<boolean>;
  subscribe(
    onChange: (change: RowChange) => void,
    onResync: () => void,
    onConnection: (c: Connection) => void,
  ): () => void;
  saveDish(dish: Dish, isNew: boolean): Promise<void>;
  deleteDish(id: string): Promise<void>;
  saveRsvp(rsvp: Rsvp, isNew: boolean): Promise<void>;
  deleteRsvp(id: string): Promise<void>;
  saveSuggestion(s: DishSuggestion): Promise<void>;
  deleteSuggestion(id: string): Promise<void>;
  updateEvent(patch: EventPatch): Promise<void>;
  verifyHostPin(pin: string): Promise<boolean>;
  leaveHost(): Promise<void>;
  createRecoveryCode(): Promise<string>;
  redeemRecoveryCode(code: string): Promise<{ name: string | null; userId: string }>;
  /** Become the guest already on the list with this name (if any). Resolves with the guest id this device now acts as. */
  joinAs(name: string): Promise<string>;
  /** Start a fresh identity on this device ("Not you?"). Resolves with the new guest id. */
  resetIdentity(): Promise<string>;
  /** Session token for calling our own serverless functions (null in Demo Mode). */
  accessToken(): Promise<string | null>;
  /** Demo only: wipe local data and reseed. */
  resetDemo?(): void;
}

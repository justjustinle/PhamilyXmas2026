import type { LucideIcon } from 'lucide-react';
import {
  CakeSlice,
  Drumstick,
  Leaf,
  Martini,
  MilkOff,
  Nut,
  Salad,
  Soup,
  Sprout,
  WheatOff,
  Wine,
} from 'lucide-react';
import type { CategoryId, EventDetails, RsvpStatus, TagId } from './types';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  short: string;
  emoji: string;
  icon: LucideIcon;
  empty: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'starters',
    label: 'Nibbles & Starters',
    short: 'Starters',
    emoji: '🥟',
    icon: Soup,
    empty: 'No nibbles yet. Someone save us from hangry cousins.',
  },
  {
    id: 'mains',
    label: 'Mains',
    short: 'Mains',
    emoji: '🍗',
    icon: Drumstick,
    empty: 'No mains yet. The table needs a centrepiece.',
  },
  {
    id: 'sides',
    label: 'Sides & Salads',
    short: 'Sides',
    emoji: '🥗',
    icon: Salad,
    empty: 'No sides yet. Every roast needs a sidekick.',
  },
  {
    id: 'desserts',
    label: 'Desserts',
    short: 'Desserts',
    emoji: '🍰',
    icon: CakeSlice,
    empty: 'No desserts yet. Be the hero.',
  },
  {
    id: 'drinks',
    label: 'Drinks',
    short: 'Drinks',
    emoji: '🍷',
    icon: Wine,
    empty: 'No drinks yet. Somebody bring the cheer.',
  },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<
  CategoryId,
  CategoryMeta
>;

export interface TagMeta {
  id: TagId;
  label: string;
  icon: LucideIcon;
  /** Tailwind classes for the badge. */
  badge: string;
  warning?: boolean;
}

export const TAGS: TagMeta[] = [
  {
    id: 'vegetarian',
    label: 'Vegetarian',
    icon: Leaf,
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200',
  },
  {
    id: 'vegan',
    label: 'Vegan',
    icon: Sprout,
    badge: 'bg-lime-100 text-lime-800 dark:bg-lime-900/50 dark:text-lime-200',
  },
  {
    id: 'gluten_free',
    label: 'Gluten-Free',
    icon: WheatOff,
    badge: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200',
  },
  {
    id: 'dairy_free',
    label: 'Dairy-Free',
    icon: MilkOff,
    badge: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
  },
  {
    id: 'contains_nuts',
    label: 'Contains Nuts',
    icon: Nut,
    badge: 'bg-cranberry-700 text-white dark:bg-cranberry-600',
    warning: true,
  },
  {
    id: 'contains_alcohol',
    label: 'Contains Alcohol',
    icon: Martini,
    badge: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200',
  },
];

export const TAG_BY_ID = Object.fromEntries(TAGS.map((t) => [t.id, t])) as Record<TagId, TagMeta>;

export const STATUS_LABEL: Record<RsvpStatus, string> = {
  coming: 'Coming',
  maybe: 'Maybe',
  no: "Can't make it",
};

export const LIMITS = {
  name: 40,
  dish: 60,
  notes: 140,
  dietary: 140,
  title: 80,
  time: 60,
  venue: 120,
  hostNote: 280,
} as const;

export const DEFAULT_TARGETS: Record<CategoryId, number> = {
  starters: 3,
  mains: 3,
  sides: 4,
  desserts: 3,
  drinks: 3,
};

export const DEFAULT_EVENT: EventDetails = {
  id: 1,
  title: 'Phamily Christmas Dinner 2026',
  event_date: '2026-12-25',
  event_time: 'TBC',
  venue: 'TBC',
  host_note: 'Bring your dish ready to serve, plus a serving spoon.',
  category_targets: DEFAULT_TARGETS,
  updated_at: new Date(0).toISOString(),
};

export const LISTING_EXPIRY_HOURS = 48;
export const LISTING_EXPIRY_MS = LISTING_EXPIRY_HOURS * 60 * 60 * 1000;

export const MAX_LISTING_PHOTOS = 5;
export const MAX_LISTINGS_FREE_TIER = 5;

export const DEFAULT_RADIUS_METERS = 5000;
export const MIN_RADIUS_METERS = 1000;
export const MAX_RADIUS_METERS = 20000;

export const FEATURED_LISTINGS_PER_CATEGORY = 6;

export const FISH_CATEGORIES = [
  { id: 1, slug: 'aquarium', label: 'Aquarium Fish', emoji: '🐠' },
  { id: 2, slug: 'sea',      label: 'Sea Fish',      emoji: '🐟' },
  { id: 3, slug: 'river',    label: 'River Fish',    emoji: '🎣' },
] as const;

export const PRICE_UNITS = [
  { value: 'per_fish', label: 'Per Fish' },
  { value: 'per_pair', label: 'Per Pair' },
  { value: 'per_lot',  label: 'Per Lot'  },
] as const;

export const RATING_LABELS: Record<number, string> = {
  1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very Good', 5: 'Excellent',
};

export const DEFAULT_MAP_ZOOM = 13;
export const MIN_MAP_ZOOM    = 10;
export const MAX_MAP_ZOOM    = 18;

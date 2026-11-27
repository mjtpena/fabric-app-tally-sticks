import type { Category, NoteKind } from '../model';

/** Rule 3: Materiality percentage threshold (5% of budget). */
export const MATERIAL_PCT = 0.05;

/** Rule 3: Materiality absolute floor (2,000 USD). */
export const MATERIAL_FLOOR = 2000;

/** Rule 4: Consecutive months of same-sign bias to flag padding or optimism. */
export const BIAS_RUN = 4;

/** Rule 5: Cumulative variance band (2% of cumulative budget) to classify as timing. */
export const TIMING_BAND = 0.02;

/** Rule 5: Horizon (months) within which a timing variance must reverse. */
export const TIMING_HORIZON_MONTHS = 3;

export const CATEGORY_LABELS: Record<Category, string> = {
  people: 'People',
  cloud: 'Cloud',
  licences: 'Licences',
  vendors: 'Vendors',
  travel: 'Travel',
  training: 'Training',
};

export const NOTE_KIND_LABELS: Record<NoteKind, string> = {
  price: 'Price',
  volume: 'Volume',
  mix: 'Mix',
  timing: 'Timing',
  one_off: 'One-off',
  forecast_error: 'Forecast error',
};

export const CONTROLLABLE_CATEGORIES: Set<Category> = new Set(['people', 'travel', 'training']);

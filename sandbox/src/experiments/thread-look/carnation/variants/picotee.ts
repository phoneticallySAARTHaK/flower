import { CARNATION_DEFAULTS } from '../settings';
import type { Variant } from './type';

/**
 * The picotee blooms in white-pink.jpg: pale rose-white fans with a continuous dark-magenta rim
 * line and magenta veining crowding an open heart, in diffused window light. Flatter and more
 * open than the pompoms — fewer, smoother petals, a calyx that shows.
 */
export const picoteeVariant: Variant = {
  key: 'picotee',
  name: 'Picotee',
  description: 'Pale rose-white with a continuous magenta rim line and veined heart, in soft window light (white-pink.jpg).',
  flower: { ...CARNATION_DEFAULTS, pattern: 2, petals: 48, opening: 0.82, frill: 0.55, teeth: 26, cut: 0.02, seed: 5, blooms: 2, calyx: 3.0 },
  sky: ['#E3DED2', '#C0B9A9'], // pale wall behind the vases
  light: { sun: 3, sky: 3.6, behind: 1.3, contrast: 1, floor: 0.5, bounce: 0.6 }, // diffused window light
};

import { CARNATION_DEFAULTS } from '../settings';
import type { Variant } from './type';

/**
 * The apricot-pink carnations against a soft cream wall (orange-2.jpg), with orange.jpg's planter
 * for the stronger daylight hues.
 */
export const orangeVariant: Variant = {
  key: 'orange',
  name: 'Orange',
  description: 'Soft apricot-pink with a deeper orange heart and a pale rim, in diffused indoor light (orange-2.jpg).',
  // The Standard form at 62 petals: a globular pompon head like both orange photos, not the flat reflexed
  // collar form 2 gave — at opening 0.78 the outer petals wrap halfway round the ball instead of lying flat.
  // Two blooms by default — the pair of orange-2.jpg, stems converging out of the bottom of the frame.
  flower: { ...CARNATION_DEFAULTS, form: 0, petals: 62, pattern: 5, opening: 0.78, frill: 0.72, teeth: 30, cut: 0.016, seed: 2, blooms: 2, calyx: 1.9 },
  sky: ['#E7DBCB', '#D8C6B0'], // soft cream wall, warm shadow beneath
  light: { sun: 3.2, sky: 3.3, behind: 2.2, contrast: 1.32, floor: 0.5, bounce: 0.95 }, // bright, diffused indoor light, folds shaded a little deeper
};

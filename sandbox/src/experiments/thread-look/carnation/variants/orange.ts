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
  flower: { ...CARNATION_DEFAULTS, form: 2, petals: 46, pattern: 5, opening: 0.88, frill: 0.26, teeth: 26, cut: 0.015, seed: 2 },
  sky: ['#E7DBCB', '#D8C6B0'], // soft cream wall, warm shadow beneath
  light: { sun: 3.3, sky: 3.5, behind: 2.2, contrast: 1.15, floor: 0.58, bounce: 0.95 }, // bright, diffused indoor light
};

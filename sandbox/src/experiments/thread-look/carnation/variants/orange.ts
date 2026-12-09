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
  flower: { ...CARNATION_DEFAULTS, form: 2, petals: 40, pattern: 5, opening: 0.9, frill: 0.35, teeth: 34, cut: 0.025, seed: 2 },
  sky: ['#E7DBCB', '#D8C6B0'], // soft cream wall, warm shadow beneath
  light: { sun: 3.6, sky: 3, behind: 1.5, contrast: 1.5, floor: 0.45, bounce: 0.85 }, // bright, diffused indoor light
};

import { CARNATION_DEFAULTS } from '../settings';
import type { Variant } from './type';

/**
 * The coral-red carnation in a paper cone under warm indoor light (odd-red.jpg).
 * Albedo and light are the photo-matching findings' starting points, to be proved by contact sheet.
 */
export const oddRedVariant: Variant = {
  key: 'odd-red',
  name: 'Coral (odd-red)',
  description: 'Coral-red pompom in warm indoor light, like the foreground carnation in odd-red.jpg.',
  flower: { ...CARNATION_DEFAULTS, pattern: 6, petals: 74, opening: 0.56, frill: 1.18, teeth: 18, cut: 0.016, seed: 7, blooms: 4 },
  sky: ['#33291F', '#171310'], // dark warm surround, sampled from the photo
  light: { sun: 2.2, sky: 3.6, behind: 1.8, contrast: 1, floor: 0.45, bounce: 0.9 }, // warm indoor lamp, room fill dominant
};

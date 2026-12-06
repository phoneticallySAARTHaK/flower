import { CARNATION_DEFAULTS } from '../settings';
import type { Variant } from './type';

/**
 * The apricot-orange carnations in a planter (orange.jpg), and the soft-lit close pair
 * (orange-2.jpg) that shows the petals' creamy rims and coral hearts.
 */
export const orangeVariant: Variant = {
  key: 'orange',
  name: 'Orange',
  description: 'Apricot-orange, with a creamy rim and a deeper coral heart, among grey-green leaves (orange.jpg, orange-2.jpg).',
  flower: { ...CARNATION_DEFAULTS, pattern: 5, opening: 0.72, frill: 0.9, teeth: 30, cut: 0.018, seed: 2 },
  sky: ['#95A298', '#6F7B46'], // hazy grey-green sky over the planter's foliage
  light: { sun: 3.6, sky: 6, behind: 1.2, contrast: 0.65, floor: 0.5, bounce: 0.55 }, // bright, soft overcast light
};

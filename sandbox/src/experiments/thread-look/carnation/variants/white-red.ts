import { CARNATION_DEFAULTS } from '../settings';
import type { Variant } from './type';

/** A white carnation in soft indoor light, with red running out from the heart (white-red.webp). */
export const whiteRedVariant: Variant = {
  key: 'white-red',
  name: 'White, red heart',
  description: 'White, with red running out from the heart along the veins, and a finer fringe (white-red.webp).',
  flower: { ...CARNATION_DEFAULTS, pattern: 4, frill: 1.1, teeth: 44, cut: 0.03, seed: 3 },
  sky: ['#B7A590', '#979B95'], // warm candlelight above, grey wood below
  light: { sun: 3.4, sky: 5, behind: 1.2, contrast: 1, floor: 0.5, bounce: 0.25 }, // soft indoor light
};

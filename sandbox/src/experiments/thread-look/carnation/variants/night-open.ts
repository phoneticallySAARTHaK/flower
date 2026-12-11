import { CARNATION_DEFAULTS } from '../settings';
import type { Variant } from './type';

/**
 * The open single blooms in night.jpeg: a flat fan of smooth strap petals with deep pointed
 * serrations, an open centre, and a long pale calyx fully on show, flash-lit against black.
 * Few petals (the heart knot is skipped under 20), standard form at single-bloom size, the
 * longest calyx the panel allows; one bloom by default so it stands in profile like the photo.
 */
export const nightOpenVariant: Variant = {
  key: 'night-open',
  name: 'Night, open',
  description: 'Open pink-red singles with deep serrations and long pale calyxes, flash-lit at night (night.jpeg).',
  flower: { ...CARNATION_DEFAULTS, form: 0, pattern: 11, petals: 16, opening: 0.95, frill: 0.3, teeth: 7, cut: 0.09, seed: 19, blooms: 1, calyx: 4 },
  sky: ['#0A0A0C', '#030304'], // night behind the flash
  light: { sun: 4.2, sky: 0.7, behind: 0.8, contrast: 0.9, floor: 0.25, bounce: 0.3 }, // hard flash from the camera's side
};

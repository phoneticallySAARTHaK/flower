import { CARNATION_DEFAULTS } from '../settings';
import type { Variant } from './type';

/**
 * The red-and-white bicolour in white-night.jpg (the filename lies about the content): saturated
 * red doubles whose outer quarter feathers to a white rim, under a single soft key in the dark.
 * The photo's teal grade is its lighting, not the petals', so the albedo stays true red/white.
 */
export const nightRimVariant: Variant = {
  key: 'night-rim',
  name: 'Red rim, night',
  description: 'Saturated red doubles with a broad feathered white rim, in dark soft light (white-night.jpg).',
  flower: { ...CARNATION_DEFAULTS, pattern: 3, petals: 64, opening: 0.6, frill: 1.0, teeth: 36, cut: 0.012, seed: 13, blooms: 2, calyx: 2.8 },
  sky: ['#0D1B1A', '#04070A'], // near-black with a breath of teal, as in the photo's dark surround
  light: { sun: 2.6, sky: 1.1, behind: 1.5, contrast: 1.25, floor: 0.32, bounce: 0.65 }, // one soft key, rims glowing against the dark
};

import { CARNATION_DEFAULTS } from '../settings';
import type { Variant } from './type';

/**
 * The apricot-orange doubles in orange.jpg's garden planter: the densest fine scalloping in the
 * reference set, a shallow orange gradient with no pink zones, flat overcast light.
 */
export const gardenVariant: Variant = {
  key: 'garden',
  name: 'Apricot (garden)',
  description: 'Apricot-orange doubles with dense fine scallops in flat overcast garden light (orange.jpg).',
  flower: { ...CARNATION_DEFAULTS, pattern: 10, petals: 80, opening: 0.58, frill: 1.3, teeth: 38, cut: 0.01, seed: 17, blooms: 3, calyx: 2.0 },
  sky: ['#B4BEB2', '#56634C'], // overcast sky over the planter foliage
  light: { sun: 1.4, sky: 4.5, behind: 0.7, contrast: 0.75, floor: 0.55, bounce: 0.45 }, // flat overcast daylight
};

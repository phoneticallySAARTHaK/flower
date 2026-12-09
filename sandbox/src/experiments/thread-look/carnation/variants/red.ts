import { CARNATION_DEFAULTS } from '../settings';
import type { Variant } from './type';

/** A bright red bunch in hard, low sunlight, densely ruffled in tiers (red-bright.jpeg). */
export const redVariant: Variant = {
  key: 'red',
  name: 'Red',
  description: 'Deep red and densely ruffled, in tiers, like the bright red bunch (red-bright.jpeg).',
  flower: { ...CARNATION_DEFAULTS },
  sky: ['#8C9EBE', '#7E7163'], // hazy blue sky over a blurred town
  light: { sun: 4, sky: 1.8, behind: 1.3, contrast: 0.8, floor: 0.2, bounce: 1 }, // hard, low sun
};

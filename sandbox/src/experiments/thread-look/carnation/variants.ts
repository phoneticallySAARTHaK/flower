/**
 * The flowers the bottom bar steps through, each modelled on one of the reference photos
 * (reference/local/carnations/). A variant is a starting point: the Carnation panel still changes it,
 * and the URL keeps only what differs from it.
 */
import { CARNATION_DEFAULTS, type CarnationSettings } from './settings';

export interface Variant {
  key: string;
  name: string;
  /** One line, in plain words, naming the photo it follows. */
  description: string;
  flower: CarnationSettings;
}

export const VARIANTS: Variant[] = [
  {
    key: 'red',
    name: 'Red',
    description: 'Deep red and densely ruffled, in tiers, like the bright red bunch (red-bright.jpeg).',
    flower: { ...CARNATION_DEFAULTS },
  },
  {
    key: 'white-red',
    name: 'White, red heart',
    description: 'White, with red running out from the heart along the veins, and a finer fringe (white-red.webp).',
    flower: { ...CARNATION_DEFAULTS, pattern: 4, frill: 1.2, teeth: 26, cut: 0.04, seed: 3 },
  },
];

export const DEFAULT_VARIANT = VARIANTS[0].key;

export function variantOf(key: string): Variant {
  return VARIANTS.find((v) => v.key === key) ?? VARIANTS[0];
}

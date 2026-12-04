/**
 * The flowers the bottom bar steps through, each modelled on one of the reference photos
 * (reference/local/carnations/). A variant is a starting point: the Carnation panel still changes it,
 * and the URL keeps only what differs from it.
 */
import type { Range } from '../../../experiment';
import { CARNATION_DEFAULTS, type CarnationSettings } from './settings';

/** The photo's lighting, for lit looks. */
export interface Light extends Record<string, number> {
  /** Lamp strengths: the direct sun, the sky's fill, and the light from behind that glows through petals. */
  sun: number;
  sky: number;
  behind: number;
  /** How hard occlusion darkens the crevices: about 2 in hard sunlight, about 1 in soft light. */
  contrast: number;
  /** How bright the most buried spot stays, 0–1: near 0 in hard sunlight, higher in soft light. */
  floor: number;
  /** How much the crevices take on the bloom's own colour from light bouncing off its petals (0 = grey). */
  bounce: number;
}

export interface Variant {
  key: string;
  name: string;
  /** One line, in plain words, naming the photo it follows. */
  description: string;
  flower: CarnationSettings;
  /** The photo's background behind the bloom, top and bottom (sRGB hex), measured from the photo, for lit looks. */
  sky: [string, string];
  light: Light;
}

export const VARIANTS: Variant[] = [
  {
    key: 'red',
    name: 'Red',
    description: 'Deep red and densely ruffled, in tiers, like the bright red bunch (red-bright.jpeg).',
    flower: { ...CARNATION_DEFAULTS },
    sky: ['#8C9EBE', '#7E7163'], // hazy blue sky over a blurred town
    light: { sun: 4, sky: 1.8, behind: 1.3, contrast: 0.8, floor: 0.2, bounce: 1 }, // hard, low sun
  },
  {
    key: 'white-red',
    name: 'White, red heart',
    description: 'White, with red running out from the heart along the veins, and a finer fringe (white-red.webp).',
    flower: { ...CARNATION_DEFAULTS, pattern: 4, frill: 1.1, teeth: 44, cut: 0.03, seed: 3 },
    sky: ['#B7A590', '#979B95'], // warm candlelight above, grey wood below
    light: { sun: 3.4, sky: 5, behind: 1.2, contrast: 1, floor: 0.5, bounce: 0.25 }, // soft indoor light
  },
];

/** URL names of the lighting settings: `?sun=3&skylight=2`. */
export const LIGHT_PARAMS: Record<keyof Light, string> = {
  sun: 'sun',
  sky: 'skylight',
  behind: 'backlight',
  contrast: 'contrast',
  floor: 'floor',
  bounce: 'bounce',
};

/** Each lighting setting's range; the panel's sliders and the URL both keep to it. */
export const LIGHT_RANGES: Record<keyof Light, Range> = {
  sun: [0, 10, 0.1],
  sky: [0, 10, 0.1],
  behind: [0, 5, 0.1],
  contrast: [0, 3, 0.05],
  floor: [0, 1, 0.01],
  bounce: [0, 1, 0.05],
};

export const DEFAULT_VARIANT = VARIANTS[0].key;

export function variantOf(key: string): Variant {
  return VARIANTS.find((v) => v.key === key) ?? VARIANTS[0];
}

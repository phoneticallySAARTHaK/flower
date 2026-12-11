import { CARNATION_DEFAULTS } from '../settings';
import type { Variant } from './type';

/** The solid dusty-rose doubles sharing white-pink.jpg with the picotees: muted copper-rose, matte, in the same window light. */
export const dustyRoseVariant: Variant = {
  key: 'dusty-rose',
  name: 'Dusty rose',
  description: 'Solid muted copper-rose doubles, soft and matte in diffused indoor light (white-pink.jpg).',
  flower: { ...CARNATION_DEFAULTS, pattern: 9, petals: 66, opening: 0.66, frill: 0.9, teeth: 18, cut: 0.016, seed: 11, blooms: 2, calyx: 2.2 },
  sky: ['#D9D2C4', '#B7AE9E'], // pale wall behind the vases
  light: { sun: 2.8, sky: 3.8, behind: 1.4, contrast: 1, floor: 0.5, bounce: 0.7 }, // diffused window light
};

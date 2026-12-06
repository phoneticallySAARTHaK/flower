import type { Range } from '../../../../experiment';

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

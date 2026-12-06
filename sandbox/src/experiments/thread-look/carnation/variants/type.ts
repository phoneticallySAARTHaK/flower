import type { CarnationSettings } from '../settings';
import type { Light } from './light';

/**
 * One starting point for the flower, modelled on a reference photo. The bar steps through these;
 * a variant file plus one line in `variants/index.ts` adds another.
 */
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

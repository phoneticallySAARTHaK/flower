import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { APRICOT, APRICOT_BACK, APRICOT_DEEP, APRICOT_PALE, BASE, footOf, streak } from './palette';

/**
 * Apricot-orange: a deep coral heart, orange through the blade, and a creamy rim that feathers inward.
 * Follows the two orange photos (orange.jpg, orange-2.jpg).
 */
export const orange: Pattern = {
  name: 'Orange',
  paint(s, rim, v, back, seed, out: V3): V3 {
    const st = streak(v, seed);
    mix3(BASE, back ? APRICOT_BACK : APRICOT, footOf(s), out);
    const heart = smooth(0.55, 0.05, s) * (0.6 + 0.2 * st);
    mix3(out, APRICOT_DEEP, heart * (back ? 0.35 : 0.65), out);
    const band = 0.07 + 0.04 * st;
    return mix3(out, APRICOT_PALE, smooth(band + 0.05, band, rim) * (back ? 0.55 : 1), out);
  },
};

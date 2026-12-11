import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { BASE, BLUSH, CRIMSON, RED, RED_REVERSE, WHITE, footOf, streak } from './palette';

/**
 * Saturated red with a feathered white rim band wrapping the edge, the transition bleeding inward
 * where the veins run — white-night.jpg's bicolour. The underside is the same red family, paler.
 * (The band is measured in rim-distance units, which also count the side edges, so it stays modest
 * or the white would swallow the blade.)
 */
export const whiteRim: Pattern = {
  name: 'White rim',
  paint(s, rim, v, back, _t, seed, out: V3): V3 {
    // Both faces are the same bicolour — saturated red deepening at the heart, white wrapping the
    // edge — because the reflexed outer petals show their undersides to the camera, and in the
    // photo those undersides are red too, the white only a band at the rim. The back runs a touch
    // paler (RED_REVERSE) and its band feathers in wider, as shade softens it.
    mix3(BASE, back ? RED_REVERSE : RED, footOf(s), out);
    mix3(out, CRIMSON, smooth(0.6, 0.1, s) * (back ? 0.3 : 0.45), out);
    const band = (0.055 + 0.03 * streak(v, seed)) * (back ? 0.8 : 1);
    const white = smooth(band + (back ? 0.07 : 0.04), band - 0.015, rim);
    mix3(out, WHITE, white, out);
    if (back) mix3(out, BLUSH, 0.2 * white * smooth(0.7, 1, s), out);
    return out;
  },
};

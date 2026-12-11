import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { BASE, YELLOW, YELLOW_DEEP, YELLOW_PALE, footOf } from './palette';

/** Solid saturated yellow, deeper at the heart (the background bouquet's yellow bloom in odd-red.jpg). */
export const yellow: Pattern = {
  name: 'Yellow',
  paint(s, rim, v, back, _t, seed, out: V3): V3 {
    const tone = 0.88 + 0.22 * (0.5 + 0.5 * Math.sin(seed * 12.9898));
    mix3(BASE, back ? YELLOW : YELLOW, footOf(s), out);
    mix3(out, YELLOW_DEEP, smooth(0.6, 0.08, s) * (back ? 0.25 : 0.55), out);
    mix3(out, YELLOW_PALE, 0.3 * smooth(0.6, 1, s) * (back ? 0.4 : 1), out);
    const band = 0.04 + 0.03 * Math.sin(seed + v * 4);
    mix3(out, YELLOW_PALE, smooth(band + 0.06, band * 0.4, rim) * 0.4, out);
    const blotch = tone * (1 + 0.06 * Math.sin(v * 2.7 + seed * 3) * Math.sin(s * 4.1 + seed * 1.7));
    for (let k = 0; k < 3; k++) out[k] *= blotch;
    return out;
  },
};

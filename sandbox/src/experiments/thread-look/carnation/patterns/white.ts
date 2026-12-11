import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { BASE, CREAM, WHITE, footOf } from './palette';

/** Solid cream-white, warm at the foot and brightest at the rim (the white blooms in odd-red.jpg). */
export const white: Pattern = {
  name: 'Cream white',
  paint(s, rim, v, back, _t, seed, out: V3): V3 {
    const tone = 0.86 + 0.14 * (0.5 + 0.5 * Math.sin(seed * 12.9898));
    // Cream, not white: under the odd-red lamp a near-white albedo blows out, where the photo's white
    // blooms sit warm and shaded just under the coral.
    mix3(BASE, back ? CREAM : CREAM, footOf(s), out);
    mix3(out, WHITE, 0.35 * smooth(0.35, 0.8, s) * (back ? 0.3 : 1), out);
    mix3(out, CREAM, 0.3 * smooth(0.5, 0.05, s) * (back ? 0.4 : 1), out);
    const band = 0.05 + 0.03 * Math.sin(seed + v * 4);
    mix3(out, WHITE, smooth(band + 0.07, band * 0.4, rim) * 0.5, out);
    const blotch = tone * (1 + 0.05 * Math.sin(v * 2.7 + seed * 3) * Math.sin(s * 4.1 + seed * 1.7));
    for (let k = 0; k < 3; k++) out[k] *= blotch;
    return out;
  },
};

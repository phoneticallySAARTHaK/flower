import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { BASE, DUSTY, DUSTY_BACK, DUSTY_DEEP, DUSTY_PALE, footOf } from './palette';

/**
 * Solid dusty rose: a brown-rose heart paling to a greyed copper rim, no separate band or streaks.
 * The solid cultivar sharing white-pink.jpg with the picotee blooms — muted and matte where they are crisp.
 */
export const dusty: Pattern = {
  name: 'Dusty rose',
  paint(s, rim, v, back, t, seed, out: V3): V3 {
    const tone = 0.9 + 0.18 * (0.5 + 0.5 * Math.sin(seed * 12.9898));
    mix3(BASE, back ? DUSTY_BACK : DUSTY, footOf(s), out);
    // Deep heart, only just inside the calyx; the outer petals pale a little through the blade.
    mix3(out, DUSTY_DEEP, smooth(0.6, 0.1, s) * (back ? 0.2 : 0.55), out);
    mix3(out, DUSTY_PALE, (0.12 + 0.3 * smooth(0.25, 0.95, t)) * smooth(0.55, 1, s) * (back ? 0.3 : 1), out);
    const band = 0.05 + 0.03 * Math.sin(seed + v * 4);
    mix3(out, DUSTY_PALE, smooth(band + 0.08, band * 0.4, rim) * (back ? 0.2 : 0.3), out);
    const blotch = tone * (1 + 0.06 * Math.sin(v * 2.7 + seed * 3) * Math.sin(s * 4.1 + seed * 1.7));
    for (let k = 0; k < 3; k++) out[k] *= blotch;
    return out;
  },
};

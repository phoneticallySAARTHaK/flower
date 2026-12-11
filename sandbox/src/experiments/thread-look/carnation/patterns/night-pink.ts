import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { BASE, NIGHT_PINK, NIGHT_PINK_BACK, NIGHT_PINK_DEEP, NIGHT_PINK_PALE, footOf } from './palette';

/**
 * The open night blooms (night.jpeg): saturated pink-red deepening toward the claw, with the pale
 * streak that runs up the centre of each exposed blade. The gradient runs opposite to the doubles'
 * (pale at the claw, saturated at the base) because here the claw is on show.
 */
export const nightPink: Pattern = {
  name: 'Night pink',
  paint(s, _rim, v, back, _t, seed, out: V3): V3 {
    const tone = 0.92 + 0.14 * (0.5 + 0.5 * Math.sin(seed * 12.9898));
    mix3(BASE, back ? NIGHT_PINK_BACK : NIGHT_PINK, footOf(s), out);
    // Saturated at the base, lifting a little toward the rim on the lit face.
    mix3(out, NIGHT_PINK_DEEP, smooth(0.55, 0.08, s) * (back ? 0.3 : 0.65), out);
    // The pale claw streak: widest at the foot, feathering out up the blade centre.
    const streak =
      (1 - Math.abs(v)) ** 3 * smooth(0.4, 0.05, s) * (0.55 + 0.3 * Math.sin(seed + s * 7)) * (back ? 0.25 : 1);
    mix3(out, NIGHT_PINK_PALE, Math.min(0.85, Math.max(0, streak)), out);
    const blotch = tone * (1 + 0.05 * Math.sin(v * 3.1 + seed * 2.3) * Math.sin(s * 5.2 + seed));
    for (let k = 0; k < 3; k++) out[k] *= blotch;
    return out;
  },
};

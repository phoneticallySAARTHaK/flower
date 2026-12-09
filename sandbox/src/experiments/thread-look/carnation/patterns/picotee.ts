import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { BLUSH, PURPLE, WHITE, streak } from './palette';

/** Pale, with a thin purple edge that feathers inward in streaks. */
export const picotee: Pattern = {
  name: 'Picotee (dark edge)',
  paint(s, rim, v, back, _t, seed, out: V3): V3 {
    const st = streak(v, seed);
    mix3(WHITE, BLUSH, smooth(0.2, 0.9, s), out);
    const band = 0.025 + 0.03 * st * st;
    const edge = smooth(band + 0.012, band, rim) * (back ? 0.45 : 1);
    const feather = smooth(0.14, 0.03, rim) * smooth(0.75, 0.95, st) * (back ? 0.2 : 0.6);
    return mix3(out, PURPLE, Math.max(edge, feather), out);
  },
};

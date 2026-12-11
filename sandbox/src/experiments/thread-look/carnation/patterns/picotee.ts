import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { BLUSH, PURPLE, WHITE, streak } from './palette';

/**
 * Pale rose-white with a continuous dark-magenta rim line that feathers inward in streaks, and the
 * same magenta crowding the heart — white-pink.jpg's picotee cultivar.
 */
export const picotee: Pattern = {
  name: 'Picotee (dark edge)',
  paint(s, rim, v, back, _t, seed, out: V3): V3 {
    const st = streak(v, seed);
    mix3(WHITE, BLUSH, smooth(0.15, 0.85, s), out);
    // Magenta veining crowds the heart and thins outward, irregular dashes rather than print lines.
    const heartVeins = smooth(0.55, 0.08, s) * (0.25 + 0.55 * st ** 2) * (back ? 0.3 : 1);
    mix3(out, PURPLE, Math.min(0.8, heartVeins), out);
    // The continuous rim line, a touch broader where the streaks feed it; it wraps the edge on both faces.
    const band = 0.04 + 0.035 * st * st;
    const edge = smooth(band + 0.015, band, rim) * (back ? 0.65 : 1);
    const feather = smooth(0.16, 0.03, rim) * smooth(0.72, 0.95, st) * (back ? 0.25 : 0.65);
    return mix3(out, PURPLE, Math.max(edge, feather), out);
  },
};

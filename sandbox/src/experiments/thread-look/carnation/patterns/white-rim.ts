import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { BASE, BLUSH, RED, WHITE, footOf, streak } from './palette';

/** Red with a white toothed rim; the lower face is white. */
export const whiteRim: Pattern = {
  name: 'White rim',
  paint(s, rim, v, back, _t, seed, out: V3): V3 {
    if (back) return mix3(WHITE, BLUSH, 0.5, out);
    mix3(BASE, RED, footOf(s), out);
    const band = 0.04 + 0.025 * streak(v, seed);
    return mix3(out, WHITE, smooth(band, band - 0.015, rim), out);
  },
};

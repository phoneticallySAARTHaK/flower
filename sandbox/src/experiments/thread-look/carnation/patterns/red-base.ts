import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { BLUSH, CRIMSON, WHITE, streak } from './palette';

/** White, with crimson running out from the heart along the veins; the edge stays white. */
export const redBase: Pattern = {
  name: 'Red base',
  paint(s, rim, v, back, _t, seed, out: V3): V3 {
    const st = streak(v, seed);
    mix3(WHITE, BLUSH, 0.04, out);
    const reach = 0.8 + 0.35 * st;
    return mix3(out, CRIMSON, smooth(reach, reach - 0.25, s) * smooth(0.02, 0.1, rim) * (back ? 0.3 : 1), out);
  },
};

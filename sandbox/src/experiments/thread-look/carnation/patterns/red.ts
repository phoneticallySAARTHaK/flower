import { mix3, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { BASE, RED, RED_REVERSE, footOf } from './palette';

/** Solid scarlet, paler at the very foot of each petal. */
export const red: Pattern = {
  name: 'Red',
  paint(s, _rim, _v, back, _t, _seed, out: V3): V3 {
    return mix3(BASE, back ? RED_REVERSE : RED, footOf(s), out);
  },
};

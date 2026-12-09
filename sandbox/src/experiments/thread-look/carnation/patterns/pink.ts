import { mix3, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { BASE, PINK, PINK_REVERSE, footOf } from './palette';

/** Solid soft pink. */
export const pink: Pattern = {
  name: 'Pink',
  paint(s, _rim, _v, back, _t, _seed, out: V3): V3 {
    return mix3(BASE, back ? PINK_REVERSE : PINK, footOf(s), out);
  },
};

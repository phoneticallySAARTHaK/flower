/** Sway: the slow wobble of the fuzz. The bloom's own wobble is in the experiment's update. */
import { sin, uniform, vec3 } from 'three/tsl';
import type { N } from './gpu';

export const uTime = uniform(0);
/** 1 = the fuzz sways, 0 = it holds still. */
export const uSway = uniform(1);

/** The sway added to a strand tip: three slow sines per strand, out of step with each other. */
export function swayOffset(seed: N, amount: N): N {
  return vec3(
    sin(uTime.mul(1.3).add(seed.mul(9.1))),
    sin(uTime.mul(1.7).add(seed.mul(5.3))),
    sin(uTime.mul(1.1).add(seed.mul(7.7))),
  ).mul(amount).mul(uSway);
}

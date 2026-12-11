/**
 * The petal patterns the Colour menu steps through. Order is the URL's `colour=` index, so append
 * new patterns and never reorder the ones before them. A new pattern is a file next to this one plus
 * one line in `PETAL_PATTERNS`.
 */
import { smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { apricot } from './apricot';
import { coral } from './coral';
import { dusty } from './dusty';
import { nightPink } from './night-pink';
import { orange } from './orange';
import { picotee } from './picotee';
import { pink } from './pink';
import { red } from './red';
import { redBase } from './red-base';
import { white } from './white';
import { whiteRim } from './white-rim';
import { yellow } from './yellow';

export type { Pattern } from './pattern';

export const PETAL_PATTERNS: Pattern[] = [red, pink, picotee, whiteRim, redBase, orange, coral, white, yellow, dusty, apricot, nightPink];

/**
 * A petal's printed colour.
 * @param recipe index into {@link PETAL_PATTERNS}
 * @param s 0 at the calyx mouth → 1 at the rim
 * @param rim distance to the nearest edge, in blade lengths
 * @param v −1 → 1 across the petal
 */
export function petalColor(recipe: number, s: number, rim: number, v: number, back: boolean, t: number, seed: number, out: V3): V3 {
  (PETAL_PATTERNS[recipe] ?? PETAL_PATTERNS[0]).paint(s, rim, v, back, t, seed, out);
  // Fine darker veins along the petal, which also read as rows of stitching. They fan from the claw, vary in
  // spacing and strength per petal, and fade out at the foot and the rim, where real veins disappear.
  const h = Math.sin(seed * 12.9898) * 43758.5453;
  const veinFreq = 34 + 18 * (h - Math.floor(h));
  const veinFade = smooth(0, 0.25, s) * smooth(1, 0.8, s) * (0.6 + 0.4 * (0.5 + 0.5 * Math.sin(v * 9 + seed)));
  const vein = 1 - 0.05 * veinFade * Math.pow(0.5 + 0.5 * Math.sin(v * veinFreq + seed * 5.1), 4);
  out[0] *= vein;
  out[1] *= vein;
  out[2] *= vein;
  return out;
}

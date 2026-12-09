/**
 * The petal patterns the Colour menu steps through. Order is the URL's `colour=` index, so append
 * new patterns and never reorder the ones before them. A new pattern is a file next to this one plus
 * one line in `PETAL_PATTERNS`.
 */
import type { V3 } from '../../math';
import type { Pattern } from './pattern';
import { orange } from './orange';
import { picotee } from './picotee';
import { pink } from './pink';
import { red } from './red';
import { redBase } from './red-base';
import { whiteRim } from './white-rim';

export type { Pattern } from './pattern';

export const PETAL_PATTERNS: Pattern[] = [red, pink, picotee, whiteRim, redBase, orange];

/**
 * A petal's printed colour.
 * @param recipe index into {@link PETAL_PATTERNS}
 * @param s 0 at the calyx mouth → 1 at the rim
 * @param rim distance to the nearest edge, in blade lengths
 * @param v −1 → 1 across the petal
 */
export function petalColor(recipe: number, s: number, rim: number, v: number, back: boolean, t: number, seed: number, out: V3): V3 {
  (PETAL_PATTERNS[recipe] ?? PETAL_PATTERNS[0]).paint(s, rim, v, back, t, seed, out);
  // Fine darker veins along the petal, which also read as rows of stitching.
  const vein = 1 - 0.08 * Math.pow(0.5 + 0.5 * Math.sin(v * 57 + seed * 5.1), 6);
  out[0] *= vein;
  out[1] *= vein;
  out[2] *= vein;
  return out;
}

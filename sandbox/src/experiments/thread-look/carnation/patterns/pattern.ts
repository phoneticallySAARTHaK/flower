import type { V3 } from '../../math';

/**
 * One way a carnation petal is printed, so the panel's Colour menu is a registry of these:
 * a pattern file plus one line in `patterns/index.ts` adds a cultivar's markings.
 */
export interface Pattern {
  /** The panel's name for it. */
  name: string;
  /**
   * The petal's printed colour before the shared fine veins are laid over it, in sRGB.
   * @param s 0 at the calyx mouth → 1 at the rim
   * @param rim distance to the nearest edge, in blade lengths
   * @param v −1 → 1 across the petal
   * @param back true for the petal's lower face
   * @param t 0 innermost → 1 outermost
   */
  paint(s: number, rim: number, v: number, back: boolean, t: number, seed: number, out: V3): V3;
}

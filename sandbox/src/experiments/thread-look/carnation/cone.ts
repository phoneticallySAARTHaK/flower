/**
 * A paper florist's cone: the wrap a small hand bouquet is sold in, mouth up at the blooms,
 * point down where the stems gather. Built directly in world coordinates (no bloom placer):
 * the arrangement places it around the stems' convergence. The outside is pale paper; the
 * inside, seen through the mouth behind the blooms, falls to near-black shadow.
 */
import type { Surface } from '../surface';
import { mix3, smooth, type V3 } from '../math';
import { PAPER_DARK } from './patterns/palette';

export interface ConeSpec {
  /** Centre of the cone's mouth, in world units. */
  mouth: V3;
  /** The point, in world units; the axis runs mouth → apex. */
  apex: V3;
  /** Radius at the mouth. */
  radius: number;
  /** Turns the rim's paper corners about the axis. */
  phase: number;
  /** Outside paper colour (sRGB 0–1). */
  outside: V3;
  /** Inside colour at the mouth's shadowed depth. */
  inside: V3;
}

export function coneSurface(c: ConeSpec): Surface {
  const d: V3 = [c.apex[0] - c.mouth[0], c.apex[1] - c.mouth[1], c.apex[2] - c.mouth[2]];
  const len = Math.hypot(d[0], d[1], d[2]) || 1;
  const dh: V3 = [d[0] / len, d[1] / len, d[2] / len];
  // Orthonormal basis (u, w, dh) with w = u × dh, so ∂s × ∂v points outward (as on the stem).
  // u starts as cross([0,0,1], dh) = (-dh[1], dh[0], 0).
  let u: V3 = [-dh[1], dh[0], 0];
  const ul = Math.hypot(u[0], u[1], u[2]);
  if (ul < 1e-4) u = [1, 0, 0];
  else u = [u[0] / ul, u[1] / ul, u[2] / ul];
  const w: V3 = [u[1] * dh[2] - u[2] * dh[1], u[2] * dh[0] - u[0] * dh[2], u[0] * dh[1] - u[1] * dh[0]];
  return {
    point(s, v, out) {
      const phi = Math.PI * v + c.phase;
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);
      // Paper corners: the rim rises sharply at two opposite points, as the cut sheet's corners do in the photo.
      const corner = Math.max(0, Math.cos(2 * phi)) ** 3 * 0.26 * c.radius;
      const r =
        c.radius *
        Math.pow(Math.max(1 - s, 0), 0.92) *
        (1 + 0.02 * Math.sin(3 * phi + c.phase) + 0.006 * Math.sin(7 * phi + c.phase * 2.3));
      const axial = s * len - corner * (1 - s) ** 2;
      for (let k = 0; k < 3; k++) {
        out[k] =
          c.mouth[k] +
          dh[k] * axial +
          (u[k] * cp + w[k] * sp) * r;
      }
      return out;
    },
    color(s, v, back, out: V3) {
      if (back) {
        // The inside of the far wall, seen through the mouth: near-black at the mouth's depth,
        // paling a little toward the point where the stems' shadows end.
        mix3(c.inside, c.outside, 0.25 * smooth(0.55, 1, s), out);
        return out;
      }
      // Soft longitudinal folds in the paper, a darker overlap seam up one side, and shade deepening toward the point.
      const phi = Math.PI * v + c.phase;
      const foldShade = 0.07 * Math.max(0, Math.sin(5 * phi + c.phase)) + 0.05 * Math.max(0, Math.sin(9 * phi + 1.3)) * (1 - s);
      // The overlap seam sits on the meridian the viewer sees (a fixed turn from the basis meridian).
      const seamDist = Math.min(Math.abs(Math.sin((phi - c.phase - 2.3) / 2)), 1);
      const seam = smooth(0.08, 0.012, seamDist) * 0.3;
      mix3(c.outside, PAPER_DARK, Math.min(0.55, foldShade + seam + 0.14 * (1 - s) + 0.1 * s), out);
      return out;
    },
    light(s, v) {
      const phi = Math.PI * v + c.phase;
      return Math.max(0.3, 0.6 + 0.35 * s - 0.14 * Math.max(0, Math.sin(5 * phi + c.phase)));
    },
    material() {
      // Paper: rougher and matter than any petal, no clearcoat, no through-glow.
      return { roughness: 0.82, thin: 0, sheen: 0.06, clearcoat: 0 };
    },
    size: len,
    fuzz: 0,
    closed: true,
    grid: [44, 110],
  };
}

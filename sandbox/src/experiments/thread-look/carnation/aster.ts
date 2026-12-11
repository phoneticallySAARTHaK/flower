/**
 * The purple aster fillers in odd-red.jpg: thin grey-green stems rising out of the cones, carrying
 * small daisy heads (a golden disc ringed with separated purple ray florets) and a few tight buds.
 * Built in world coordinates like the cones; the odd-red arrangement places them around its blooms.
 */
import type { Surface } from '../surface';
import { mix3, smooth, type V3 } from '../math';
import { ASTER_CENTER, ASTER_CENTER_DARK, ASTER_DEEP, ASTER_PALE, ASTER_STEM, ASTER_STEM_LIGHT } from './patterns/palette';

export interface AsterSpec {
  /** Centre of the flower head, in world units. */
  head: V3;
  /** Direction the head faces (out of the disc), not necessarily unit length. */
  facing: V3;
  /** Head radius. */
  radius: number;
  /** Where the stem starts (inside the cone mouth, hidden). */
  stemFrom: V3;
  /** Extra bow added at the stem's midpoint. */
  bend: V3;
  /** A closed bud instead of an open head. */
  bud?: boolean;
  seed: number;
}

const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A frame (e1, e2, n) with n the facing direction. */
function frameOf(facing: V3): [V3, V3, V3] {
  const n = norm(facing);
  const ref: V3 = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const e1 = norm(cross(ref, n));
  return [e1, cross(n, e1), n];
}

const RAYS = 13;

/** How far out the rim reaches at angle a: near 1 at a ray's tip, dipping to the gaps between rays. */
function rayBump(a: number): number {
  return Math.abs(Math.sin((a * RAYS) / 2)) ** 1.1;
}

/** Per-ray variation (0.75–1.15): no two ray florets are identical, which keeps the head from reading as a printed icon. */
function rayVar(a: number, seed: number): number {
  const bucket = Math.floor((((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / ((Math.PI * 2) / RAYS));
  return 0.78 + 0.37 * (0.5 + 0.5 * Math.sin(bucket * 12.9898 + seed * 78.233));
}

function headSurface(spec: AsterSpec): Surface {
  const [e1, e2, n] = frameOf(spec.facing);
  const R = spec.radius * (spec.bud ? 0.62 : 1);
  const seed = spec.seed;
  return {
    point(s, v, out) {
      const a = Math.PI * v + seed;
      const bump = rayBump(a);
      const r = R * s * (spec.bud ? 1 : (0.58 + 0.42 * bump) * (0.86 + 0.24 * (rayVar(a, seed) - 0.78) * 2.7));
      // The disc domes toward the viewer; open rays fall back a little, buds dome like little cushions.
      const dome = (spec.bud ? 0.55 : 0.24) * R * (1 - s * s);
      const droop = spec.bud ? 0 : -0.2 * R * s * s * (1 - 0.45 * bump);
      const lift = dome + droop;
      const ca = Math.cos(a) * r;
      const sa = Math.sin(a) * r;
      for (let k = 0; k < 3; k++) out[k] = spec.head[k] + e1[k] * ca + e2[k] * sa + n[k] * lift;
      return out;
    },
    color(s, v, back, out: V3) {
      const a = Math.PI * v + seed;
      if (back) {
        mix3(ASTER_STEM, ASTER_DEEP, 0.25 + 0.45 * s, out);
        return out;
      }
      if (spec.bud) {
        // Green sepals below, purple petal tips just opening at the top.
        mix3(ASTER_STEM, ASTER_PALE, smooth(0.35, 1, s) * 0.85, out);
        return out;
      }
      // Golden centre disc, speckled dark, ringed by purple rays that pale toward their tips.
      const speckle = 0.5 + 0.5 * Math.sin(a * 23 + seed * 7) * Math.sin(s * 31 + seed * 3);
      mix3(ASTER_CENTER_DARK, ASTER_CENTER, 0.55 + 0.45 * speckle, out);
      const bump = rayBump(a);
      mix3(out, ASTER_DEEP, smooth(0.2, 0.32, s), out);
      mix3(out, ASTER_PALE, Math.min(0.8, smooth(0.4, 1, s) * (0.45 + 0.4 * bump)), out);
      // Each ray florets its own shade.
      const tone = rayVar(a, seed);
      for (let k = 0; k < 3; k++) out[k] *= tone;
      return out;
    },
    light(s) {
      return 0.72 + 0.28 * s;
    },
    material(s) {
      // The golden disc is thick; the separated ray florets at the rim are thin tissue.
      return { roughness: 0.58, thin: smooth(0.45, 1, s) * 0.7, sheen: 0.3, clearcoat: 0.08 };
    },
    size: R * 2,
    fuzz: 0.35,
    closed: true,
    grid: [16, 80],
  };
}

function stemSurface(spec: AsterSpec): Surface {
  const [, , n] = frameOf(spec.facing);
  const top: V3 = [spec.head[0] - n[0] * spec.radius * 0.12, spec.head[1] - n[1] * spec.radius * 0.12, spec.head[2] - n[2] * spec.radius * 0.12];
  const mid: V3 = [
    (spec.stemFrom[0] + top[0]) / 2 + spec.bend[0],
    (spec.stemFrom[1] + top[1]) / 2 + spec.bend[1],
    (spec.stemFrom[2] + top[2]) / 2 + spec.bend[2],
  ];
  const tan = norm([top[0] - spec.stemFrom[0], top[1] - spec.stemFrom[1], top[2] - spec.stemFrom[2]]);
  const [u1, u2] = frameOf(tan);
  const len = Math.hypot(top[0] - spec.stemFrom[0], top[1] - spec.stemFrom[1], top[2] - spec.stemFrom[2]);
  const seed = spec.seed;
  return {
    point(s, v, out) {
      const a = (1 - s) * (1 - s);
      const b = 2 * (1 - s) * s;
      const c = s * s;
      const rad = 0.03 * (1 - 0.3 * s) + 0.004;
      const th = Math.PI * v + seed;
      const ct = Math.cos(th) * rad;
      const st = Math.sin(th) * rad;
      for (let k = 0; k < 3; k++) {
        out[k] = a * spec.stemFrom[k] + b * mid[k] + c * top[k] + u1[k] * ct + u2[k] * st;
      }
      return out;
    },
    color(s, v, _back, out: V3) {
      mix3(ASTER_STEM, ASTER_STEM_LIGHT, 0.25 + 0.55 * s + 0.15 * Math.sin(Math.PI * v + seed * 5), out);
      return out;
    },
    light(s) {
      return 0.55 + 0.3 * s;
    },
    material() {
      return { roughness: 0.52, thin: 0, sheen: 0.15, clearcoat: 0.14 };
    },
    size: len,
    fuzz: 0.2,
    closed: true,
    grid: [14, 10],
  };
}

export function asterSurfaces(spec: AsterSpec): Surface[] {
  return [stemSurface(spec), headSurface(spec)];
}

/**
 * The aster fillers as the photo has them: a tall cluster rising from the foreground cone's right
 * side, a smaller spray left of the coral, and (for the background bouquet) heads above the yellow.
 */
export function oddRedAsters(includeBackground: boolean): Surface[] {
  const cam = (x: number, y: number, z: number): V3 => [x, y, z];
  const specs: AsterSpec[] = [
    // Foreground cone, tall right cluster (heads clear of the coral's silhouette, stems against the dark).
    { head: cam(1.65, 1.78, 0.1), facing: cam(0.3, 0.5, 1), radius: 0.3, stemFrom: cam(0.75, 0.0, -0.45), bend: cam(0.45, 0.35, 0.05), seed: 3.1 },
    { head: cam(2.0, 1.18, -0.05), facing: cam(0.35, 0.45, 1), radius: 0.26, stemFrom: cam(0.8, -0.15, -0.4), bend: cam(0.55, 0.25, 0), seed: 7.7 },
    { head: cam(1.78, 0.62, 0.25), facing: cam(0.3, 0.4, 1), radius: 0.2, stemFrom: cam(0.7, -0.1, -0.35), bend: cam(0.4, 0.1, 0.1), seed: 5.3 },
    { head: cam(1.85, 2.02, -0.1), facing: cam(0.25, 0.55, 1), radius: 0.13, stemFrom: cam(0.8, 0.1, -0.5), bend: cam(0.45, 0.45, 0), bud: true, seed: 9.2 },
    { head: cam(1.6, 0.28, 0.25), facing: cam(0.2, 0.4, 1), radius: 0.16, stemFrom: cam(0.75, -0.2, -0.35), bend: cam(0.35, 0.0, 0.08), seed: 4.4 },
    // Left of the coral, inside the foreground cone's mouth.
    { head: cam(-0.85, 0.32, 0.2), facing: cam(-0.4, 0.55, 1), radius: 0.24, stemFrom: cam(-0.25, -0.5, -0.4), bend: cam(-0.25, 0.1, 0.05), seed: 6.1 },
    { head: cam(-0.66, -0.2, 0.3), facing: cam(-0.3, 0.5, 1), radius: 0.18, stemFrom: cam(-0.2, -0.55, -0.35), bend: cam(-0.15, 0.05, 0.1), seed: 2.8 },
    { head: cam(-1.05, 0.08, 0.05), facing: cam(-0.35, 0.5, 1), radius: 0.11, stemFrom: cam(-0.3, -0.5, -0.4), bend: cam(-0.3, 0.1, 0), bud: true, seed: 8.5 },
  ];
  if (includeBackground) {
    specs.push(
      { head: cam(-1.05, 1.9, -0.9), facing: cam(-0.1, 0.3, 1), radius: 0.22, stemFrom: cam(-0.6, 1.3, -1.15), bend: cam(-0.15, 0.15, 0), seed: 11.2 },
      { head: cam(-0.3, 2.0, -1.05), facing: cam(0.05, 0.3, 1), radius: 0.18, stemFrom: cam(-0.5, 1.35, -1.2), bend: cam(0.05, 0.15, 0), seed: 13.6 },
      { head: cam(-0.72, 2.12, -1.0), facing: cam(-0.05, 0.35, 1), radius: 0.1, stemFrom: cam(-0.55, 1.4, -1.15), bend: cam(-0.1, 0.2, 0), bud: true, seed: 15.9 },
    );
  }
  return specs.flatMap(asterSurfaces);
}

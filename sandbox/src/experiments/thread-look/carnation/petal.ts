/**
 * One carnation petal as a {@link Surface}: a narrow claw hidden in the calyx, then a broad fan-shaped
 * blade with a toothed ("pinked") rim and ruffles that get finer toward the rim.
 *
 * Built in the bloom's frame (axis +Z, the calyx mouth at z = 0), in the vertical plane through the
 * petal's azimuth: the spine is a curve whose angle from the axis goes from the claw's angle to the
 * blade's angle at the claw/blade join, which is where carnation petals bend outward as they open.
 */
import type { Surface } from '../surface';
import { smooth, type V3 } from '../math';
import { petalColor } from './colour';
import type { Place } from './place';

export interface PetalSpec {
  azimuth: number;
  /** Where the claw starts on the receptacle: distance from the axis, and height. */
  r0: number;
  z0: number;
  /** Lengths in world units. */
  claw: number;
  blade: number;
  /** Half the blade's width at the rim. */
  halfWidth: number;
  /** How much of the claw sits inside the calyx and is never drawn. */
  hidden: number;
  /** Angles from the bloom axis, in radians. */
  clawAngle: number;
  bladeAngle: number;
  /** Extra outward bend toward the tip. */
  curl: number;
  /** How far the edges rise toward the inner face, in half-widths. */
  cup: number;
  frill: number;
  teeth: number;
  cut: number;
  pattern: number;
  /** 0 innermost → 1 outermost. */
  t: number;
  seed: number;
}

const STEPS = 48;
// Ruffle levels: waves across the blade, and each level's height as a fraction of its wavelength. As in the
// photos, a petal shows a few big soft lobes with deep gaps between them, and only its very edge crinkles finely.
const WAVES = [1.7, 4, 15];
const HEIGHT = [0.13, 0.22, 0.1];

function hash(k: number, seed: number): number {
  const x = Math.sin(k * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function petalSurface(p: PetalSpec, place: Place): Surface {
  const L = p.claw + p.blade;
  const uc = p.claw / L;
  const u0 = Math.min(p.hidden / L, uc);
  const bladeFrac = p.blade / L;
  const ca = Math.cos(p.azimuth);
  const sa = Math.sin(p.azimuth);
  const phases = WAVES.map((_, k) => hash(k + 11, p.seed) * Math.PI * 2);

  const theta = (u: number): number =>
    p.clawAngle +
    (p.bladeAngle - p.clawAngle) * smooth(uc - 0.05, uc + 0.12, u) +
    p.curl * Math.max(0, (u - uc) / (1 - uc)) ** 2;
  // The spine, integrated once: distance out from the base, height, and angle, at STEPS + 1 points.
  const R = new Float64Array(STEPS + 1);
  const Z = new Float64Array(STEPS + 1);
  const TH = new Float64Array(STEPS + 1);
  TH[0] = theta(0);
  for (let i = 1; i <= STEPS; i++) {
    const th = theta((i - 0.5) / STEPS);
    R[i] = R[i - 1] + (Math.sin(th) * L) / STEPS;
    Z[i] = Z[i - 1] + (Math.cos(th) * L) / STEPS;
    TH[i] = theta(i / STEPS);
  }

  // Fan-shaped: narrow at the claw, widening fast, then rounding off near the rim. Tabulated, like the spine.
  const HW = new Float64Array(STEPS + 1);
  for (let i = 0; i <= STEPS; i++) {
    const w = Math.min(1, Math.max(0, (i / STEPS - uc + 0.04) / (0.85 * (1 - uc + 0.04))));
    HW[i] = p.halfWidth * (0.1 + 0.9 * Math.sin((w * Math.PI) / 2) ** 1.2);
  }
  const halfWidthAt = (u: number): number => {
    const f = u * STEPS;
    const i = Math.min(Math.floor(f), STEPS - 1);
    return HW[i] + (HW[i + 1] - HW[i]) * (f - i);
  };

  // Each tooth's notch depth, a little uneven. (No extra-deep cuts: they left long shards sticking out.)
  const depths = Float64Array.from({ length: Math.ceil(p.teeth) + 2 }, (_, k) => p.cut * (0.65 + 0.7 * hash(k, p.seed)));
  const wobble = Float64Array.from({ length: 65 }, (_, i) => 0.2 * Math.sin((i / 32 - 1) * 4.3 + p.seed));

  /** How far the notch cuts in at v (0 at a tooth's tip), in blade lengths. */
  const notch = (v: number): number => {
    const g = (v + 1) * 32;
    const gi = Math.min(Math.floor(g), 63);
    const x = ((v + 1) / 2) * p.teeth + wobble[gi] + (wobble[gi + 1] - wobble[gi]) * (g - gi);
    const k = Math.min(Math.max(Math.floor(x), 0), depths.length - 1);
    return depths[k] * (1 - Math.abs(2 * (x - Math.floor(x)) - 1));
  };
  /** Where the rim is at v, as a fraction of the petal's length: a gentle arc, cut by the teeth, and never
   *  the same twice — a slow wobble keeps the rim from reading as a stamped scallop. */
  // The arc is round right to the sides (1 − √(1 − v²)), so the blade has no corners to stick out as spikes.
  const rimU = (v: number): number =>
    1 -
    bladeFrac *
      (0.4 * (1 - Math.sqrt(1 - Math.min(v * v, 1))) +
        notch(v) +
        0.045 * Math.sin(2.1 * Math.PI * v + p.seed * 4.7) +
        0.02 * Math.sin(5.3 * Math.PI * v + p.seed * 2.3));
  const uAt = (s: number, v: number): number => u0 + s * (rimU(v) - u0);

  return {
    point(s, v, out: V3) {
      const u = uAt(s, v);
      const f = u * STEPS;
      const i = Math.min(Math.floor(f), STEPS - 1);
      const a = f - i;
      const r = R[i] + (R[i + 1] - R[i]) * a;
      const z = Z[i] + (Z[i + 1] - Z[i]) * a;
      const th = TH[i] + (TH[i + 1] - TH[i]) * a;
      const hw = halfWidthAt(u);
      const x = hw * v;
      // Offset along the petal's normal: cupping, then the ruffles.
      const bf = Math.max(0, (u - uc) / (1 - uc));
      // Cupped, and rolled a little about the midrib so each side tucks under one neighbour and over the other, like shingles.
      let n = p.cup * hw * v * v + 0.12 * hw * v * bf;
      // The blade stays smooth and cupped for most of its length; the ruffles live in the outer part, the finer
      // ones nearer the edge. Folds that ran the whole length would meet at the claw like a paper fan's pleats.
      // A carnation's petals are broad, nearly flat planes that only crinkle as they reach the rim: a slow
      // undulation the whole way, a medium wave in the outer half, fine crinkles right at the edge.
      const fades = [smooth(0.3, 1, bf), smooth(0.62, 1, bf), smooth(0.88, 1, bf)];
      for (let k = 0; k < WAVES.length; k++) {
        const amplitude = (HEIGHT[k] * 2 * hw) / WAVES[k];
        // The phase drifts along the blade, so the folds run slantwise and crumple rather than lie in straight pleats.
        n += p.frill * amplitude * fades[k] * Math.sin(Math.PI * WAVES[k] * v + phases[k] + 2.5 * (k + 1) * bf);
      }
      const rr = p.r0 + r - n * Math.cos(th);
      const zz = p.z0 + z + n * Math.sin(th);
      return place(rr * ca - x * sa, rr * sa + x * ca, zz, out);
    },
    color(s, v, back, out) {
      const u = uAt(s, v);
      const top = ((rimU(v) - u) * L) / p.blade;
      const side = u > uc ? ((1 - Math.abs(v)) * halfWidthAt(u)) / p.blade : 1;
      return petalColor(p.pattern, s, Math.min(top, side), v, back, p.t, p.seed, out);
    },
    light(s) {
      // Shadow: each petal sits under the ones around it, so it darkens toward its base; inner petals sit deeper.
      return (0.1 + 0.9 * smooth(0, 0.95, s) ** 1.3) * (0.7 + 0.3 * p.t);
    },
    size: p.blade,
    fuzz: 1,
    closed: false,
    // Fine enough across for about ten points per finest crinkle.
    grid: [36, Math.max(280, Math.round(p.teeth * 10))],
  };
}

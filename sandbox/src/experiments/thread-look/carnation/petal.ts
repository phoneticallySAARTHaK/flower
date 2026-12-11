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
  /** Mesh-grid density multiplier (1 = full); background blooms in a bouquet use less. Solid mesh only. */
  gridScale?: number;
}

const STEPS = 48;
// Soft flesh, not pleats: a petal's surface is a few broad, irregular lobes that grow toward the rim, with a
// gentle fold or two near the edge and fine crinkle only right at it. Regular sine waves across the blade read
// as a paper fan's pleats (dry and stiff); a hashed lobe field, smoothly interpolated, reads as living tissue.
const LOBE_COLS = 8;
const LOBE_ROWS = 7;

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
  // Irregular lobe field over (v, bf), and a matching irregular rim outline: every petal differs, none repeats.
  const lobeGrid = Float64Array.from({ length: LOBE_COLS * LOBE_ROWS }, (_, k) => (hash(k + 31, p.seed * 1.37) - 0.5) * 2);
  // A finer second octave, so outer petals crumple at two scales instead of one smooth swell.
  const LOBE2_COLS = 16;
  const LOBE2_ROWS = 12;
  const lobeGrid2 = Float64Array.from({ length: LOBE2_COLS * LOBE2_ROWS }, (_, k) => (hash(k + 211, p.seed * 2.71) - 0.5) * 2);
  const rimLobes = Float64Array.from({ length: 17 }, (_, k) => (hash(k + 71, p.seed * 2.11) - 0.5) * 2);
  const finePhase = hash(91, p.seed) * Math.PI * 2;
  const foldPhase = hash(57, p.seed) * Math.PI * 2;
  // Turgid belly, midrib twist and cup asymmetry, each petal's own (hash of its seed).
  const puff = 0.03 + 0.045 * hash(113, p.seed);
  // Inner petals twist least: a twisted narrow blade seen from the front is a thin sliver crossing the heart.
  const twist = (hash(131, p.seed) - 0.5) * 0.45 * (0.3 + 0.7 * p.t);
  const asym = (hash(149, p.seed) - 0.5) * 0.7;
  const cosLerp = (a: number, b: number, t: number): number => a + (b - a) * (0.5 - 0.5 * Math.cos(t * Math.PI));
  const sampleLobe = (v: number, bf: number, grid: Float64Array = lobeGrid, cols: number = LOBE_COLS, rows: number = LOBE_ROWS): number => {
    const x = Math.min(Math.max((v * 0.5 + 0.5) * (cols - 1), 0), cols - 1.001);
    const y = Math.min(Math.max(bf, 0), 1) * (rows - 1);
    const xi = Math.floor(x);
    const yi = Math.min(Math.floor(y), rows - 2);
    const xf = x - xi;
    const yf = y - yi;
    const at = (cx: number, cy: number): number => grid[cy * cols + cx];
    return cosLerp(cosLerp(at(xi, yi), at(xi + 1, yi), xf), cosLerp(at(xi, yi + 1), at(xi + 1, yi + 1), xf), yf);
  };
  const rimLobe = (v: number): number => {
    const x = Math.min(Math.max((v * 0.5 + 0.5) * 16, 0), 15.999);
    const i = Math.floor(x);
    return cosLerp(rimLobes[i], rimLobes[i + 1], x - i);
  };

  const theta = (u: number): number =>
    p.clawAngle +
    (p.bladeAngle - p.clawAngle) * smooth(uc - 0.1, uc + 0.22, u) +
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
  const depths = Float64Array.from({ length: Math.ceil(p.teeth) + 2 }, (_, k) => p.cut * (0.8 + 0.4 * hash(k, p.seed)));
  const wobble = Float64Array.from({ length: 65 }, (_, i) => 0.2 * Math.sin((i / 32 - 1) * 4.3 + p.seed));

  /** How far the notch cuts in at v (0 at a tooth's tip), in blade lengths. */
  const notch = (v: number): number => {
    const g = (v + 1) * 32;
    const gi = Math.min(Math.floor(g), 63);
    const x = ((v + 1) / 2) * p.teeth + wobble[gi] + (wobble[gi + 1] - wobble[gi]) * (g - gi);
    const k = Math.min(Math.max(Math.floor(x), 0), depths.length - 1);
    // Rounded scoops between teeth, not a saw's triangular notches: a real carnation rim is crenate-soft.
    return depths[k] * Math.sin(Math.PI * (x - Math.floor(x))) ** 1.35;
  };
  /** Where the rim is at v, as a fraction of the petal's length: a gentle arc, cut by the teeth, and never
   *  the same twice — a slow wobble keeps the rim from reading as a stamped scallop. */
  // The arc is round right to the sides (1 − √(1 − v²)), so the blade has no corners to stick out as spikes.
  const rimU = (v: number): number =>
    1 -
    bladeFrac *
      (0.4 * (1 - Math.sqrt(1 - Math.min(v * v, 1))) +
        notch(v) +
        0.05 * rimLobe(v) +
        0.012 * Math.sin(9.7 * Math.PI * v + finePhase));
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
      // Offset along the petal's normal: cupping, then the soft lobes.
      const bf = Math.min(1, Math.max(0, (u - uc) / (1 - uc)));
      // Cupped (one side a touch deeper than the other), twisted a little about the midrib so each side tucks
      // under one neighbour and over the other, like shingles, and bellied mid-blade like turgid tissue.
      let n = p.cup * hw * v * v * (1 + asym * v) + twist * hw * v * bf * bf;
      n += puff * hw * (1 - 0.3 * p.t) * Math.max(0, Math.sin(Math.PI * bf)) ** 1.5 * (1 - v * v);
      // Broad irregular lobes, swelling toward the rim; fine crinkle only at the edge.
      const env = smooth(0.18, 1, bf) * (0.45 + 0.55 * smooth(0.6, 1, bf));
      const uneven = 0.7 + 0.3 * Math.sin(v * 3.1 + p.seed);
      n += p.frill * hw * 0.12 * env * uneven * sampleLobe(v, bf);
      n += p.frill * hw * 0.055 * env * sampleLobe(v, bf, lobeGrid2, LOBE2_COLS, LOBE2_ROWS);
      // Longitudinal folds: broad pleats running along the blade (varying across it), as a real petal
      // folds between its veins. Without them the blade is one smooth sheet; with them the light breaks
      // into folded lobes. The phase drifts along the blade so the folds wander instead of striping, and
      // a finer second harmonic keeps the mid-blade from sitting as one polished ribbon.
      n += p.frill * hw * 0.135 * smooth(0.08, 0.55, bf) * Math.sin(Math.PI * 2.3 * v + foldPhase + 0.9 * bf);
      n += p.frill * hw * 0.035 * smooth(0.15, 0.7, bf) * Math.sin(Math.PI * 4.6 * v + foldPhase * 1.7 + 1.6 * bf);
      n += p.frill * hw * 0.022 * smooth(0.8, 1, bf) * Math.sin(Math.PI * 13 * v + finePhase + 3 * bf);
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
    material(s, v) {
      // Per-vertex variation (research round 2, E1): the claw and the midrib stay rough and matte,
      // the moist outer blade turns a little glossier, and the thinnest rim tissue lets the most
      // light through (thin drives the SSS attenuation/scale in the mesh look). Inner petals are
      // folded twice over at the heart, so they glow less than the exposed outer blade.
      const thin = smooth(0.55, 1, s) * (0.45 + 0.55 * p.t);
      return {
        roughness: 0.7 - 0.18 * smooth(0, 1, s) + 0.03 * (1 - Math.abs(v)) ** 2,
        thin,
        sheen: 0.25 + 0.3 * thin,
        clearcoat: 0.08 + 0.08 * thin,
      };
    },
    size: p.blade,
    fuzz: 1,
    closed: false,
    // Fine enough across for about ten points per finest crinkle (less for a background bloom).
    grid: (() => {
      const g = p.gridScale ?? 1;
      return [Math.max(10, Math.round(36 * g)), Math.max(90, Math.round(Math.max(280, Math.round(p.teeth * 10)) * g))] as [number, number];
    })(),
  };
}

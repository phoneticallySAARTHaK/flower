/**
 * The stand-in bloom's surface: six petals around a centre, three outer and three wider inner ones.
 * Made up for this test; the project's flower is the carnation, whose shape has its own ticket.
 */
import { seededRandom } from '../../experiment';
import { cross, normalize, scale, sub, type V3 } from './math';

export const PETALS_PER_BLOOM = 6;

export interface Bloom {
  x: number;
  y: number;
  yaw: number;
  pitch: number;
  scale: number;
}

export interface Spot {
  u: number;
  v: number;
  ru: number;
  rv: number;
}

export interface Petal {
  bloom: Bloom;
  /** Position in the bloom, 0–5. Petals with the same k share their spot pattern. */
  k: number;
  length: number;
  width: number;
  lift: number;
  azimuth: number;
  front: number;
  spots: Spot[];
}

export const BLOOM_LAYOUTS: Record<1 | 3, Bloom[]> = {
  1: [{ x: 0, y: 0, yaw: 0.35, pitch: 0.35, scale: 1.22 }],
  // Roughly where the Original's three open blooms sit in its 0:03 frame, and about as big, turned
  // partly away from the viewer as they are there.
  3: [
    { x: -1.0, y: 1.6, yaw: 0.55, pitch: 0.35, scale: 1.22 },
    { x: 1.1, y: 0.6, yaw: -0.6, pitch: 0.15, scale: 1.22 },
    { x: -0.9, y: -1.15, yaw: 0.45, pitch: 0.6, scale: 1.22 },
  ],
};

/** Half-width at the widest point, in petal lengths: three narrower outer petals, three wider inner ones. */
export const OUTER_WIDTH = 0.3;

export const INNER_WIDTH = 0.35;

/** Half the petal's width at `u` (0 at the base, 1 at the tip): a narrow claw, widest near 0.4, pointed tip. */
export function halfWidth(petal: Petal, u: number): number {
  return petal.width * 2.56 * Math.pow(u, 0.55) * Math.pow(1 - u, 0.85);
}

/**
 * A point on the petal surface. `u` runs base → tip (0–1), `v` edge → edge (−1…1).
 * Built in the petal's own frame (y along the petal, x across, z toward the viewer), then lifted out
 * of the throat, turned to its place around the bloom, and placed with the bloom.
 */
export function petalPoint(p: Petal, u: number, v: number, out: V3): V3 {
  const L = p.length;
  const hw = halfWidth(p, u);
  const x = hw * v;
  const y = L * u;
  const z =
    L * (0.1 * u - 0.75 * u * u) + // arches toward the viewer, then the tip curls back
    -0.5 * hw * v * v + // cupped: the edges sit behind the midrib
    0.035 * L * Math.sin(11 * v + 9 * u + p.k) * v * v * u + // wavy margin, stronger toward the tip
    -0.012 * L * Math.pow(1 - Math.abs(v), 12); // a groove along the midrib

  const cl = Math.cos(p.lift);
  const sl = Math.sin(p.lift);
  const y1 = y * cl - z * sl;
  const z1 = y * sl + z * cl;

  const ca = Math.cos(p.azimuth);
  const sa = Math.sin(p.azimuth);
  const x2 = x * ca - y1 * sa;
  const y2 = x * sa + y1 * ca;
  const z2 = z1 + p.front;

  const b = p.bloom;
  const cy = Math.cos(b.yaw);
  const sy = Math.sin(b.yaw);
  const x3 = x2 * cy + z2 * sy;
  const z3 = -x2 * sy + z2 * cy;
  const cp = Math.cos(b.pitch);
  const sp = Math.sin(b.pitch);
  const y4 = y2 * cp - z3 * sp;
  const z4 = y2 * sp + z3 * cp;

  out[0] = b.scale * x3 + b.x;
  out[1] = b.scale * y4 + b.y;
  out[2] = b.scale * z4;
  return out;
}

export function makePetals(blooms: Bloom[]): Petal[] {
  // One spot pattern per position in the bloom, shared by every bloom.
  const spotSets = Array.from({ length: PETALS_PER_BLOOM }, (_, k) => makeSpots(k));
  const petals: Petal[] = [];
  for (const bloom of blooms) {
    for (let k = 0; k < PETALS_PER_BLOOM; k++) {
      const inner = k % 2 === 1;
      petals.push({
        bloom,
        k,
        length: inner ? 0.95 : 1,
        width: inner ? INNER_WIDTH : OUTER_WIDTH,
        lift: inner ? 0.65 : 0.55,
        azimuth: (k * Math.PI) / 3 + 0.26,
        front: inner ? 0.012 : 0,
        spots: spotSets[k],
      });
    }
  }
  return petals;
}

export function makeSpots(k: number): Spot[] {
  const random = seededRandom(100 + k);
  const width = k % 2 === 1 ? INNER_WIDTH : OUTER_WIDTH;
  const probe = { width } as Petal;
  return Array.from({ length: 140 }, () => {
    const u = 0.12 + 0.62 * random();
    const v = (random() * 2 - 1) * 0.75;
    const r = 0.0035 + 0.005 * random(); // spot radius, in petal lengths
    return { u, v, ru: 1.5 * r, rv: r / Math.max(halfWidth(probe, u), 0.02) };
  });
}

/** Picks a u with probability in proportion to the petal's width there, so dots spread evenly. */
export function randomU(p: Petal, random: () => number): number {
  for (;;) {
    const u = random();
    if (random() * p.width < halfWidth(p, u)) return u;
  }
}

/** Calls `visit` for `perPetal` random surface points on every petal, with position, normal and the u/v tangents. */
export function sampleSurface(
  petals: Petal[],
  perPetal: number,
  random: () => number,
  visit: (p: Petal, u: number, v: number, pos: V3, normal: V3, tu: V3, tv: V3) => void,
): void {
  const pos: V3 = [0, 0, 0];
  const pu: V3 = [0, 0, 0];
  const pv: V3 = [0, 0, 0];
  const e = 1e-3;
  for (const p of petals) {
    for (let i = 0; i < perPetal; i++) {
      const u = Math.min(randomU(p, random), 1 - 2 * e);
      const v = random() * 2 - 1;
      petalPoint(p, u, v, pos);
      petalPoint(p, u + e, v, pu);
      const sv = v + e > 1 ? -e : e;
      petalPoint(p, u, v + sv, pv);
      const tu = normalize(sub(pu, pos));
      const tv = normalize(scale(sub(pv, pos), Math.sign(sv)));
      visit(p, u, v, pos, normalize(cross(tu, tv)), tu, tv);
    }
  }
}

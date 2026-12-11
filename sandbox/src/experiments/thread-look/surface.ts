/**
 * What a look draws: a list of surfaces. A petal, the calyx, a scale and the stem are each one surface.
 * The looks only see this interface, so the flower behind it can change freely.
 *
 * A surface is a function from (s, v) to a point in the world, like a sheet of fabric with a grid
 * printed on it: s runs 0 at the base → 1 at the outer edge, and v runs −1 → 1 across (or around, for a
 * tube). Sampling is shared out by real area, so marks spread evenly however the sheet is stretched.
 */
import { cross, normalize, sub, type V3 } from './math';

/**
 * How a surface's material varies across it, for the Solid mesh look (research round 2, E1):
 * one constant for the whole flower reads "airbrushed", so roughness, sheen, clearcoat and the
 * subsurface-scattering strength are carried per vertex instead. All values 0–1.
 */
export interface SurfaceMaterial {
  /** Surface roughness: moist rims a little glossier (low), claw and veins rougher (high). */
  roughness: number;
  /** Tissue thinness: 0 thick/opaque (paper, calyx) → 1 thinnest petal rim, where light glows through most. */
  thin: number;
  /** Velvet sheen amount, strongest at grazing angles on the outer blade. */
  sheen: number;
  /** Faint clearcoat: the waxy moisture film, stronger on green waxy parts than on petals. */
  clearcoat: number;
}

export interface Surface {
  /** World position at (s, v). */
  point(s: number, v: number, out: V3): V3;
  /**
   * The printed colour in sRGB (0–1) at (s, v), before light. `back` picks the other face: a petal's
   * lower side, the inside of a tube. The front is the side the normal ∂s × ∂v points to.
   */
  color(s: number, v: number, back: boolean, out: V3): V3;
  /** How much light reaches (s, v), 0–1: lower in crevices deep in the bloom. */
  light(s: number, v: number): number;
  /**
   * Optional per-point material variation for the Solid mesh look. Omitted surfaces get the
   * mesh look's generic matte defaults (no translucency glow).
   */
  material?(s: number, v: number): SurfaceMaterial;
  /** A typical length in world units, for stitch and fuzz lengths. */
  size: number;
  /** Fuzz on the edges, relative to a petal's (1). 0 means no fuzz. */
  fuzz: number;
  /** v = −1 and v = 1 meet (a tube), so there are no side edges. */
  closed: boolean;
  /** Grid for the Solid mesh look: cells along s and across v. */
  grid: [number, number];
}

/** A surface with its area worked out, ready to sample. */
export interface Measured {
  surface: Surface;
  area: number;
  /**
   * Cumulative cell weights over an NS × NV grid: area × how lit the cell is (with a floor), so marks
   * thin out in the shadows, where they're mostly hidden behind other surfaces anyway.
   */
  cdf: Float64Array;
  /** The last entry of `cdf`. */
  weight: number;
  /** Cumulative edge-segment lengths: first NV segments of the outer edge (s = 1), then the sides. */
  edgeCdf: Float64Array;
  edgeLength: number;
  /** Mean length of a line of constant v (base → edge) and of constant s (across). */
  lengthS: number;
  lengthV: number;
}

const NS = 12;
const NV = 32;

function triangleArea(a: V3, b: V3, c: V3): number {
  const n = cross(sub(b, a), sub(c, a));
  return 0.5 * Math.hypot(n[0], n[1], n[2]);
}

function dist(a: V3, b: V3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export function measure(surface: Surface): Measured {
  const grid: V3[][] = [];
  for (let i = 0; i <= NS; i++) {
    const row: V3[] = [];
    for (let j = 0; j <= NV; j++) row.push(surface.point(i / NS, (j / NV) * 2 - 1, [0, 0, 0]));
    grid.push(row);
  }
  const cdf = new Float64Array(NS * NV);
  let area = 0;
  let weight = 0;
  for (let i = 0; i < NS; i++) {
    for (let j = 0; j < NV; j++) {
      const a = grid[i][j];
      const b = grid[i + 1][j];
      const c = grid[i + 1][j + 1];
      const d = grid[i][j + 1];
      const cell = triangleArea(a, b, c) + triangleArea(a, c, d);
      area += cell;
      weight += cell * (0.25 + 0.75 * surface.light((i + 0.5) / NS, ((j + 0.5) / NV) * 2 - 1));
      cdf[i * NV + j] = weight;
    }
  }
  const sides = surface.closed ? 0 : 2 * NS;
  const edgeCdf = new Float64Array(NV + sides);
  let edge = 0;
  for (let j = 0; j < NV; j++) edgeCdf[j] = edge += dist(grid[NS][j], grid[NS][j + 1]);
  for (let i = 0; i < sides / 2; i++) edgeCdf[NV + i] = edge += dist(grid[i][0], grid[i + 1][0]);
  for (let i = 0; i < sides / 2; i++) edgeCdf[NV + NS + i] = edge += dist(grid[i][NV], grid[i + 1][NV]);
  let lengthS = 0;
  for (let j = 0; j <= NV; j++) for (let i = 0; i < NS; i++) lengthS += dist(grid[i][j], grid[i + 1][j]);
  let lengthV = 0;
  for (let i = 0; i <= NS; i++) for (let j = 0; j < NV; j++) lengthV += dist(grid[i][j], grid[i][j + 1]);
  return {
    surface,
    area,
    cdf,
    weight,
    edgeCdf,
    edgeLength: edge,
    lengthS: lengthS / (NV + 1),
    lengthV: lengthV / (NS + 1),
  };
}

/** The first index whose cumulative value is above x. */
function pick(cdf: Float64Array, x: number): number {
  let lo = 0;
  let hi = cdf.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cdf[mid] > x) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/** Position, unit normal (∂s × ∂v), and the unit tangents along s and v, by small steps. */
export function frame(surface: Surface, s: number, v: number, pos: V3, normal: V3, ts: V3, tv: V3): void {
  const e = 1e-3;
  const ps: V3 = [0, 0, 0];
  const pv: V3 = [0, 0, 0];
  surface.point(s, v, pos);
  const ds = s + e > 1 ? -e : e;
  const dv = v + e > 1 ? -e : e;
  surface.point(s + ds, v, ps);
  surface.point(s, v + dv, pv);
  const a = normalize(sub(ps, pos));
  const b = normalize(sub(pv, pos));
  for (let k = 0; k < 3; k++) {
    ts[k] = a[k] * Math.sign(ds);
    tv[k] = b[k] * Math.sign(dv);
  }
  const n = normalize(cross(ts, tv));
  normal[0] = n[0];
  normal[1] = n[1];
  normal[2] = n[2];
}

/** How many of `total` marks each surface gets, by lit area, with random rounding so small surfaces aren't starved. */
export function shareByArea(measured: Measured[], total: number, random: () => number): number[] {
  const weight = measured.reduce((sum, m) => sum + m.weight, 0);
  return measured.map((m) => Math.floor((total * m.weight) / weight + random()));
}

export type Visit = (surface: Surface, s: number, v: number, pos: V3, normal: V3, ts: V3, tv: V3) => void;

/** Calls `visit` for about `total` random points spread by lit area over all the surfaces. */
export function sampleSurfaces(measured: Measured[], total: number, random: () => number, visit: Visit): void {
  const pos: V3 = [0, 0, 0];
  const normal: V3 = [0, 0, 0];
  const ts: V3 = [0, 0, 0];
  const tv: V3 = [0, 0, 0];
  const counts = shareByArea(measured, total, random);
  measured.forEach((m, k) => {
    for (let n = 0; n < counts[k]; n++) {
      const cell = pick(m.cdf, random() * m.weight);
      const i = Math.floor(cell / NV);
      const j = cell % NV;
      const s = Math.min((i + random()) / NS, 1 - 1e-4);
      const v = ((j + random()) / NV) * 2 - 1;
      frame(m.surface, s, v, pos, normal, ts, tv);
      visit(m.surface, s, v, pos, normal, ts, tv);
    }
  });
}

export type EdgeVisit = (surface: Surface, s: number, v: number, pos: V3, out: V3, normal: V3) => void;

/**
 * Calls `visit` for about `total` random points on the surfaces' edges, shared out by edge length × fuzz.
 * `out` points away from the surface across the edge.
 */
export function sampleEdges(measured: Measured[], total: number, random: () => number, visit: EdgeVisit): void {
  const fuzzy = measured.filter((m) => m.surface.fuzz > 0);
  const weight = fuzzy.reduce((sum, m) => sum + m.edgeLength * m.surface.fuzz, 0);
  const pos: V3 = [0, 0, 0];
  const normal: V3 = [0, 0, 0];
  const ts: V3 = [0, 0, 0];
  const tv: V3 = [0, 0, 0];
  for (const m of fuzzy) {
    const count = Math.floor((total * m.edgeLength * m.surface.fuzz) / weight + random());
    for (let n = 0; n < count; n++) {
      const seg = pick(m.edgeCdf, random() * m.edgeLength);
      let s: number;
      let v: number;
      let out: V3;
      if (seg < NV) {
        s = 1;
        v = ((seg + random()) / NV) * 2 - 1;
        frame(m.surface, s, v, pos, normal, ts, tv);
        out = ts;
      } else {
        const side = seg < NV + NS ? -1 : 1;
        s = (((seg - NV) % NS) + random()) / NS;
        v = side;
        frame(m.surface, s, v, pos, normal, ts, tv);
        out = [tv[0] * side, tv[1] * side, tv[2] * side];
      }
      visit(m.surface, s, v, pos, out, normal);
    }
  }
}

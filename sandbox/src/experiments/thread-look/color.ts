/** Colours and lighting: the petal's printed pattern and how bright the light makes a surface. */
import type { Petal } from './petals';
import { mix3, normalize, smooth, toLinear, type V3 } from './math';

// Colours picked by eye from the Original's frame, in sRGB.
const CRIMSON: V3 = [0.62, 0.04, 0.24];
const PINK: V3 = [0.93, 0.16, 0.52];
const MARGIN: V3 = [1.0, 0.93, 0.97];
const TIP: V3 = [0.97, 0.75, 0.88];
const THROAT: V3 = [0.78, 0.86, 0.3];
const SPOT: V3 = [0.4, 0.02, 0.14];
const LIGHT = normalize([-0.35, 0.55, 0.75]);

/** The petal's printed colour at (u, v), before light: midrib crimson → pink → white margin, a green throat, dark spots. */
export function baseColor(p: Petal, u: number, v: number, out: V3): V3 {
  const av = Math.abs(v);
  mix3(CRIMSON, PINK, smooth(0, 0.75, av), out);
  mix3(out, MARGIN, smooth(0.8, 0.97, av), out);
  mix3(out, TIP, smooth(0.86, 1, u), out);
  // A green-yellow throat that runs out along the midrib as a streak.
  mix3(out, THROAT, Math.max(smooth(0.2, 0.04, u) * (1 - 0.6 * av), smooth(0.45, 0.1, u) * smooth(0.22, 0.05, av)), out);
  for (const s of p.spots) {
    const du = (u - s.u) / s.ru;
    const dv = (v - s.v) / s.rv;
    if (du * du + dv * dv < 1) {
      out[0] = SPOT[0];
      out[1] = SPOT[1];
      out[2] = SPOT[2];
      break;
    }
  }
  return out;
}

/** How bright the light makes a surface with this normal (lit from both sides), darker toward the petal base. */
export function lightAt(n: V3, u: number): number {
  const lambert = Math.abs(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
  return (0.3 + 0.7 * lambert) * (0.55 + 0.45 * smooth(0, 0.2, u));
}

/** The colour a dot or stitch gets: printed colour × light × ±15% grain, with 4% bright specks. In linear RGB. */
export function shadedColor(p: Petal, u: number, v: number, normal: V3, random: () => number, out: V3): V3 {
  baseColor(p, u, v, out);
  const shade = lightAt(normal, u) * (0.85 + 0.3 * random()) * (random() < 0.04 ? 1.5 : 1);
  for (let c = 0; c < 3; c++) out[c] = Math.min(1, toLinear(out[c]) * shade);
  return out;
}

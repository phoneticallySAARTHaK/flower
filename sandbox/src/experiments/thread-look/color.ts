/** Light and grain: how bright a mark is, on top of the surface's printed colour. */
import type { Surface } from './surface';
import { normalize, toLinear, type V3 } from './math';

const LIGHT = normalize([-0.35, 0.55, 0.75]);

/** How bright the light makes a surface with this normal, lit from both sides. */
export function lightAt(n: V3): number {
  return 0.15 + 0.85 * Math.abs(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
}

/**
 * A mark's colour on each face of the surface: printed colour × light × ±15% grain, with 4% bright
 * specks. In linear RGB. The shader shows `front` or `back` depending on which face the camera sees.
 */
export function markColors(surface: Surface, s: number, v: number, normal: V3, random: () => number, front: V3, back: V3): void {
  const shade = lightAt(normal) * surface.light(s, v) * (0.85 + 0.3 * random()) * (random() < 0.04 ? 1.5 : 1);
  surface.color(s, v, false, front);
  surface.color(s, v, true, back);
  for (let c = 0; c < 3; c++) {
    front[c] = Math.min(1, toLinear(front[c]) * shade);
    back[c] = Math.min(1, toLinear(back[c]) * shade);
  }
}

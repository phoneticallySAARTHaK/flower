/**
 * A whole carnation as surfaces: petals packed on the receptacle, the calyx, four epicalyx scales and
 * the stem. Petal n of N gets t = n / (N − 1), 0 innermost → 1 outermost, and its size, angle and cup
 * follow from t, as in the spiral-packing models of dense flower heads (modelling-methods findings).
 */
import { seededRandom } from '../../../experiment';
import type { Surface } from '../surface';
import { smooth } from '../math';
import { calyxSurface, epicalyxSurface, stemSurface, type CalyxSpec } from './calyx';
import { petalSurface } from './petal';
import { type Placement, placer } from './place';
import { type CarnationSettings, FORMS } from './settings';

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)); // 137.5°

/** Where the blooms sit: one in the middle, or three spread over the frame. */
export const LAYOUTS: Record<1 | 3, Placement[]> = {
  1: [{ x: 0, y: 0.55, z: 0, tilt: 0.85, turn: 0.2, spin: 0 }],
  3: [
    { x: -0.85, y: 1.45, z: 0, tilt: 0.75, turn: 0.45, spin: 1 },
    { x: 0.95, y: 0.5, z: -0.2, tilt: 0.95, turn: -0.45, spin: 2 },
    { x: -0.6, y: -0.85, z: 0.15, tilt: 0.7, turn: 0.15, spin: 3 },
  ],
};

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

export function carnationSurfaces(settings: CarnationSettings, blooms: 1 | 3): Surface[] {
  return LAYOUTS[blooms].flatMap((placement, b) => bloomSurfaces(settings, placement, seededRandom(settings.seed * 101 + b * 7)));
}

function bloomSurfaces(settings: CarnationSettings, placement: Placement, random: () => number): Surface[] {
  const form = FORMS[settings.form] ?? FORMS[0];
  const place = placer(placement);
  const o = settings.opening;
  const calyx: CalyxSpec = {
    radius: form.calyxRadius,
    length: settings.calyx * 2 * form.calyxRadius,
    opening: o,
    spin: random() * Math.PI * 2,
  };
  const outerBlade = form.diameter / 2 - 0.9 * calyx.radius;
  // The bloom is a ball: a petal leaving the calyx mouth at angle θ from the axis is as long as the way out to a
  // sphere centred a little above the mouth, so upright inner petals are long enough to dome the top.
  const R = form.diameter / 2;
  const h = 0.25 * R;
  const reach = (theta: number): number => h * Math.cos(theta) + Math.sqrt(R * R - (h * Math.sin(theta)) ** 2) - 0.9 * calyx.radius;
  // Outer petals go from upright in the bud to about 45°, 90° and 120° from the axis as the bloom opens.
  const outerAngle = mix(0.12, 2.15, o);
  const innerAngle = mix(0.03, 0.5, o);
  // Petals sit folded small inside the bud and grow out as it opens.
  const grow = 0.2 + 0.8 * smooth(0, 0.55, o);
  const n = Math.max(1, Math.round(settings.petals));
  const phase = random() * Math.PI * 2;
  const surfaces: Surface[] = [];

  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 1;
    const ring = Math.floor(i / 5);
    const azimuth =
      settings.rings >= 0.5
        ? (((i % 5) + 0.5 * (ring % 2)) * 2 * Math.PI) / 5 + 0.12 * (random() - 0.5) + phase
        : i * GOLDEN_ANGLE + phase;
    // The claw starts on the receptacle deep in the calyx and leaves the mouth further out the later the petal.
    const r0 = 0.55 * calyx.radius * Math.sqrt(t);
    const z0 = -0.8 * calyx.length + 0.05 * calyx.length * (1 - t);
    const mouth = calyx.radius * (0.3 + 0.6 * t);
    const hidden = Math.hypot(mouth - r0, z0);
    // Only a little jitter, so the layers stay in order and don't cut through each other.
    const bladeAngle = mix(innerAngle, outerAngle, t ** form.centre) + 0.04 * (random() - 0.5);
    const blade = reach(bladeAngle) * (form.innerBlade + (1 - form.innerBlade) * t) * (0.92 + 0.16 * random()) * grow;
    surfaces.push(
      petalSurface(
        {
          azimuth,
          r0,
          z0,
          claw: hidden + 0.03 * outerBlade,
          blade,
          // Broad enough that neighbours overlap and hide each other's straight sides; only the ruffled rims show.
          halfWidth: blade * 0.85 * (0.92 + 0.16 * random()),
          hidden,
          clawAngle: Math.atan2(mouth - r0, -z0),
          bladeAngle,
          // Outer petals roll outward at the tip; inner ones fold in over the centre instead of leaving a hole.
          curl: 0.55 * o * t * t - 1.1 * (1 - t) ** 2 * smooth(0.2, 0.7, o),
          // Shallow: neighbouring layers sit only about a tenth of a unit apart, and deeper cups cut through them.
          cup: 0.06 + 0.1 * (1 - t),
          // Inner petals are more crumpled than the broad outer ones.
          frill: settings.frill * (1 + 0.6 * (1 - t)) * (0.8 + 0.4 * random()),
          teeth: Math.max(4, Math.round(settings.teeth * Math.sqrt(blade / (outerBlade * grow)) * (0.85 + 0.3 * random()))),
          cut: settings.cut,
          pattern: settings.pattern,
          t,
          seed: random() * 1000,
        },
        place,
      ),
    );
  }

  surfaces.push(calyxSurface(calyx, place));
  for (let k = 0; k < 4; k++) surfaces.push(epicalyxSurface(calyx, k, place));
  surfaces.push(stemSurface(calyx, 0.38 * calyx.radius, 1.3 * form.diameter, place));
  return surfaces;
}

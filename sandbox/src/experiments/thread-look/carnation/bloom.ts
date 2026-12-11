/**
 * A whole carnation as surfaces: petals packed on the receptacle, the calyx, four epicalyx scales and
 * the stem. Petal n of N gets t = n / (N − 1), 0 innermost → 1 outermost, and its size, angle and cup
 * follow from t, as in the spiral-packing models of dense flower heads (modelling-methods findings).
 */
import { seededRandom } from '../../../experiment';
import type { Surface } from '../surface';
import { smooth, type V3 } from '../math';
import { oddRedAsters } from './aster';
import { coneSurface } from './cone';
import { petalColor } from './colour';
import { PAPER_INSIDE, PAPER_WHITE } from './patterns/palette';
import { calyxSurface, epicalyxSurface, leafSurface, stemSurface, type CalyxSpec } from './calyx';
import { petalSurface } from './petal';
import { type Placement, placer } from './place';
import { type CarnationSettings, FORMS } from './settings';

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)); // 137.5°

/** Where the one bloom sits. */
const PLACEMENT: Placement = { x: 0, y: 0.55, z: 0, tilt: 0.85, turn: 0.2, spin: 0 };

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

interface BloomOpts {
  /** Mesh-grid density for this bloom (background blooms in a bouquet use less). */
  gridScale?: number;
  /** Stem length in bloom-local units; a bouquet bloom's stem reaches the shared root point instead. */
  stemLength?: number;
  /** How much the stem bows sideways (1 = a single stem's gentle curve; a bouquet's stems bow less so they meet). */
  bowScale?: number;
  /** Whether the stem carries its two leaves (false inside a paper cone, where they would poke through). */
  leaves?: boolean;
}

/** Where a bouquet's stems meet, below the frame: every bloom's axis points away from here, so they converge. */
const ROOT: [number, number, number] = [0, -3.3, -1.3];
/** The odd-red cones' gathering points, just behind and below each mouth: the blooms face the viewer and up, as in the photo. */
const ROOT_FG: [number, number, number] = [0.1, -0.9, -1.6];
const ROOT_BG: [number, number, number] = [-0.4, 0.2, -2.8];
const hash01 = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const clamp01 = (x: number): number => Math.min(1, Math.max(0.05, x));

export function carnationSurfaces(settings: CarnationSettings): Surface[] {
  const count = Math.min(5, Math.max(1, Math.round(settings.blooms || 1)));
  if (count === 1) return bloomSurfaces(settings, PLACEMENT, seededRandom(settings.seed * 101));
  // A small bouquet: a hero bloom front-right (the orange-2 pair's right flower), a slightly smaller one
  // back-left, then fuller members behind. Each bloom keeps the variant's colour and form (unless the slot
  // says otherwise) but turns, opens and sizes a little differently, and is drawn coarser the further back
  // it sits, so three blooms cost about as much as one and a half.
  const table: { c: [number, number, number]; scale: number; dOpen: number; petals: number; frill: number; grid: number; form?: number; pattern?: number }[] = [
    { c: [0.62, 0.32, 0.4], scale: 1, dOpen: 0, petals: 1, frill: 1, grid: 1 },
    { c: [-0.78, 0.92, -0.3], scale: 0.87, dOpen: -0.1, petals: 0.9, frill: 1.1, grid: 0.65 },
    { c: [0.1, 1.45, -0.8], scale: 0.82, dOpen: -0.24, petals: 1, frill: 0.9, grid: 0.4, form: 1 },
    { c: [-1.15, 0.45, -0.85], scale: 0.8, dOpen: -0.12, petals: 0.9, frill: 1.05, grid: 0.5 },
    { c: [1.05, 1.15, -0.75], scale: 0.72, dOpen: -0.3, petals: 1, frill: 0.95, grid: 0.4, form: 1 },
  ];
  // The odd-red bouquet (odd-red.jpg), replicated: coral hero front-right, the white bloom below-left
  // of it, then the second bouquet's yellow and white blooms behind at the top. Each slot carries its
  // own pattern (6 coral, 7 cream white, 8 yellow); the paper cones are added after the loop.
  const coralTable: typeof table = [
    { c: [0.55, 0.5, 0.42], scale: 1.02, dOpen: 0, petals: 1, frill: 1, grid: 1, pattern: 6 },
    { c: [-0.05, -0.38, -0.52], scale: 0.8, dOpen: -0.05, petals: 0.95, frill: 1, grid: 0.7, pattern: 7 },
    { c: [-0.95, 1.15, -0.75], scale: 0.88, dOpen: -0.12, petals: 0.9, frill: 1.05, grid: 0.42, pattern: 8 },
    { c: [0.12, 1.28, -0.95], scale: 0.75, dOpen: -0.18, petals: 0.9, frill: 1.05, grid: 0.38, pattern: 7 },
    { c: [-1.25, 0.45, -0.7], scale: 0.7, dOpen: -0.2, petals: 1, frill: 1.05, grid: 0.45, pattern: 8 },
  ];
  const slots = settings.pattern === 6 ? coralTable : table;
  const surfaces: Surface[] = [];
  for (let i = 0; i < count; i++) {
    const slot = slots[i];
    const seed = settings.seed + i * 37;
    const formIndex = slot.form ?? settings.form;
    const form = FORMS[formIndex] ?? FORMS[0];
    const s: CarnationSettings = {
      ...settings,
      form: formIndex,
      seed,
      opening: clamp01(settings.opening + slot.dOpen),
      petals: Math.max(8, Math.round((slot.form !== undefined ? form.petals : settings.petals) * slot.petals)),
      frill: settings.frill * slot.frill,
      teeth: Math.max(4, Math.round(settings.teeth * (0.85 + 0.3 * hash01(seed * 3.1)))),
      cut: settings.cut * (0.85 + 0.3 * hash01(seed * 5.7)),
      pattern: slot.pattern ?? settings.pattern,
    };
    // Axis away from the root point (placer maps the axis to (cos tilt·sin turn, sin tilt, cos tilt·cos turn)),
    // so this bloom's stem runs back down to where the others meet. The coral cone slots gather at their
    // cone mouths instead, which turns their faces toward the viewer.
    const root = settings.pattern === 6 ? (i < 2 ? ROOT_FG : ROOT_BG) : ROOT;
    const d = [slot.c[0] - root[0], slot.c[1] - root[1], slot.c[2] - root[2]];
    const dist = Math.hypot(d[0], d[1], d[2]);
    const tilt = Math.asin(Math.min(1, Math.max(-1, d[1] / dist))) + (hash01(seed * 7.3) - 0.5) * 0.08;
    const turn = Math.atan2(d[0], d[2]) + (hash01(seed * 9.7) - 0.5) * 0.08;
    const calyxLen = s.calyx * 2 * form.calyxRadius;
    // In the odd-red cones the stems end inside the paper, gathered toward its point; a stem that ran on
    // to the shared root would poke out below the cone in mid-air. So the coral slots get short stems
    // that stop inside the mouth, hidden by the cone's front wall.
    const stemLength =
      settings.pattern === 6
        ? (i < 2 ? 1.05 : 0.85) / slot.scale
        : Math.max(0.6, (dist + 1.5) / slot.scale - 1.02 * calyxLen);
    const placement: Placement = {
      x: slot.c[0],
      y: slot.c[1],
      z: slot.c[2],
      tilt,
      turn,
      spin: hash01(seed * 11.3) * Math.PI * 2,
      scale: slot.scale,
    };
    surfaces.push(
      ...bloomSurfaces(s, placement, seededRandom(seed * 101), {
        gridScale: slot.grid,
        stemLength,
        bowScale: 0.3,
        // Inside a paper cone there is no room for a stem's leaves to spread without poking through the paper.
        leaves: settings.pattern !== 6,
      }),
    );
  }
  if (settings.pattern === 6) {
    // The paper cones the odd-red bouquets are wrapped in: the foreground cone gathers the coral and
    // white blooms' stems to a point below-right; the background cone (from the third bloom) sits
    // behind it at the top, its dark mouth showing above the yellow bloom.
    // Axes aimed down-right and toward the viewer, as the held cones are in the photo: the camera then
    // sees the white front wall as a wrapping triangle and the dark mouth crescent behind the blooms.
    // Mouths sit behind the blooms and open toward the viewer (dark interior behind the flowers, as in
    // the photo); the axes run down-right away from the camera to their points, out of the frame's corner.
    surfaces.push(coneSurface({ mouth: [0.0, -0.2, -0.68], apex: [1.7, -2.3, -1.15], radius: 1.3, phase: 2.4, outside: PAPER_WHITE, inside: PAPER_INSIDE }));
    if (count >= 3) {
      surfaces.push(coneSurface({ mouth: [-0.55, 1.5, -1.15], apex: [0.45, -1.0, -2.3], radius: 1.35, phase: 0.9, outside: PAPER_WHITE, inside: PAPER_INSIDE }));
    }
    // The purple aster fillers rising out of both cones, as in the photo.
    surfaces.push(...oddRedAsters(count >= 3));
  }
  return surfaces;
}

/**
 * The tight knot of innermost petals at the calyx mouth: a small folded dome in the petal's own colour.
 * The innermost drawn petals ring it but do not always meet over the centre, and without the knot the
 * green mouth of the calyx shows through as a speck when the bloom is open. Low and scalloped, it reads
 * as the folded heart of the bloom rather than a cap, and it sinks as the bloom closes into a bud.
 */
function heartSurface(calyx: CalyxSpec, pattern: number, opening: number, seed: number, place: (x: number, y: number, z: number, out: V3) => V3): Surface {
  const rBase = 0.92 * calyx.radius;
  const height = calyx.radius * (1.0 + 1.9 * smooth(0.2, 0.7, opening));
  const z0 = -0.35 * calyx.radius;
  const fold = (phi: number): number => 1 + 0.16 * Math.sin(5 * phi + seed) + 0.07 * Math.sin(11 * phi + seed * 1.7);
  return {
    point(s, v, out) {
      const phi = -Math.PI * v + calyx.spin; // minus, as in the calyx, so the front face points outward
      const r = rBase * Math.pow(Math.max(Math.cos((s * Math.PI) / 2), 0), 0.7) * fold(phi);
      const z = z0 + height * Math.sin((s * Math.PI) / 2) + height * 0.08 * Math.sin(6 * phi + seed) * Math.sin(s * Math.PI);
      return place(r * Math.cos(phi), r * Math.sin(phi), z, out);
    },
    color(s, v, back, out) {
      const phi = -Math.PI * v + calyx.spin;
      // Mid-blade colour, not the deep throat: through the gaps in the knot the photo shows coral
      // petal faces, not a dark hole, so the dome must not render as the pattern's heart colour.
      return petalColor(pattern, 0.55 + 0.25 * s, 0.6, Math.sin(phi + seed), back, 0, seed * 4.43, out);
    },
    light(s) {
      return 0.5 + 0.5 * s;
    },
    material() {
      // Folded petal tissue like the outer blade's mid-blade: matte-shiny, glowing only a little.
      return { roughness: 0.62, thin: 0.35, sheen: 0.35, clearcoat: 0.1 };
    },
    size: height + rBase,
    fuzz: 0,
    closed: true,
    grid: [16, 40],
  };
}

function bloomSurfaces(settings: CarnationSettings, placement: Placement, random: () => number, opts: BloomOpts = {}): Surface[] {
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
    // The innermost petals keep to their spiral until they are long enough to cover the centre; the
    // irregularity grows outward, where a gap only shows another petal behind it.
    const jitter = 0.35 + 0.65 * t;
    const azimuth =
      settings.rings >= 0.5
        ? (((i % 5) + 0.5 * (ring % 2)) * 2 * Math.PI) / 5 + 0.24 * jitter * (random() - 0.5) + phase
        : i * GOLDEN_ANGLE + phase + 0.26 * jitter * (random() - 0.5);
    // The claw starts on the receptacle deep in the calyx and leaves the mouth further out the later the petal.
    const r0 = 0.55 * calyx.radius * Math.sqrt(t);
    const z0 = -0.8 * calyx.length + 0.05 * calyx.length * (1 - t);
    const mouth = calyx.radius * (0.3 + 0.6 * t);
    const hidden = Math.hypot(mouth - r0, z0);
    // Only a little jitter, so the layers stay in order and don't cut through each other.
    const bladeAngle = mix(innerAngle, outerAngle, t ** form.centre) + 0.08 * jitter * (random() - 0.5);
    // No bloom is radially symmetric: one side reaches further out, and the petals differ in length.
    const lopsided = 1 + (0.2 * Math.sin(3 * azimuth + 1.7) + 0.08 * Math.sin(7 * azimuth + phase)) * smooth(0.25, 1, t);
    // Length jitter too is kept small near the centre, so no short inner petal leaves the calyx mouth showing.
    const lenSpread = smooth(0.02, 0.3, t);
    const lenJitter = 0.94 - 0.14 * lenSpread + (0.12 + 0.28 * lenSpread) * random();
    // Innermost blades stop a little short of the ball too, so their tips ring the heart instead of crossing over it.
    const blade =
      reach(bladeAngle) * (form.innerBlade + (1 - form.innerBlade) * t) * lenJitter * lopsided * grow * (0.82 + 0.18 * smooth(0, 0.3, t));
    surfaces.push(
      petalSurface(
        {
          azimuth,
          r0,
          z0,
          claw: hidden + 0.03 * outerBlade,
          blade,
          // Measured whole-petal W/L is 0.52–0.70, so the base factor is 0.57 (it was 0.92, which made the
          // blades wider than long and read as foil); neighbours still overlap at the rims. The innermost
          // petals stay narrower still: upright fans as wide as the outer petals would lie flat across the
          // centre in long straight edges, where the real knot is a tight roll of narrow petals.
          halfWidth: blade * 0.57 * (0.88 + 0.24 * random()) * (0.55 + 0.45 * smooth(0, 0.35, t)),
          hidden,
          clawAngle: Math.atan2(mouth - r0, -z0),
          bladeAngle,
          // Outer petals roll gently outward at the tip; inner ones tuck in over the centre — enough to meet
          // and cover the mouth of the calyx, not so much that they fold back into shards. Every petal's curl
          // and cup differ a little, as living petals do.
          // The innermost petals fold further in over the centre (the extra term dies out by t = 0.3), so their
          // tips tuck down over the heart instead of spearing across it as upright planes.
          curl: (0.38 * o * t * t - (0.38 + 0.5 * (1 - smooth(0, 0.3, t)) ** 2) * (1 - t) ** 2 * smooth(0.2, 0.7, o)) * (0.75 + 0.5 * random()),
          // Shallow: neighbouring layers sit only about a tenth of a unit apart, and deeper cups cut through them.
          // The innermost petals cup a little deeper, rolling the narrow knot up instead of leaving it flat.
          cup: (0.06 + 0.1 * (1 - t)) * (0.7 + 0.6 * random()) * (1 + 0.55 * (1 - smooth(0, 0.3, t))),
          // Crumple grows outward: in the photos the broad outer petals are the most ruffled part of the head.
          frill: settings.frill * (0.92 + 0.28 * t) * (0.82 + 0.36 * random()),
          teeth: Math.max(4, Math.round(settings.teeth * Math.sqrt(blade / (outerBlade * grow)) * (0.85 + 0.3 * random()))),
          cut: settings.cut,
          pattern: settings.pattern,
          t,
          seed: random() * 1000,
          gridScale: opts.gridScale,
        },
        place,
      ),
    );
  }

  // The knot is a double's heart; an open single's centre stays open (night.jpeg), calyx mouth and all.
  if (n >= 20) surfaces.push(heartSurface(calyx, settings.pattern, o, settings.seed * 12.9, place));
  surfaces.push(calyxSurface(calyx, place));
  for (let k = 0; k < 4; k++) surfaces.push(epicalyxSurface(calyx, k, place));
  // A single stem runs long enough to leave the frame at the default zoom: a cut stem ending in mid-air
  // is what makes the flower look like a floating cut-out. Two leaves at the upper nodes ground it further.
  const stemLength = opts.stemLength ?? 3.2 * form.diameter;
  const bowScale = opts.bowScale ?? 1;
  surfaces.push(stemSurface(calyx, 0.38 * calyx.radius, stemLength, place, bowScale));
  // A lone stem's leaves spread sideways (local ±x is screen left/right in the single placement);
  // in a bouquet each bloom is spun anyway, so theirs keep the random roll.
  if (opts.leaves ?? true) {
    const leafAz = opts.stemLength ? random() * Math.PI * 2 : 0.35;
    surfaces.push(leafSurface(calyx, stemLength, bowScale, 0.14, leafAz, form.diameter * 0.62 * (0.9 + 0.2 * random()), (random() - 0.5) * 0.9, place));
    surfaces.push(
      leafSurface(calyx, stemLength, bowScale, 0.36, leafAz + Math.PI * (0.8 + 0.4 * random()), form.diameter * 0.5 * (0.9 + 0.2 * random()), (random() - 0.5) * 0.9, place),
    );
  }
  return surfaces;
}

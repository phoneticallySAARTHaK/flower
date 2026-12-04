/**
 * PROTOTYPE, throwaway. Ticket: "Which rendering technique gives the thread look?"
 *
 * Four ways to draw the same stand-in lily bloom, switchable with `?variant=A|B|C|D`, the bar at the
 * bottom of the page, or the ← → keys:
 *
 *   A  Dots + hair lines: square dots drawn as instanced quads sized in pixels, plus 1 px blended
 *      strands on the petal edges. The Original's recipe, rebuilt for three.js's WebGPU renderer.
 *   B  1 px points: plain `Points` (always 1 px in WebGPU), so many more of them, and the same strands.
 *   C  Stitches: short instanced quads laid along the petal like long-and-short stitches, and edge
 *      strands as tapered quads that can be wider than 1 px and still blend.
 *   D  Solid mesh: one triangle mesh per petal, with the dots and grain faked in the fragment shader,
 *      and the same 1 px strands.
 *
 * Every variant also draws the Backdrop: 1 px grey lines at alpha 0.2 behind the bloom.
 *
 * The lily-like petal shape is a stand-in made up for this test. The project's flower is the carnation,
 * whose shape has its own ticket. Everything here is written from scratch: no code from the Original.
 *
 * Settings:
 *   ?blooms=3    three stand-in blooms laid out like the Original's frame (default 1)
 *   ?n=          dots per petal (default 20700: the Original's 373k points spread over 18 petals)
 *   ?m=          multiply every count (dots, strands, backdrop lines)
 *   ?size=       dot and stitch width in CSS px (default 2)
 *   ?sw=         strand width in CSS px for variant C (default 1.2)
 *   ?blend=add   additive strands instead of normal alpha blending
 *   ?still       no sway (for screenshots)
 *   ?zoom=4&at=x,y   move the camera in on one spot (world units; a bloom is about 2.4 across)
 *   ?bench      run A–D at 0.5×, 1×, 2× and 3.4× the Original's whole-bouquet budget and print a
 *                table of median frame rates. ?bench=C runs only C (scripts/bench.mjs runs each
 *                variant in a fresh page, so no variant pays for freeing the one before it)
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LineBasicNodeMaterial,
  LineSegments,
  Mesh,
  MeshBasicNodeMaterial,
  NormalBlending,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsNodeMaterial,
  RGBAFormat,
  Scene,
  SRGBColorSpace,
} from 'three/webgpu';
import {
  attribute,
  cameraProjectionMatrix,
  dot,
  float,
  floor,
  fract,
  length,
  max,
  mix,
  modelViewMatrix,
  positionGeometry,
  positionLocal,
  screenDPR,
  select,
  sin,
  step,
  texture,
  uniform,
  varying,
  vec2,
  vec3,
  vec4,
  viewportSize,
} from 'three/tsl';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { type Experiment, type ExperimentFactory, numberParam, seededRandom } from '../experiment';

// Prototype: TSL node types are kept loose.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type V3 = [number, number, number];
type VariantKey = 'A' | 'B' | 'C' | 'D';

const VARIANT_KEYS: VariantKey[] = ['A', 'B', 'C', 'D'];
const VARIANT_NAMES: Record<VariantKey, string> = {
  A: 'dots + hair lines',
  B: '1 px points',
  C: 'stitches',
  D: 'solid mesh',
};

/** The Original's whole-bouquet counts, from the research on its code. */
const ORIGINAL = { points: 373_000, strands: 16_200, backdrop: 6_000 };
const PETALS_PER_BLOOM = 6;
/** Above this, a bench step is skipped: generating it takes seconds and hundreds of MB. */
const MAX_PRIMITIVES = 4_000_000;

interface Settings {
  variant: VariantKey;
  blooms: 1 | 3;
  dotsPerPetal: number;
  strandsPerPetal: number;
  backdropPerBloom: number;
  size: number;
  strandWidth: number;
  additive: boolean;
  pixelRatio: number;
}

// ---------------------------------------------------------------------------------------------
// The stand-in bloom: six petals around a centre, three outer and three wider inner ones.

interface Bloom {
  x: number;
  y: number;
  yaw: number;
  pitch: number;
  scale: number;
}

interface Spot {
  u: number;
  v: number;
  ru: number;
  rv: number;
}

interface Petal {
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

const BLOOM_LAYOUTS: Record<1 | 3, Bloom[]> = {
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
const OUTER_WIDTH = 0.3;
const INNER_WIDTH = 0.35;

/** Half the petal's width at `u` (0 at the base, 1 at the tip): a narrow claw, widest near 0.4, pointed tip. */
function halfWidth(petal: Petal, u: number): number {
  return petal.width * 2.56 * Math.pow(u, 0.55) * Math.pow(1 - u, 0.85);
}

/**
 * A point on the petal surface. `u` runs base → tip (0–1), `v` edge → edge (−1…1).
 * Built in the petal's own frame (y along the petal, x across, z toward the viewer), then lifted out
 * of the throat, turned to its place around the bloom, and placed with the bloom.
 */
function petalPoint(p: Petal, u: number, v: number, out: V3): V3 {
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

function makePetals(blooms: Bloom[]): Petal[] {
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

function makeSpots(k: number): Spot[] {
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

// Colours picked by eye from the Original's frame, in sRGB.
const CRIMSON: V3 = [0.62, 0.04, 0.24];
const PINK: V3 = [0.93, 0.16, 0.52];
const MARGIN: V3 = [1.0, 0.93, 0.97];
const TIP: V3 = [0.97, 0.75, 0.88];
const THROAT: V3 = [0.78, 0.86, 0.3];
const SPOT: V3 = [0.4, 0.02, 0.14];
// The Original's edge fuzz reads lavender-white against black.
const STRAND_ROOT: V3 = [0.96, 0.82, 0.98];
const STRAND_TIP: V3 = [0.92, 0.92, 1.0];
const LIGHT = normalize([-0.35, 0.55, 0.75]);

/** The petal's printed colour at (u, v), before light: midrib crimson → pink → white margin, a green throat, dark spots. */
function baseColor(p: Petal, u: number, v: number, out: V3): V3 {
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
function lightAt(n: V3, u: number): number {
  const lambert = Math.abs(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
  return (0.3 + 0.7 * lambert) * (0.55 + 0.45 * smooth(0, 0.2, u));
}

/** Picks a u with probability in proportion to the petal's width there, so dots spread evenly. */
function randomU(p: Petal, random: () => number): number {
  for (;;) {
    const u = random();
    if (random() * p.width < halfWidth(p, u)) return u;
  }
}

/** Calls `visit` for `perPetal` random surface points on every petal, with position, normal and the u/v tangents. */
function sampleSurface(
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

/** The colour a dot, stitch or point gets: printed colour × light × ±15% grain, with 4% bright specks. In linear RGB. */
function shadedColor(p: Petal, u: number, v: number, normal: V3, random: () => number, out: V3): V3 {
  baseColor(p, u, v, out);
  const shade = lightAt(normal, u) * (0.85 + 0.3 * random()) * (random() < 0.04 ? 1.5 : 1);
  for (let c = 0; c < 3; c++) out[c] = Math.min(1, toLinear(out[c]) * shade);
  return out;
}

// ---------------------------------------------------------------------------------------------
// Strands and backdrop data, shared by every variant.

interface Strands {
  count: number;
  root: Float32Array;
  tip: Float32Array;
  color: Float32Array;
  /** Per strand: a random seed and how far its tip sways. */
  sway: Float32Array;
}

/** Short strands rooted on both petal edges, pointing outward with some scatter; 8% are 2.2× longer. */
function makeStrands(petals: Petal[], perPetal: number, random: () => number): Strands {
  const count = petals.length * perPetal;
  const s: Strands = {
    count,
    root: new Float32Array(count * 3),
    tip: new Float32Array(count * 3),
    color: new Float32Array(count * 3),
    sway: new Float32Array(count * 2),
  };
  const pos: V3 = [0, 0, 0];
  const pu: V3 = [0, 0, 0];
  const pv: V3 = [0, 0, 0];
  const rootColor = STRAND_ROOT.map(toLinear) as V3;
  let i = 0;
  for (const p of petals) {
    for (let j = 0; j < perPetal; j++, i++) {
      const u = 0.04 + 0.94 * random();
      const side = random() < 0.5 ? -1 : 1;
      petalPoint(p, u, side, pos);
      petalPoint(p, u + 1e-3, side, pu);
      petalPoint(p, u, side * (1 - 1e-3), pv);
      const out = normalize(sub(pos, pv));
      const tu = normalize(sub(pu, pos));
      const n = normalize(cross(tu, out));
      const j1 = (random() * 2 - 1) * 0.45;
      const j2 = (random() * 2 - 1) * 0.45;
      const dir = normalize([
        out[0] + n[0] * j1 + tu[0] * j2,
        out[1] + n[1] * j1 + tu[1] * j2,
        out[2] + n[2] * j1 + tu[2] * j2,
      ]);
      const len = p.length * p.bloom.scale * (0.025 + 0.05 * random()) * (random() < 0.08 ? 2.2 : 1);
      s.root.set(pos, i * 3);
      s.tip.set([pos[0] + dir[0] * len, pos[1] + dir[1] * len, pos[2] + dir[2] * len], i * 3);
      const tint = 0.9 + 0.15 * random();
      s.color.set([rootColor[0] * tint, rootColor[1] * tint, rootColor[2] * tint], i * 3);
      s.sway.set([random(), 0.18 * len], i * 2);
    }
  }
  return s;
}

interface Backdrop {
  count: number;
  position: Float32Array;
  color: Float32Array;
}

/** Faint grey lines strung across between surface samples at about the same height, set back behind them. */
function makeBackdrop(samples: V3[], count: number, random: () => number): Backdrop {
  const band = 0.022;
  const byBand = new Map<number, V3[]>();
  for (const s of samples) {
    const key = Math.floor(s[1] / band);
    let list = byBand.get(key);
    if (!list) byBand.set(key, (list = []));
    list.push(s);
  }
  const position = new Float32Array(count * 6);
  const color = new Float32Array(count * 6);
  let made = 0;
  for (let guard = 0; made < count && guard < count * 40 && samples.length > 0; guard++) {
    const a = samples[Math.floor(random() * samples.length)];
    const list = byBand.get(Math.floor(a[1] / band) + Math.floor(random() * 3) - 1);
    if (!list) continue;
    const b = list[Math.floor(random() * list.length)];
    const dx = Math.abs(a[0] - b[0]);
    if (dx < 0.35 || dx > 2.0) continue; // long enough to cross the gaps between petals and blooms
    const z = Math.min(a[2], b[2]) - (0.2 + 0.3 * random());
    position.set([a[0], a[1], z, b[0], b[1], z], made * 6);
    const grey = toLinear(0.3 + 0.6 * random());
    color.set([grey, grey, grey, grey, grey, grey], made * 6);
    made++;
  }
  return { count: made, position: position.subarray(0, made * 6), color: color.subarray(0, made * 6) };
}

// ---------------------------------------------------------------------------------------------
// GPU objects.

const uTime = uniform(0);

/** A simple hash of a 2D cell coordinate to [0, 1). */
const hash = (p: N): N => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));

/** A unit quad, used as the per-instance shape for dots, stitches and strand quads. */
function quadGeometry(): InstancedBufferGeometry {
  const quad = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(quad.getIndex());
  geometry.setAttribute('position', quad.getAttribute('position'));
  return geometry;
}

/**
 * Clip-space position for a quad corner stretched from point `a` to point `b`, `widthPx` wide on
 * screen (CSS px) and capped by half a width at each end. Corner x (−0.5…0.5) runs a → b, y runs across.
 */
function segmentClip(a: N, b: N, widthPx: N): N {
  const mvp = cameraProjectionMatrix.mul(modelViewMatrix);
  const ca = mvp.mul(vec4(a, 1));
  const cb = mvp.mul(vec4(b, 1));
  const half = viewportSize.mul(0.5);
  const d = cb.xy.div(cb.w).sub(ca.xy.div(ca.w)).mul(half);
  const len = length(d);
  const dir = select(len.greaterThan(0.001), d.div(max(len, 0.001)), vec2(1, 0));
  const t = positionGeometry.x.add(0.5);
  const clip = mix(ca, cb, t);
  const w = float(widthPx).mul(screenDPR);
  const across = vec2(dir.y.negate(), dir.x).mul(positionGeometry.y).mul(w);
  const along = dir.mul(positionGeometry.x.mul(w));
  const offset = across.add(along).div(half).mul(clip.w);
  return vec4(clip.xy.add(offset), clip.zw);
}

/** A: square dots, `sizePx` CSS px wide, as instanced quads. Opaque and depth-tested. */
function dotsObject(position: Float32Array, color: Float32Array, sizePx: number): Mesh {
  const geometry = quadGeometry();
  geometry.setAttribute('ipos', new InstancedBufferAttribute(position, 3));
  geometry.setAttribute('icol', new InstancedBufferAttribute(color, 3));
  geometry.instanceCount = position.length / 3;
  const material = new MeshBasicNodeMaterial();
  const clip = cameraProjectionMatrix.mul(modelViewMatrix).mul(vec4(attribute('ipos', 'vec3'), 1));
  const offset = positionGeometry.xy.mul(float(sizePx).mul(screenDPR)).div(viewportSize.mul(0.5)).mul(clip.w);
  material.vertexNode = vec4(clip.xy.add(offset), clip.zw);
  material.colorNode = varying(attribute('icol', 'vec3'));
  return unculled(new Mesh(geometry, material));
}

/** B: 1 px points. */
function pointsObject(position: Float32Array, color: Float32Array): Points {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('color', new BufferAttribute(color, 3));
  const material = new PointsNodeMaterial();
  material.colorNode = varying(attribute('color', 'vec3'));
  return unculled(new Points(geometry, material));
}

/** C: stitches, quads from `a` to `b`, `widthPx` wide, shaded lighter in the middle like a laid thread. */
function stitchesObject(a: Float32Array, b: Float32Array, color: Float32Array, widthPx: number): Mesh {
  const geometry = quadGeometry();
  geometry.setAttribute('ia', new InstancedBufferAttribute(a, 3));
  geometry.setAttribute('ib', new InstancedBufferAttribute(b, 3));
  geometry.setAttribute('icol', new InstancedBufferAttribute(color, 3));
  geometry.instanceCount = a.length / 3;
  const material = new MeshBasicNodeMaterial({ side: DoubleSide });
  material.vertexNode = segmentClip(attribute('ia', 'vec3'), attribute('ib', 'vec3'), widthPx);
  const q = varying(positionGeometry.xy).mul(2);
  const sheen = float(1).sub(q.x.mul(q.x).mul(0.35)).mul(float(1).sub(q.y.mul(q.y).mul(0.3)));
  material.colorNode = varying(attribute('icol', 'vec3')).mul(sheen);
  return unculled(new Mesh(geometry, material));
}

/** The sway added to a strand tip: three slow sines per strand, out of step with each other. */
function swayOffset(seed: N, amount: N): N {
  return vec3(
    sin(uTime.mul(1.3).add(seed.mul(9.1))),
    sin(uTime.mul(1.7).add(seed.mul(5.3))),
    sin(uTime.mul(1.1).add(seed.mul(7.7))),
  ).mul(amount);
}

/** A, B, D: strands as 1 px blended lines, alpha 0.7 fading toward the tip, no depth write. Only the tip sways. */
function strandLines(s: Strands, additive: boolean): LineSegments {
  const position = new Float32Array(s.count * 6);
  const color = new Float32Array(s.count * 6);
  const alpha = new Float32Array(s.count * 2);
  const sway = new Float32Array(s.count * 4);
  const tipColor = STRAND_TIP.map(toLinear);
  for (let i = 0; i < s.count; i++) {
    position.set(s.root.subarray(i * 3, i * 3 + 3), i * 6);
    position.set(s.tip.subarray(i * 3, i * 3 + 3), i * 6 + 3);
    color.set(s.color.subarray(i * 3, i * 3 + 3), i * 6);
    color.set(tipColor, i * 6 + 3);
    alpha.set([0.7, 0.7 * 0.55], i * 2);
    sway.set([s.sway[i * 2], 0, s.sway[i * 2], s.sway[i * 2 + 1]], i * 4);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('color', new BufferAttribute(color, 3));
  geometry.setAttribute('alpha', new BufferAttribute(alpha, 1));
  geometry.setAttribute('sway', new BufferAttribute(sway, 2));
  const material = new LineBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? AdditiveBlending : NormalBlending,
  });
  const swayAttr = attribute('sway', 'vec2');
  material.positionNode = positionLocal.add(swayOffset(swayAttr.x, swayAttr.y));
  material.colorNode = varying(attribute('color', 'vec3'));
  material.opacityNode = varying(attribute('alpha', 'float'));
  return unculled(new LineSegments(geometry, material));
}

/** C: strands as tapered quads, `widthPx` wide at the root, blended like the lines. */
function strandQuads(s: Strands, widthPx: number, additive: boolean): Mesh {
  const geometry = quadGeometry();
  geometry.setAttribute('ia', new InstancedBufferAttribute(s.root, 3));
  geometry.setAttribute('ib', new InstancedBufferAttribute(s.tip, 3));
  geometry.setAttribute('icol', new InstancedBufferAttribute(s.color, 3));
  geometry.setAttribute('isway', new InstancedBufferAttribute(s.sway, 2));
  geometry.instanceCount = s.count;
  const material = new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: additive ? AdditiveBlending : NormalBlending,
  });
  const sway = attribute('isway', 'vec2');
  const tip = attribute('ib', 'vec3').add(swayOffset(sway.x, sway.y));
  const taper = float(1).sub(positionGeometry.x.add(0.5).mul(0.65));
  material.vertexNode = segmentClip(attribute('ia', 'vec3'), tip, taper.mul(widthPx));
  const t = varying(positionGeometry.x.add(0.5));
  material.colorNode = mix(varying(attribute('icol', 'vec3')), vec3(...STRAND_TIP.map(toLinear)), t);
  material.opacityNode = mix(float(0.7), float(0.7 * 0.55), t);
  return unculled(new Mesh(geometry, material));
}

function backdropLines(b: Backdrop): LineSegments {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(b.position, 3));
  geometry.setAttribute('color', new BufferAttribute(b.color, 3));
  const material = new LineBasicNodeMaterial({ transparent: true, opacity: 0.2, depthWrite: false });
  material.colorNode = varying(attribute('color', 'vec3'));
  return unculled(new LineSegments(geometry, material));
}

/**
 * D: each petal as a triangle mesh. The colour comes from a texture of the printed pattern; the dots
 * come from cutting (u, v) into cells about one dot across and giving each cell its own grain and
 * sparkle in the fragment shader.
 */
function petalMesh(petals: Petal[], dotsPerPetal: number): { mesh: Mesh; dispose(): void } {
  const atlas = colorAtlas(petals);
  const U = 120;
  const V = 40;
  const vertsPerPetal = (U + 1) * (V + 1);
  const position = new Float32Array(petals.length * vertsPerPetal * 3);
  const puv = new Float32Array(petals.length * vertsPerPetal * 2);
  const auv = new Float32Array(petals.length * vertsPerPetal * 2);
  const shade = new Float32Array(petals.length * vertsPerPetal);
  const index: number[] = [];
  const pos: V3 = [0, 0, 0];
  const pu: V3 = [0, 0, 0];
  const pv: V3 = [0, 0, 0];
  let n = 0;
  petals.forEach((p, pi) => {
    const first = pi * vertsPerPetal;
    for (let i = 0; i <= U; i++) {
      for (let j = 0; j <= V; j++, n++) {
        const u = Math.min(i / U, 0.999);
        const v = (j / V) * 2 - 1;
        petalPoint(p, u, v, pos);
        petalPoint(p, u + 1e-3, v, pu);
        petalPoint(p, u, v + (v > 0.99 ? -1e-3 : 1e-3), pv);
        const normal = normalize(cross(sub(pu, pos), scale(sub(pv, pos), v > 0.99 ? -1 : 1)));
        position.set(pos, n * 3);
        puv.set([u, v], n * 2);
        auv.set([u, (p.k + (v + 1) / 2) / PETALS_PER_BLOOM], n * 2);
        shade[n] = lightAt(normal, u);
        if (i < U && j < V) {
          const a = first + i * (V + 1) + j;
          const b = a + V + 1;
          index.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('puv', new BufferAttribute(puv, 2));
  geometry.setAttribute('auv', new BufferAttribute(auv, 2));
  geometry.setAttribute('shade', new BufferAttribute(shade, 1));
  geometry.setIndex(index);

  // About as many cells per petal as variant A has dots, three times longer than wide.
  const cellsAlong = Math.sqrt(dotsPerPetal * 3.3);
  const cellsAcross = dotsPerPetal / cellsAlong;
  const material = new MeshBasicNodeMaterial({ side: DoubleSide });
  const uvp = varying(attribute('puv', 'vec2'));
  const cell = floor(vec2(uvp.x.mul(cellsAlong), uvp.y.add(1).mul(0.5).mul(cellsAcross)));
  const grain = hash(cell).mul(0.3).add(0.85);
  const sparkle = step(hash(cell.add(vec2(17.3, 5.1))), 0.04).mul(0.5).add(1);
  material.colorNode = texture(atlas, varying(attribute('auv', 'vec2')))
    .rgb.mul(varying(attribute('shade', 'float')))
    .mul(grain)
    .mul(sparkle);
  return { mesh: unculled(new Mesh(geometry, material)), dispose: () => atlas.dispose() };
}

/** The printed pattern of the six petal positions, stacked: x is u, each band of rows is v for one k. */
function colorAtlas(petals: Petal[]): DataTexture {
  const W = 512;
  const H = 128;
  const data = new Uint8Array(W * H * PETALS_PER_BLOOM * 4);
  const c: V3 = [0, 0, 0];
  for (let k = 0; k < PETALS_PER_BLOOM; k++) {
    const p = petals.find((q) => q.k === k)!;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        baseColor(p, (x + 0.5) / W, ((y + 0.5) / H) * 2 - 1, c);
        data.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], ((k * H + y) * W + x) * 4);
      }
    }
  }
  const tex = new DataTexture(data, W, H * PETALS_PER_BLOOM, RGBAFormat);
  tex.colorSpace = SRGBColorSpace;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function unculled<T extends Object3D>(object: T): T {
  object.frustumCulled = false; // instanced bounds are a single quad, not the whole cloud
  return object;
}

// ---------------------------------------------------------------------------------------------
// Building a variant.

interface Built {
  group: Group;
  info: string;
  dispose(): void;
}

function build(s: Settings): Built {
  const random = seededRandom(7);
  const petals = makePetals(BLOOM_LAYOUTS[s.blooms]);
  const group = new Group();
  const extra: (() => void)[] = [];
  const samples: V3[] = [];
  let i = 0;
  const keepSample = (pos: V3) => {
    if (i++ % 14 === 0) samples.push([pos[0], pos[1], pos[2]]);
  };
  const color: V3 = [0, 0, 0];
  let body = '';

  if (s.variant === 'A' || s.variant === 'B') {
    // B needs one 1 px point per device pixel that A's dot covers.
    const perPetal =
      s.variant === 'A'
        ? s.dotsPerPetal
        : Math.round(s.dotsPerPetal * Math.min(Math.pow(s.size * s.pixelRatio, 2), 9));
    const count = petals.length * perPetal;
    const position = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    let n = 0;
    sampleSurface(petals, perPetal, random, (p, u, v, pos, normal) => {
      position.set(pos, n * 3);
      colors.set(shadedColor(p, u, v, normal, random, color), n * 3);
      keepSample(pos);
      n++;
    });
    group.add(s.variant === 'A' ? dotsObject(position, colors, s.size) : pointsObject(position, colors));
    body = s.variant === 'A' ? `${fmt(count)} dots (${s.size} px)` : `${fmt(count)} points (1 px)`;
  } else if (s.variant === 'C') {
    // A stitch is about four dots long, so a quarter as many cover the same area.
    const perPetal = Math.round(s.dotsPerPetal / 4);
    const count = petals.length * perPetal;
    const a = new Float32Array(count * 3);
    const b = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    let n = 0;
    sampleSurface(petals, perPetal, random, (p, u, v, pos, normal, tu, tv) => {
      // Stitches run along the petal and fan out toward the edges, like long-and-short stitch.
      const dir = normalize([tu[0] + 0.5 * v * tv[0], tu[1] + 0.5 * v * tv[1], tu[2] + 0.5 * v * tv[2]]);
      const half = 0.5 * p.length * p.bloom.scale * 0.035 * (0.7 + 0.6 * random());
      a.set([pos[0] - dir[0] * half, pos[1] - dir[1] * half, pos[2] - dir[2] * half], n * 3);
      b.set([pos[0] + dir[0] * half, pos[1] + dir[1] * half, pos[2] + dir[2] * half], n * 3);
      colors.set(shadedColor(p, u, v, normal, random, color), n * 3);
      keepSample(pos);
      n++;
    });
    group.add(stitchesObject(a, b, colors, s.size));
    body = `${fmt(count)} stitches (${s.size} px wide)`;
  } else {
    const { mesh, dispose } = petalMesh(petals, s.dotsPerPetal);
    group.add(mesh);
    extra.push(dispose);
    sampleSurface(petals, Math.round(s.dotsPerPetal / 14), random, (_p, _u, _v, pos) => {
      samples.push([pos[0], pos[1], pos[2]]);
    });
    const tris = (mesh.geometry.getIndex()?.count ?? 0) / 3;
    body = `${fmt(tris)} triangles, dots faked per pixel`;
  }

  const strands = makeStrands(petals, s.strandsPerPetal, random);
  group.add(s.variant === 'C' ? strandQuads(strands, s.strandWidth, s.additive) : strandLines(strands, s.additive));
  const backdrop = makeBackdrop(samples, s.backdropPerBloom * s.blooms, random);
  group.add(backdropLines(backdrop));

  const strandKind = s.variant === 'C' ? `${s.strandWidth} px tapered` : '1 px';
  return {
    group,
    info:
      `${s.variant} ${VARIANT_NAMES[s.variant]}: ${body}, ${fmt(strands.count)} strands (${strandKind}` +
      `${s.additive ? ', additive' : ''}), ${fmt(backdrop.count)} backdrop lines`,
    dispose() {
      group.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        (m.material as { dispose?: () => void } | undefined)?.dispose?.();
      });
      extra.forEach((f) => f());
    },
  };
}

/** Rough primitive count for a settings set, to skip bench steps that would be too big to generate. */
function primitives(s: Settings): number {
  const petals = s.blooms * PETALS_PER_BLOOM;
  const dots =
    s.variant === 'B'
      ? s.dotsPerPetal * Math.min(Math.pow(s.size * s.pixelRatio, 2), 9)
      : s.variant === 'C'
        ? s.dotsPerPetal / 4
        : s.variant === 'A'
          ? s.dotsPerPetal
          : 0;
  return petals * (dots + s.strandsPerPetal);
}

// ---------------------------------------------------------------------------------------------
// The experiment: one variant at a time, a switcher bar, and the bench.

const threadLook: ExperimentFactory = ({ params, canvas, renderer }) => {
  const blooms: 1 | 3 = params.get('blooms') === '3' ? 3 : 1;
  const m = numberParam(params, 'm', 1);
  const requested = (params.get('variant') ?? 'A').toUpperCase() as VariantKey;
  const base: Settings = {
    variant: VARIANT_KEYS.includes(requested) ? requested : 'A',
    blooms,
    dotsPerPetal: Math.round(numberParam(params, 'n', ORIGINAL.points / 18) * m),
    strandsPerPetal: Math.round((ORIGINAL.strands / 18) * m),
    backdropPerBloom: Math.round((ORIGINAL.backdrop / 3) * m),
    size: numberParam(params, 'size', 2),
    strandWidth: numberParam(params, 'sw', 1.2),
    additive: params.get('blend') === 'add',
    pixelRatio: renderer.getPixelRatio(),
  };
  const still = params.has('still');

  const scene = new Scene();
  const root = new Group();
  scene.add(root);
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  // ?zoom=4&at=x,y moves in on one spot, for comparing texture up close.
  const [atX, atY] = (params.get('at') ?? '0,0').split(',').map(Number);
  const zoom = numberParam(params, 'zoom', 1);
  camera.position.set(atX || 0, atY || 0, 12.2 / zoom); // at zoom 1 a bloom spans about half the canvas, as in the Original's frame
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(atX || 0, atY || 0, 0);
  controls.enableDamping = true;

  let current: Built | null = null;
  const experiment: Experiment = { scene, camera, info: '', update };

  function show(s: Settings): void {
    current?.dispose();
    root.clear();
    current = build(s);
    root.add(current.group);
    experiment.info = `${current.info} · ${s.blooms === 3 ? '3 blooms' : '1 bloom'}`;
  }

  // --- Switcher bar
  const bar = switcherBar((key) => {
    base.variant = key;
    const url = new URL(location.href);
    url.searchParams.set('variant', key);
    history.replaceState(null, '', url);
    show(base);
  });
  bar.set(base.variant);

  // --- Bench
  const bench = params.has('bench') ? new Bench(base, VARIANT_KEYS.filter((v) => (params.get('bench') || 'ABCD').toUpperCase().includes(v))) : null;
  if (bench) bar.hide();
  else show(base);

  function update(time: number): void {
    uTime.value = time;
    if (!still) {
      root.rotation.y = Math.sin(time * 0.23) * 0.1;
      root.rotation.x = Math.sin(time * 0.17 + 1) * 0.04;
    }
    controls.update();
    if (bench) {
      const next = bench.tick(time);
      if (next) {
        show(next);
        experiment.info = `bench: ${current!.info}`;
      }
    }
  }

  return experiment;
};

/** Runs each variant at the Original's bouquet budget × 1, 1.5, 2.25, 3.4, until it drops below 50 fps. */
class Bench {
  private queue: { variant: VariantKey; m: number }[] = [];
  private results: { variant: VariantKey; m: number; fps: number | null; info: string }[] = [];
  private phase: 'start' | 'settle' | 'measure' | 'done' = 'start';
  private t0 = -1;
  private last = -1;
  private frameTimes: number[] = [];
  private settings: Settings | null = null;
  private lastInfo = '';
  private warmed = new Set<VariantKey>();
  private readonly out = document.createElement('pre');

  constructor(
    private readonly base: Settings,
    private readonly variants: VariantKey[],
  ) {
    for (const variant of variants) for (const m of [0.5, 1, 2, 3.4]) this.queue.push({ variant, m });
    this.out.className = 'bench-out';
    this.out.textContent = 'Bench running. Keep this window in front and leave it alone for about a minute.';
    document.body.append(this.out);
  }

  /** Called once per frame. Returns settings to build when the bench moves to its next step. */
  tick(time: number): Settings | null {
    if (this.phase === 'done') return null;
    if (this.phase === 'start') {
      const step = this.queue.shift();
      if (!step) return this.finish(), null;
      const s: Settings = {
        ...this.base,
        variant: step.variant,
        blooms: 3,
        dotsPerPetal: Math.round((ORIGINAL.points / 18) * step.m),
        strandsPerPetal: Math.round((ORIGINAL.strands / 18) * step.m),
        backdropPerBloom: Math.round((ORIGINAL.backdrop / 3) * step.m),
      };
      if (primitives(s) > MAX_PRIMITIVES) {
        this.results.push({ variant: step.variant, m: step.m, fps: null, info: 'skipped: over 4M primitives' });
        this.dropVariant(step.variant);
        return null;
      }
      this.settings = s;
      this.phase = 'settle';
      this.t0 = -1;
      return s;
    }
    if (this.t0 < 0) this.t0 = time; // the first frame after a build includes the build itself
    // A variant's first step also compiles its shaders, so it gets a longer warm-up.
    const settle = this.warmed.has(this.settings!.variant) ? 2 : 4;
    if (this.phase === 'settle' && time - this.t0 > settle) {
      this.warmed.add(this.settings!.variant);
      this.phase = 'measure';
      this.t0 = time;
      this.last = time;
      this.frameTimes = [];
    } else if (this.phase === 'measure') {
      this.frameTimes.push(time - this.last);
      this.last = time;
      if (time - this.t0 >= 3) {
        // Median frame time: one hitch from the rest of the system can't skew it.
        const sorted = [...this.frameTimes].sort((a, b) => a - b);
        const fps = 1 / sorted[Math.floor(sorted.length / 2)];
        const s = this.settings!;
        this.lastInfo = describeCounts(s);
        this.results.push({ variant: s.variant, m: this.currentM(s), fps, info: this.lastInfo });
        if (fps < 20) this.dropVariant(s.variant);
        this.phase = 'start';
        this.out.textContent = this.table() + '\n…running';
      }
    }
    return null;
  }

  private currentM(s: Settings): number {
    return Math.round((s.dotsPerPetal / (ORIGINAL.points / 18)) * 100) / 100;
  }

  private dropVariant(variant: VariantKey): void {
    this.queue = this.queue.filter((q) => q.variant !== variant);
  }

  private table(): string {
    const lines = this.results.map(
      (r) =>
        `${r.variant} ×${r.m.toFixed(2).padEnd(5)} ${r.fps === null ? '      —           ' : `${r.fps.toFixed(0).padStart(5)} fps ${(1000 / r.fps).toFixed(1).padStart(5)} ms`}  ${r.info}`,
    );
    return lines.join('\n');
  }

  private finish(): void {
    this.phase = 'done';
    const best = this.variants.map((v) => {
      const ok = this.results.filter((r) => r.variant === v && r.fps !== null && r.fps >= 57);
      const top = ok[ok.length - 1];
      return `${v} ${VARIANT_NAMES[v].padEnd(18)} ${top ? `holds 57+ fps up to ×${top.m} (${top.info})` : `below 57 fps even at ×${this.results.find((r) => r.variant === v)?.m ?? '?'}`}`;
    });
    const backend = document.querySelector('#hud')?.textContent?.split('\n')[0] ?? '';
    this.out.textContent =
      `Bench done (${backend}, ×1 = the Original's whole bouquet: 373k points, 16k strands, 6k backdrop lines)\n\n` +
      `${this.table()}\n\nSummary\n${best.join('\n')}`;
    console.info(this.out.textContent);
  }
}

function describeCounts(s: Settings): string {
  const petals = s.blooms * PETALS_PER_BLOOM;
  const body =
    s.variant === 'A'
      ? `${fmt(petals * s.dotsPerPetal)} dots`
      : s.variant === 'B'
        ? `${fmt(petals * Math.round(s.dotsPerPetal * Math.min(Math.pow(s.size * s.pixelRatio, 2), 9)))} points`
        : s.variant === 'C'
          ? `${fmt(petals * Math.round(s.dotsPerPetal / 4))} stitches`
          : `mesh`;
  return `${body}, ${fmt(petals * s.strandsPerPetal)} strands`;
}

/** The floating prototype bar: ← variant →, plus the arrow keys. */
function switcherBar(onChange: (key: VariantKey) => void): { set(key: VariantKey): void; hide(): void } {
  const style = document.createElement('style');
  style.textContent = `
    .variant-bar { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); z-index: 10;
      display: flex; align-items: center; gap: 10px; padding: 6px 10px; border-radius: 999px;
      background: #fff; color: #111; font: 13px/1.2 system-ui, sans-serif; box-shadow: 0 2px 10px #0008; }
    .variant-bar button { border: 0; background: #111; color: #fff; border-radius: 999px; width: 28px; height: 28px; cursor: pointer; }
    .variant-bar span { min-width: 190px; text-align: center; }
    .bench-out { position: fixed; top: 12px; left: 50%; transform: translateX(-50%); z-index: 10; margin: 0;
      max-width: 95vw; max-height: 90vh; overflow: auto; padding: 10px 12px; background: #fff; color: #111;
      font: 12px/1.35 ui-monospace, monospace; border-radius: 6px; user-select: text; white-space: pre; }
  `;
  document.head.append(style);
  const bar = document.createElement('div');
  bar.className = 'variant-bar';
  const prev = document.createElement('button');
  prev.textContent = '←';
  const label = document.createElement('span');
  const next = document.createElement('button');
  next.textContent = '→';
  bar.append(prev, label, next);
  document.body.append(bar);

  let current: VariantKey = 'A';
  const go = (step: number) => {
    const i = (VARIANT_KEYS.indexOf(current) + step + VARIANT_KEYS.length) % VARIANT_KEYS.length;
    api.set(VARIANT_KEYS[i]);
    onChange(current);
  };
  prev.onclick = () => go(-1);
  next.onclick = () => go(1);
  window.addEventListener('keydown', (e) => {
    const el = document.activeElement;
    if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) return;
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  });
  const api = {
    set(key: VariantKey) {
      current = key;
      label.textContent = `${key} · ${VARIANT_NAMES[key]}`;
    },
    hide() {
      bar.hidden = true;
    },
  };
  return api;
}

// ---------------------------------------------------------------------------------------------
// Small maths helpers.

function smooth(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function mix3(a: V3, b: V3, t: number, out: V3): V3 {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
  return out;
}

function sub(a: V3, b: V3): V3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scale(a: V3, k: number): V3 {
  return [a[0] * k, a[1] * k, a[2] * k];
}

function cross(a: V3, b: V3): V3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function normalize(a: number[]): V3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

function toLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function fmt(n: number): string {
  return Math.round(n).toLocaleString('en');
}

export default threadLook;

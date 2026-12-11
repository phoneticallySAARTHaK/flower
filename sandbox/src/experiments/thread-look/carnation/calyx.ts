/**
 * The green parts under the petals: the calyx (a ribbed tube of five fused sepals ending in five
 * teeth), the four epicalyx scales hugging its base (broad, with a sharp point), and the stem.
 * Sizes and colours from the botany findings.
 */
import type { Surface } from '../surface';
import { mix3, smooth, type V3 } from '../math';
import { CALYX_DARK, CALYX_LIGHT, GLAUCOUS, TOOTH_TINT } from './colour';
import type { Place } from './place';

export interface CalyxSpec {
  /** Radius at the mouth, and length from the base (z = −length) to the mouth (z = 0). */
  radius: number;
  length: number;
  /** 0 bud → 1 open: in the bud the teeth lean in over the petals. */
  opening: number;
  /** Turns the teeth about the axis. */
  spin: number;
}

/** The tube's radius at height z: narrower toward the base. */
export function calyxRadius(c: CalyxSpec, z: number): number {
  return c.radius * (0.72 + 0.28 * smooth(-c.length, -0.55 * c.length, z));
}

/** 0 at a tooth's tip → 1 in the notch between two teeth, at angle φ. */
function toothNotch(phi: number): number {
  const x = (5 * phi) / (2 * Math.PI);
  return 1 - Math.abs(2 * (x - Math.floor(x)) - 1);
}

export function calyxSurface(c: CalyxSpec, place: Place): Surface {
  const toothLength = 0.2 * c.length;
  const lean = 0.62 + 0.48 * smooth(0, 0.6, c.opening);
  const shape = (s: number, v: number) => {
    const phi = -Math.PI * v + c.spin; // minus, so the front face (∂s × ∂v) is the outside
    const top = toothLength * (1 - toothNotch(phi));
    const z = -c.length + s * (c.length + top);
    // 25 fine ribs, with the five sepals' midribs (through the tooth tips) standing out.
    const midrib = Math.cos((5 * (phi - c.spin)) / 2) ** 12;
    const rib = 0.5 * Math.abs(Math.cos(12.5 * (phi - c.spin))) ** 3 + midrib;
    return { phi, z, rib };
  };
  return {
    point(s, v, out) {
      const { phi, z, rib } = shape(s, v);
      let r = calyxRadius(c, Math.min(z, 0)) * (1 + 0.03 * rib);
      if (z > 0) r *= 1 + (lean - 1) * (z / toothLength);
      return place(r * Math.cos(phi), r * Math.sin(phi), z, out);
    },
    color(s, v, back, out: V3) {
      const { z, rib } = shape(s, v);
      if (back) return mix3(CALYX_LIGHT, CALYX_DARK, 0.5, out);
      mix3(CALYX_DARK, CALYX_LIGHT, 0.2 + 0.35 * Math.min(rib, 1) + 0.2 * s, out);
      mix3(out, GLAUCOUS, 0.3, out);
      if (z > 0) mix3(out, TOOTH_TINT, (0.4 * z) / toothLength, out);
      return out;
    },
    light(s) {
      return 0.75 + 0.25 * smooth(0, 0.8, s);
    },
    material() {
      // Waxy green tube: smoother and more clearcoat than a petal, and thick enough not to glow.
      return { roughness: 0.48, thin: 0, sheen: 0.2, clearcoat: 0.22 };
    },
    size: 0.6 * c.length,
    fuzz: 0,
    closed: true,
    grid: [36, 100],
  };
}

/** Scale k of 4, in two crossed pairs; the outer pair (even k) sits a little further out. */
export function epicalyxSurface(c: CalyxSpec, k: number, place: Place): Surface {
  const length = 0.3 * c.length;
  const z0 = -1.03 * c.length;
  const centre = c.spin + Math.PI / 5 + (k * Math.PI) / 2;
  const outer = k % 2 === 0;
  const offset = (outer ? 0.1 : 0.06) * c.radius;
  const width = outer ? 0.55 : 0.5;
  // Broadest above the middle, then cut off by a short sharp point (cusp) at the tip.
  const tipU = (v: number) => 0.8 + 0.2 * (1 - Math.abs(v)) ** 4;
  return {
    point(s, v, out) {
      const u = s * tipU(v);
      const z = z0 + u * length;
      const phi = centre - v * width * Math.sin(Math.PI * (0.25 + 0.55 * u)) ** 0.7;
      const r = calyxRadius(c, Math.max(z, -c.length)) + offset + 0.12 * length * u * u;
      return place(r * Math.cos(phi), r * Math.sin(phi), z, out);
    },
    color(s, v, back, out) {
      mix3(CALYX_DARK, CALYX_LIGHT, back ? 0.6 : 0.25 + 0.5 * smooth(0.55, 1, Math.abs(v)), out);
      mix3(out, GLAUCOUS, 0.25, out);
      return mix3(out, TOOTH_TINT, 0.4 * smooth(0.8, 1, s), out);
    },
    light() {
      return 0.8;
    },
    material() {
      return { roughness: 0.55, thin: 0.15, sheen: 0.2, clearcoat: 0.08 };
    },
    size: length,
    fuzz: 0,
    closed: false,
    grid: [12, 24],
  };
}

/**
 * One stem leaf: lanceolate, clasping the stem at a node, arching out and drooping at the tip, keeled
 * along the midrib. Without leaves a stem ending in empty air reads instantly as a cut-out object;
 * a leaf or two at the nodes is what the photos show and what grounds the flower.
 * `at` is the node's fraction of the stem length (0 at the calyx), `azimuth` around the stem.
 */
export function leafSurface(
  c: CalyxSpec,
  stemLength: number,
  bowScale: number,
  at: number,
  azimuth: number,
  length: number,
  twist: number,
  place: Place,
): Surface {
  const z0 = -1.02 * c.length;
  const bow = bowScale * 0.07 * stemLength * at * at; // the stem's own bow at this node (stemSurface)
  const base: V3 = [bow, 0, z0 - at * stemLength];
  const ca = Math.cos(azimuth);
  const sa = Math.sin(azimuth);
  // Spine in (radial, down-the-stem) coordinates: rising out from the node at first (the leaf clasps and
  // points up-out), arching over, then drooping by the tip — the carnation leaf's silhouette.
  const spine = (s: number): [number, number] => [length * 1.0 * Math.sin(s * 1.15), length * (-0.35 * s + 0.6 * s * s)];
  return {
    point(s, v, out) {
      const [rr, dd] = spine(s);
      const dr = length * 1.15 * Math.cos(s * 1.15); // d(radial)/ds, roughly
      const ddn = length * (-0.35 + 1.2 * s); // d(down)/ds
      const nl = Math.hypot(dr, ddn) || 1;
      // Leaf normal in (radial, down) coords, pointing back up toward the flower side.
      const nr = ddn / nl;
      const nd = -dr / nl;
      // Across: mostly tangential, twisted a little along the blade.
      const tw = twist * s;
      const across: V3 = [-sa * Math.cos(tw) + ca * nr * Math.sin(tw), ca * Math.cos(tw) + sa * nr * Math.sin(tw), nd * Math.sin(tw)];
      const normal: V3 = [ca * nr * Math.cos(tw) - (-sa) * Math.sin(tw), sa * nr * Math.cos(tw) - ca * Math.sin(tw), nd * Math.cos(tw)];
      const w = length * 0.11 * Math.sin(Math.PI * (0.08 + 0.92 * s)) ** 0.9 * (1 + 0.06 * Math.sin(v * 9 + s * 7 + azimuth * 10));
      const fold = 0.3 * w * (Math.abs(v) - 0.3); // keeled: midrib low, edges lifted
      const along: V3 = [ca * rr, sa * rr, -dd];
      return place(
        base[0] + along[0] + across[0] * v * w + normal[0] * fold,
        base[1] + along[1] + across[1] * v * w + normal[1] * fold,
        base[2] + along[2] + across[2] * v * w + normal[2] * fold,
        out,
      );
    },
    color(s, v, back, out) {
      // Sage grey-green like the stem, paler at the midrib; the photos' foliage is blue-grey, not mint.
      mix3(CALYX_DARK, GLAUCOUS, 0.3 + 0.3 * s + smooth(0.14, 0.02, Math.abs(v)) * 0.15 + (back ? 0.12 : 0), out);
      mix3(out, CALYX_LIGHT, 0.12 * s, out);
      return mix3(out, CALYX_DARK, 0.2 * smooth(0.7, 1, Math.abs(v)), out);
    },
    light(s) {
      return 0.7 + 0.3 * s;
    },
    material(s) {
      // A thin blade: some through-light, matte on top, waxy toward the clasping base.
      return { roughness: 0.58 - 0.08 * (1 - s), thin: 0.3, sheen: 0.18, clearcoat: 0.1 };
    },
    size: length,
    fuzz: 0,
    closed: false,
    grid: [28, 14],
  };
}

/** Where the stem's swollen joints (nodes) sit, as fractions of its length from the top. */
const NODES = [0.36, 0.78];

export function stemSurface(c: CalyxSpec, radius: number, length: number, place: Place, bowScale = 1): Surface {
  const z0 = -1.02 * c.length;
  return {
    point(s, v, out) {
      const phi = Math.PI * v; // s runs downward, so this keeps the front face outside
      let node = 0;
      for (const at of NODES) node += Math.exp(-(((s - at) / 0.014) ** 2));
      // Flared under the epicalyx, a little thicker toward the foot, swollen at the joints.
      const r = radius * (1 + 0.5 * smooth(0.04, 0, s) + 0.15 * s) * (1 + 0.25 * node);
      const bow = bowScale * 0.07 * length * s * s; // a gentle bow, not a ruler-straight stick
      return place(r * Math.cos(phi) + bow, r * Math.sin(phi), z0 - s * length, out);
    },
    color(_s, v, _back, out) {
      // Green, as the stems show in the photos, with a faint waxy blue-grey in fine stripes.
      return mix3(CALYX_DARK, GLAUCOUS, 0.15 + 0.2 * (0.5 + 0.5 * Math.sin(v * 19)), out);
    },
    light() {
      return 0.85;
    },
    material() {
      // Waxy stem, like the calyx it runs into.
      return { roughness: 0.5, thin: 0, sheen: 0.15, clearcoat: 0.18 };
    },
    size: 0.5,
    fuzz: 0,
    closed: true,
    grid: [160, 20],
  };
}

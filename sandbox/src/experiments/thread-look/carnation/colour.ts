/**
 * Carnation colours. Every pattern is one rule: colour depends on how far a point is from the base,
 * how far from the edge, and which face it is on. White-rim cultivars, for example, have no pigment in
 * a band about 1 mm wide at the edge, and the red sits on the upper face only (modelling-methods findings).
 * Hex values come from the botany findings' RHS colours.
 */
import { mix3, smooth, type V3 } from '../math';

function hex(h: string): V3 {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const RED = hex('#E0141E'); // scarlet, as lit in red-bright.jpeg
const RED_REVERSE = hex('#E83A40');
const PINK = hex('#FF989D');
const PINK_REVERSE = hex('#FFA4AA');
const BASE = hex('#EDE9DC'); // the greenish white at the foot of a petal
const WHITE = hex('#F7F3EE');
const BLUSH = hex('#FBE4E6');
const PURPLE = hex('#7E1F5E');
const CRIMSON = hex('#C8102E'); // the red in white-red.webp at full strength

export const CALYX_DARK = hex('#5C754D');
export const CALYX_LIGHT = hex('#B2C36E');
export const GLAUCOUS = hex('#81958A');
export const TOOTH_TINT = hex('#6E4A52');

/** Where one petal's streaks fall, 0–1 along v: a few uneven radial bands, different on every petal. */
function streak(v: number, seed: number): number {
  return 0.5 + 0.5 * Math.sin(v * 23 + seed * 3.7) * Math.sin(v * 7.3 + seed * 1.3);
}

/**
 * A petal's printed colour.
 * @param s 0 at the calyx mouth → 1 at the rim
 * @param rim distance to the nearest edge, in blade lengths
 * @param v −1 → 1 across the petal
 */
export function petalColor(pattern: number, s: number, rim: number, v: number, back: boolean, seed: number, out: V3): V3 {
  const st = streak(v, seed);
  const foot = smooth(0, 0.28, s); // 0 at the foot, 1 once out of it
  switch (pattern) {
    case 1: // solid pink
      mix3(BASE, back ? PINK_REVERSE : PINK, foot, out);
      break;
    case 2: {
      // Picotee: pale, with a thin purple edge that feathers inward in streaks.
      mix3(WHITE, BLUSH, smooth(0.2, 0.9, s), out);
      const band = 0.025 + 0.03 * st * st;
      const edge = smooth(band + 0.012, band, rim) * (back ? 0.45 : 1);
      const feather = smooth(0.14, 0.03, rim) * smooth(0.75, 0.95, st) * (back ? 0.2 : 0.6);
      mix3(out, PURPLE, Math.max(edge, feather), out);
      break;
    }
    case 3: {
      // Red with a white toothed rim; the lower face is white.
      if (back) mix3(WHITE, BLUSH, 0.5, out);
      else {
        mix3(BASE, RED, foot, out);
        const band = 0.04 + 0.025 * st;
        mix3(out, WHITE, smooth(band, band - 0.015, rim), out);
      }
      break;
    }
    case 4: {
      // White with a crimson heart that runs out along the veins, reaching the visible part of the petal; the edge stays white.
      mix3(WHITE, BLUSH, 0.04, out);
      const reach = 0.8 + 0.35 * st;
      mix3(out, CRIMSON, smooth(reach, reach - 0.25, s) * smooth(0.02, 0.1, rim) * (back ? 0.3 : 1), out);
      break;
    }
    default: // solid red
      mix3(BASE, back ? RED_REVERSE : RED, foot, out);
  }
  // Fine darker veins along the petal, which also read as rows of stitching.
  const vein = 1 - 0.08 * Math.pow(0.5 + 0.5 * Math.sin(v * 57 + seed * 5.1), 6);
  out[0] *= vein;
  out[1] *= vein;
  out[2] *= vein;
  return out;
}

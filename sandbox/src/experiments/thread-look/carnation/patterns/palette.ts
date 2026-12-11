/**
 * The carnation's printed palette, shared by the petal patterns and the green parts.
 * Hex values come from the botany findings' RHS colours, and from the reference photos where a
 * pattern follows one (reference/local/carnations/).
 */
import { smooth, type V3 } from '../../math';

function hex(h: string): V3 {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export const RED = hex('#E0141E'); // scarlet, as lit in red-bright.jpeg
export const RED_REVERSE = hex('#E83A40');
export const PINK = hex('#FF989D');
export const PINK_REVERSE = hex('#FFA4AA');
export const BASE = hex('#EDE9DC'); // the greenish white at the foot of a petal
export const WHITE = hex('#F7F3EE');
export const BLUSH = hex('#FBE4E6');
export const PURPLE = hex('#7E1F5E');
export const CRIMSON = hex('#C8102E'); // the red in white-red.webp at full strength
export const APRICOT = hex('#EC9863'); // the orange carnation's body in orange-2.jpg (rendered light brightens it)
export const APRICOT_BACK = hex('#E9A16E'); // undersides run a deeper salmon, so folded petals shade warm
export const APRICOT_PALE = hex('#F6CBA8'); // its pale pink rim
export const APRICOT_DEEP = hex('#D97A45'); // its orange heart
export const APRICOT_STREAK = hex('#DE7E97'); // the pink vein streaks running out through orange-2's petals
export const CORAL = hex('#D94F36'); // the odd-red carnation's lit-face albedo (photo mid #FE5D44 divided by its illumination, never the display hex)
export const CORAL_BACK = hex('#E06447'); // its paler underside
export const CORAL_DEEP = hex('#B03A24'); // its deep coral heart
export const CORAL_PALE = hex('#E87A63'); // its pale feathered rim

export const CALYX_DARK = hex('#5C754D');
export const CALYX_LIGHT = hex('#B2C36E');
export const GLAUCOUS = hex('#81958A');
export const TOOTH_TINT = hex('#6E4A52');

/** 0 at the foot of a petal, 1 once out of it. */
export const footOf = (s: number): number => smooth(0, 0.28, s);

/** Where one petal's streaks fall, 0–1 along v: a few uneven radial bands, different on every petal. */
export function streak(v: number, seed: number): number {
  return 0.5 + 0.5 * Math.sin(v * 23 + seed * 3.7) * Math.sin(v * 7.3 + seed * 1.3);
}

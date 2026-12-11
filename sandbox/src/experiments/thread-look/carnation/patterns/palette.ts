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
export const CORAL = hex('#E85F45'); // the odd-red carnation's lit-face albedo: salmon-coral, proved by screenshot against the photo's mid #FE5D44 (the first #D94F36 rendered scarlet under the warm lamp)
export const CORAL_BACK = hex('#EC7358'); // its paler underside
export const CORAL_DEEP = hex('#C94A33'); // its deep coral heart
export const CORAL_PALE = hex('#F08A72'); // its pale pink-salmon feathered rim (photo rim highlight #FF7F73)
export const CREAM = hex('#F3E9D2'); // the warm cream of odd-red's white carnations in shadow
export const YELLOW = hex('#EFDB55'); // the background bouquet's yellow carnation (photo mid #F4E23D; the first #DFC933 rendered mustard under the lamp)
export const YELLOW_DEEP = hex('#DDBF3C'); // its deeper golden heart
export const YELLOW_PALE = hex('#F8EE9E'); // its pale lemon rim
export const PAPER_WHITE = hex('#E9E4D8'); // the foreground cone's paper outside, warm under indoor light
export const PAPER_DARK = hex('#8A8172'); // paper in shade, toward the mouth's lower edge
export const PAPER_INSIDE = hex('#2A231B'); // inside the cone mouth: near-black warm shadow, just lifted so the far wall reads
export const ASTER_DEEP = hex('#84379E'); // the aster fillers' deep purple ray bases (odd-red.jpg)
export const ASTER_PALE = hex('#BE6FD2'); // their pale magenta ray tips
export const ASTER_CENTER = hex('#EDC24A'); // the golden disc at an aster head's heart
export const ASTER_CENTER_DARK = hex('#B98A2E'); // its darker golden speckling
export const ASTER_STEM = hex('#71835C'); // aster stems: grey-green
export const ASTER_STEM_LIGHT = hex('#9DB07C'); // aster stems lit along their length
export const DUSTY = hex('#AE7D68'); // the solid dusty-rose cultivar in white-pink.jpg: muted copper-rose, greyed (the first #B06A52 rendered terracotta under the warm lamp)
export const DUSTY_BACK = hex('#9A6E5C'); // its slightly deeper underside
export const DUSTY_DEEP = hex('#7E5648'); // its brown-rose heart (photo mid #8D4234 under indoor shade)
export const DUSTY_PALE = hex('#BE9784'); // its pale grey-rose rim (photo rim #9A6258 under the same light)
export const NIGHT_PINK = hex('#D84A63'); // night.jpeg's open blooms: saturated pink-red mid-blade under flash
export const NIGHT_PINK_DEEP = hex('#B43A4C'); // deepening toward the claw (photo sample at the petal base)
export const NIGHT_PINK_PALE = hex('#F3C6C4'); // the pale claw streak running up the blade centre
export const NIGHT_PINK_BACK = hex('#A82E42'); // the underside: deeper and more saturated than the lit face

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

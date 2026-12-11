import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { APRICOT, APRICOT_BACK, APRICOT_DEEP, APRICOT_PALE, APRICOT_STREAK, BASE, footOf, streak } from './palette';

/**
 * Apricot-orange: a warm orange throat, soft peach through the blade and a cream-pink rim that feathers in.
 * Follows the soft-lit pair in orange-2.jpg, with orange.jpg for the stronger daylight hues.
 */
export const orange: Pattern = {
  name: 'Orange',
  paint(s, rim, v, back, t, seed, out: V3): V3 {
    const st = streak(v, seed);
    // Every petal is printed a shade apart, the way a real bloom's are.
    const tone = 0.84 + 0.32 * (0.5 + 0.5 * Math.sin(seed * 12.9898));
    const outer = smooth(0.25, 0.95, t); // the outer petals are the palest
    mix3(BASE, back ? APRICOT_BACK : APRICOT, footOf(s), out);
    // Toward the rim the peach washes out to cream, most of all on the broad outer petals.
    mix3(out, APRICOT_PALE, (0.1 + 0.4 * outer) * smooth(0.35, 1, s) * (back ? 0.4 : 1), out);
    // The throat is a deeper orange, but only just inside the calyx: the flower is soft and high-key.
    const heart = smooth(0.62, 0.1, s) * (0.7 + 0.3 * st);
    mix3(out, APRICOT_DEEP, heart * (back ? 0.2 : 0.62), out);
    // Pink vein streaks run out from the claw and fade before the rim, as they do in orange-2. Broken up
    // along their length so they read as pigment in veins, not printed stripes.
    const broken = 0.55 + 0.45 * Math.sin(s * 11 + seed * 2.1 + v * 3);
    const veins = st ** 3 * broken * smooth(0.12, 0.45, s) * smooth(1, 0.72, s);
    mix3(out, APRICOT_STREAK, veins * (back ? 0.12 : 0.3), out);
    // A narrow pale rim, feathered inward, heavier on the outer petals, with a thread of pink at the very edge.
    const band = 0.04 + 0.03 * st;
    mix3(out, APRICOT_PALE, smooth(band + 0.09, band * 0.4, rim) * (back ? 0.3 : 0.42 + 0.28 * outer), out);
    mix3(out, APRICOT_STREAK, smooth(band + 0.05, band * 0.3, rim) * (back ? 0.18 : 0.24 + 0.12 * outer), out);
    // Low-frequency blotch along and across the blade, so the colour is never one flat wash.
    const blotch = tone * (1 + 0.09 * Math.sin(v * 2.7 + seed * 3) * Math.sin(s * 4.1 + seed * 1.7) + 0.04 * Math.sin(v * 7.3 - s * 5 + seed));
    for (let k = 0; k < 3; k++) out[k] *= blotch;
    return out;
  },
};

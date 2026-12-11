import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { BASE, CORAL, CORAL_BACK, CORAL_DEEP, CORAL_PALE, footOf, streak } from './palette';

/**
 * Coral-red: a deep coral heart, saturated coral through the blade and a pale feathered rim.
 * Follows the foreground carnation in odd-red.jpg under warm indoor light; the albedo endpoints
 * are the photo-matching findings' starting points (photo colours divided by their illumination).
 */
export const coral: Pattern = {
  name: 'Coral (odd-red)',
  paint(s, rim, v, back, t, seed, out: V3): V3 {
    const st = streak(v, seed);
    // Every petal is printed a shade apart, the way a real bloom's are.
    const tone = 0.88 + 0.24 * (0.5 + 0.5 * Math.sin(seed * 12.9898));
    const outer = smooth(0.25, 0.95, t); // the outer petals are the palest
    mix3(BASE, back ? CORAL_BACK : CORAL, footOf(s), out);
    // The throat is deep coral, only just inside the calyx.
    const heart = smooth(0.62, 0.1, s) * (0.7 + 0.3 * st);
    mix3(out, CORAL_DEEP, heart * (back ? 0.25 : 0.7), out);
    // Faint darker veins running out from the claw, broken along their length and gone before the rim.
    const broken = 0.55 + 0.45 * Math.sin(s * 11 + seed * 2.1 + v * 3);
    const veins = st ** 3 * broken * smooth(0.12, 0.45, s) * smooth(1, 0.72, s);
    mix3(out, CORAL_DEEP, veins * (back ? 0.1 : 0.22), out);
    // The pale rim feathers in over the outer part of the blade, most of all on the outer petals.
    mix3(out, CORAL_PALE, (0.08 + 0.3 * outer) * smooth(0.55, 1, s) * (back ? 0.35 : 1), out);
    const band = 0.04 + 0.03 * st;
    mix3(out, CORAL_PALE, smooth(band + 0.08, band * 0.4, rim) * (back ? 0.25 : 0.35 + 0.2 * outer), out);
    // Low-frequency blotch, so the colour is never one flat wash.
    const blotch = tone * (1 + 0.07 * Math.sin(v * 2.7 + seed * 3) * Math.sin(s * 4.1 + seed * 1.7) + 0.03 * Math.sin(v * 7.3 - s * 5 + seed));
    for (let k = 0; k < 3; k++) out[k] *= blotch;
    return out;
  },
};

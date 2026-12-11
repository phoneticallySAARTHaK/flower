import { mix3, smooth, type V3 } from '../../math';
import type { Pattern } from './pattern';
import { APRICOT, APRICOT_BACK, APRICOT_DEEP, APRICOT_PALE, BASE, footOf, streak } from './palette';

/**
 * Garden apricot: a shallow apricot-orange gradient (deep heart, orange mid-blade, warm pale rim)
 * with no pink zones — orange.jpg's planter cultivar, where the `orange` pattern's dusty-pink rim
 * would be the wrong hue entirely.
 */
export const apricot: Pattern = {
  name: 'Apricot (garden)',
  paint(s, rim, v, back, _t, seed, out: V3): V3 {
    const st = streak(v, seed);
    const tone = 0.9 + 0.18 * (0.5 + 0.5 * Math.sin(seed * 12.9898));
    mix3(BASE, back ? APRICOT_BACK : APRICOT, footOf(s), out);
    // Shallow gradient: the heart is deeper orange, the rim only a little paler and warmer.
    mix3(out, APRICOT_DEEP, smooth(0.65, 0.12, s) * (back ? 0.25 : 0.6), out);
    mix3(out, APRICOT_DEEP, 0.28 * smooth(0.85, 0.3, s) * (back ? 0.4 : 1), out);
    mix3(out, APRICOT_PALE, 0.35 * smooth(0.6, 1, s) * (back ? 0.3 : 1), out);
    // Faint darker-orange veins, mostly in the fold valleys; gone before the rim.
    const broken = 0.55 + 0.45 * Math.sin(s * 11 + seed * 2.1 + v * 3);
    const veins = st ** 3 * broken * smooth(0.12, 0.45, s) * smooth(1, 0.72, s);
    mix3(out, APRICOT_DEEP, veins * (back ? 0.08 : 0.18), out);
    const band = 0.04 + 0.03 * st;
    mix3(out, APRICOT_PALE, smooth(band + 0.08, band * 0.4, rim) * (back ? 0.2 : 0.3), out);
    const blotch = tone * (1 + 0.06 * Math.sin(v * 2.7 + seed * 3) * Math.sin(s * 4.1 + seed * 1.7));
    for (let k = 0; k < 3; k++) out[k] *= blotch;
    return out;
  },
};

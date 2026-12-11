/**
 * The carnation's settings, as the panel and the URL show them, and the two forms.
 *
 * Sizes are in world units, where 1 unit is about 4 cm, so a standard bloom (about 8 cm across) is 2 wide.
 * Sources: the botany findings (forms, counts, angles, colours) and the modelling-methods findings
 * (spiral packing, frill ratios, the bend at the claw), both linked from the carnation-shape ticket.
 */
import type { Range } from '../../../experiment';
import { PETAL_PATTERNS } from './colour';

export interface CarnationSettings extends Record<string, number> {
  /** Index into {@link FORMS}. */
  form: number;
  petals: number;
  /** 0 = closed bud, 1 = fully open (outer petals bent back past flat, about 120° from the axis). */
  opening: number;
  /** Ruffle strength; 1 is the measured ratio (wave height 0.15 × its length). */
  frill: number;
  /** Teeth across the rim of the largest petals. */
  teeth: number;
  /** Notch depth, as a fraction of the blade's length. */
  cut: number;
  /** 0 = one golden-angle spiral, 1 = rings of five. Nobody has mapped which a double carnation uses. */
  rings: number;
  /** Index into {@link PATTERNS}. */
  pattern: number;
  /** Calyx length over its width. */
  calyx: number;
  /** How many blooms stand in the scene, 1–5; each varies a little in seed, opening and size. */
  blooms: number;
  seed: number;
}

export interface Form {
  name: string;
  /** Bloom diameter when open, in world units. */
  diameter: number;
  petals: number;
  teeth: number;
  /** Calyx radius at the mouth. */
  calyxRadius: number;
  /** How long the inner petals stay upright as the bloom opens: above 1 keeps a high centre, below 1 opens flat. */
  centre: number;
  /** Inner petals' length as a share of the way out to the bloom's ball (outer petals reach it). */
  innerBlade: number;
}

export const FORMS: Form[] = [
  // One ~8 cm bloom per stem, 40–87 petals reported; high-centred, depth/diameter about 0.7.
  { name: 'Standard', diameter: 2, petals: 60, teeth: 34, calyxRadius: 0.14, centre: 1.7, innerBlade: 0.75 },
  // Several ~5 cm blooms per stem, 26–33 petals; flatter, depth/diameter about 0.5.
  { name: 'Spray', diameter: 1.35, petals: 30, teeth: 14, calyxRadius: 0.1, centre: 0.9, innerBlade: 0.6 },
  // A broad, open cut-flower bloom like the orange photos: a wide collar of big reflexed petals around a
  // small, raised, tight knot of them, the way the pair in orange-2.jpg open.
  { name: 'Cutting', diameter: 2, petals: 40, teeth: 30, calyxRadius: 0.14, centre: 1.35, innerBlade: 0.56 },
];

/** The panel's Colour menu: one name per pattern, in the order `colour=` indexes them. */
export const PATTERNS = PETAL_PATTERNS.map((p) => p.name);

export const CARNATION_DEFAULTS: CarnationSettings = {
  form: 0,
  petals: FORMS[0].petals,
  opening: 0.75,
  frill: 1,
  teeth: FORMS[0].teeth,
  cut: 0.022,
  rings: 0,
  pattern: 0,
  calyx: 2.6,
  blooms: 1,
  seed: 1,
};

/** Each setting's range; the panel's controls and the URL both keep to it. */
export const CARNATION_RANGES: Record<keyof CarnationSettings, Range> = {
  form: [0, FORMS.length - 1, 1],
  petals: [5, 100, 1],
  opening: [0, 1, 0.01],
  frill: [0, 2, 0.05],
  teeth: [3, 60, 1],
  cut: [0, 0.2, 0.005],
  rings: [0, 1, 1],
  pattern: [0, PATTERNS.length - 1, 1],
  calyx: [1.5, 4, 0.05],
  blooms: [1, 5, 1],
  seed: [1, 100, 1],
};

/** URL names: `?form=1&petals=30&open=0.5`. */
export const CARNATION_PARAMS: Record<keyof CarnationSettings, string> = {
  form: 'form',
  petals: 'petals',
  opening: 'open',
  frill: 'frill',
  teeth: 'teeth',
  cut: 'cut',
  rings: 'rings',
  pattern: 'colour',
  calyx: 'calyx',
  blooms: 'blooms',
  seed: 'seed',
};

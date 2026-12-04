/**
 * What a look is. Each file in `looks/` default-exports one {@link Look}; `looks/index.ts` lists them.
 * The panel, the switcher bar, the arrow keys, the URL and the bench all read that list, so a new look
 * is one new file plus one line there.
 *
 * A look decides how the surfaces' colour is put on screen (dots, stitches, a mesh). Everything
 * else is shared and handed to it: the flower's surfaces and how to sample them, colours and lighting,
 * the edge strands, the Backdrop and sway.
 */
import type { Object3D } from 'three/webgpu';
import type GUI from 'three/addons/libs/lil-gui.module.min.js';
import type { Range } from '../../experiment';
import type { V3 } from './math';
import type { Measured } from './surface';
import type { CarnationSettings } from './carnation/settings';
import type { Light } from './carnation/variants';
import type { StrandStyle } from './strands';

/** The Original's whole-bouquet counts, from the research on its code. */
export const ORIGINAL = { points: 373_000, strands: 16_200, backdrop: 6_000 };
/** Above this, a look is not built: generating it takes seconds and hundreds of MB. */
export const MAX_PRIMITIVES = 4_000_000;

/** A look's own settings: plain numbers, each with a URL name (see {@link Look.params}). */
export type LookSettings = Record<string, number>;

/** What every look is built for: the counts and the screen. Not specific to any look. */
export interface Common {
  /** Marks (dots) per bloom, density multiplier already applied. A look turns this into its own count. */
  marksPerBloom: number;
  strandsPerBloom: number;
  backdropPerBloom: number;
  additive: boolean;
  sway: boolean;
  pixelRatio: number;
  /** The flower's shape and colour settings. */
  flower: CarnationSettings;
  /** The variant's photo lighting, for a lit look. */
  light: Light;
}

/** What a look gets to build from. */
export interface BuildInput {
  /** Every surface of every bloom, measured, so marks can be shared out by area. */
  surfaces: Measured[];
  /** Marks (dots) for the whole bouquet; a look turns this into its own count. */
  marks: number;
  /** The variant's photo lighting, for a lit look. */
  light: Light;
  pixelRatio: number;
  /** One seeded random stream, shared with the strands and the Backdrop so a build is repeatable. */
  random: () => number;
  /** Offer a surface point to the Backdrop (only every 14th is kept). Call it for the points you make. */
  keepSample(pos: V3): void;
  /** The Backdrop's samples, for a look that makes no per-point samples of its own and adds some directly. */
  samples: V3[];
}

export interface BuiltLook<S extends LookSettings> {
  /** The look's marks. The strands and the Backdrop are added by the page, not here. */
  object: Object3D;
  /** The HUD words for the marks, such as "373,000 dots (2 px)". Takes the settings so a live change shows. */
  info(settings: S): string;
  /** Applies the settings that need no rebuild (sizes, widths). Called after each live change. */
  applyLive?(settings: S): void;
  /** Frees what dropping `object` doesn't: its geometry and materials are freed by the page. */
  dispose?(): void;
}

export interface Look<S extends LookSettings = LookSettings> {
  /** Short, URL-safe: `?look=stitches`, `?bench=stitches`. */
  key: string;
  /** Shown in the panel and the switcher bar. */
  name: string;
  /** One line, in plain words. */
  description: string;
  /** The look's own settings and their defaults. */
  defaults: S;
  /** The URL name of each setting, such as `{ size: 'size' }`. */
  params: Record<keyof S, string>;
  /** Each setting's range; the panel's sliders and the URL both keep to it. */
  ranges: Record<keyof S, Range>;
  /** How the edge strands are drawn with this look. */
  strands: StrandStyle;
  /** False to draw no Backdrop with this look (default true). */
  backdrop?: boolean;
  /** True if the look brings its own lamps: the page then tone-maps it and puts the variant's background behind it. */
  lit?: boolean;
  build(input: BuildInput, settings: S): BuiltLook<S>;
  /** Roughly how many marks this look makes, for the MAX_PRIMITIVES check. */
  primitives(counts: { marks: number; pixelRatio: number }, settings: S): number;
  /**
   * This look's section of the control panel. `folder` is shown only while the look is active; add
   * controls to it that edit `settings`, and call `on.live()` for a change that needs no rebuild, or
   * `on.rebuildSoon()` (with `on.rebuildNow()` when a drag ends) for one that does.
   */
  panel(folder: GUI, settings: S, on: LookPanelActions): void;
}

export interface LookPanelActions {
  live(): void;
  rebuildSoon(): void;
  rebuildNow(): void;
}

/** Lets a file declare a look with its own settings type; the registry holds them all as plain looks. */
export function defineLook<S extends LookSettings>(look: Look<S>): Look {
  return look as unknown as Look;
}

/** Sets the hover text of a panel control or folder. */
export function tip<C extends { domElement: HTMLElement }>(control: C, text: string): C {
  control.domElement.title = text;
  return control;
}

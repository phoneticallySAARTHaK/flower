/**
 * Everything the control panel and the URL can set, in the units the panel shows; how it is read from
 * the URL, turned into the page's counts, and written back to the URL.
 *
 * Every setting has a URL name and a range (the panel's sliders keep to the same range). The guide at
 * public/guide.md lists them all for people and AI agents; keep it in step with this file.
 */
import { type Range, rangeNumber, rangeParam } from '../../experiment';
import { DEFAULT_LOOK } from './looks';
import { type Common, type Look, type LookSettings, ORIGINAL } from './look';
import { CARNATION_DEFAULTS, CARNATION_PARAMS, CARNATION_RANGES, type CarnationSettings, FORMS } from './carnation/settings';
import { DEFAULT_VARIANT, LIGHT_PARAMS, LIGHT_RANGES, type Light, variantOf } from './carnation/variants';

export interface State {
  /** The active look's key. */
  look: string;
  /**
   * Dots per bloom, before the density multiplier. A carnation hides most of its petal area under
   * other petals, so it takes about five times the Original's count per bloom to look as dense.
   */
  n: number;
  /** Density multiplier on every count: dots, strands and backdrop lines. */
  m: number;
  additive: boolean;
  sway: boolean;
  /** Camera: how close (1 = the whole bloom in view), the point it looks at, and its angle around and above that point. */
  zoom: number;
  atX: number;
  atY: number;
  atZ: number;
  /** Degrees around the flower; positive moves the camera round to the flower's right (+x) side. */
  turn: number;
  /** Degrees above the flower's level; positive looks down on it from above. */
  tilt: number;
  /** Each look's own settings, by look key. Every look keeps its own, so switching doesn't disturb them. */
  settings: Record<string, LookSettings>;
  /** Which reference photo's flower the bar is on; `flower`, `light` and `bg` start from its settings. */
  variant: string;
  /** The carnation's shape and colour. */
  flower: CarnationSettings;
  /** Lighting for lit looks (Solid mesh). */
  light: Light;
  /** The background behind a lit look, top and bottom, as '#rrggbb'. */
  bg: { top: string; bottom: string };
}

/** Ranges of the page's own settings, shared by the panel and the URL. */
export const RANGES = {
  n: [10_000, 4_000_000, 1_000],
  m: [0.1, 4, 0.1],
  zoom: [0.25, 40, 0.05],
  at: [-5, 5, 0.05],
  turn: [-180, 180, 0.5],
  tilt: [-89, 89, 0.5],
} satisfies Record<string, Range>;

const DEFAULTS = {
  n: Math.round((5 * ORIGINAL.points) / 3),
  m: 1,
  additive: false,
  sway: true,
  zoom: 1,
  atX: 0,
  atY: 0,
  atZ: 0,
  turn: 0,
  tilt: 0,
};

export function defaultState(looks: Look[]): State {
  const variant = variantOf(DEFAULT_VARIANT);
  return {
    ...DEFAULTS,
    look: DEFAULT_LOOK,
    settings: Object.fromEntries(looks.map((l) => [l.key, { ...l.defaults }])),
    variant: variant.key,
    flower: { ...variant.flower },
    light: { ...variant.light },
    bg: { top: variant.sky[0], bottom: variant.sky[1] },
  };
}

/** '#rrggbb' from a URL colour, given with or without the '#' ('B7A590' or '#B7A590'); null if it isn't one. */
function colourParam(value: string | undefined): string | null {
  const hex = (value ?? '').trim().replace(/^#/, '');
  return /^[0-9a-f]{6}$/i.test(hex) ? `#${hex.toLowerCase()}` : null;
}

export function stateFromParams(params: URLSearchParams, looks: Look[]): State {
  const d = defaultState(looks);
  const requested = (params.get('look') ?? '').toLowerCase();
  // Every look reads the same URL names (`?size=` means a dot or stitch size alike).
  for (const look of looks) {
    for (const name of Object.keys(look.defaults)) {
      d.settings[look.key][name] = rangeParam(params, look.params[name], look.defaults[name], look.ranges[name]);
    }
  }
  // The carnation, its lighting and its background start from the variant's; the URL holds only what differs.
  const variant = variantOf((params.get('variant') ?? DEFAULT_VARIANT).toLowerCase());
  d.variant = variant.key;
  // A form brings its own petal and tooth counts, as the panel's Form menu does: `?form=1` alone is a whole spray.
  const form = rangeParam(params, CARNATION_PARAMS.form, variant.flower.form, CARNATION_RANGES.form);
  const preset = form === variant.flower.form ? variant.flower : { ...variant.flower, form, petals: FORMS[form].petals, teeth: FORMS[form].teeth };
  for (const name of Object.keys(CARNATION_DEFAULTS)) {
    d.flower[name] = rangeParam(params, CARNATION_PARAMS[name], preset[name], CARNATION_RANGES[name]);
  }
  for (const name of Object.keys(LIGHT_PARAMS)) {
    d.light[name] = rangeParam(params, LIGHT_PARAMS[name], variant.light[name], LIGHT_RANGES[name]);
  }
  const [top, bottom] = (params.get('bg') ?? '').split(',');
  d.bg = { top: colourParam(top) ?? variant.sky[0], bottom: colourParam(bottom) ?? variant.sky[1] };
  // ?at=x,y or ?at=x,y,z: each part on its own, so a bad one falls back alone.
  const at = (params.get('at') ?? '').split(',');
  return {
    ...d,
    look: looks.some((l) => l.key === requested) ? requested : d.look,
    n: rangeParam(params, 'n', d.n, RANGES.n),
    m: rangeParam(params, 'm', d.m, RANGES.m),
    additive: params.get('blend') === 'add',
    sway: !params.has('still'),
    zoom: rangeParam(params, 'zoom', d.zoom, RANGES.zoom),
    atX: rangeNumber(at[0], 0, RANGES.at),
    atY: rangeNumber(at[1], 0, RANGES.at),
    atZ: rangeNumber(at[2], 0, RANGES.at),
    turn: rangeParam(params, 'turn', d.turn, RANGES.turn),
    tilt: rangeParam(params, 'tilt', d.tilt, RANGES.tilt),
  };
}

export function commonFrom(state: State, pixelRatio: number): Common {
  return {
    marksPerBloom: Math.round(state.n * state.m),
    strandsPerBloom: Math.round((ORIGINAL.strands / 3) * state.m),
    backdropPerBloom: Math.round((ORIGINAL.backdrop / 3) * state.m),
    additive: state.additive,
    sway: state.sway,
    pixelRatio,
    flower: state.flower,
    light: state.light,
  };
}

/** How long the address bar waits after the last change: dragging the camera or a slider changes the state every frame. */
const URL_DELAY_MS = 250;
let urlTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Keeps the address bar in step with the state, once changes pause for {@link URL_DELAY_MS} (browsers also
 * throttle history.replaceState called every frame). Only what differs from the defaults is written.
 */
export function writeUrl(state: State, looks: Look[]): void {
  clearTimeout(urlTimer);
  urlTimer = setTimeout(() => writeUrlNow(state, looks), URL_DELAY_MS);
}

function writeUrlNow(state: State, looks: Look[]): void {
  const d = defaultState(looks);
  const url = new URL(location.href);
  const num = (v: number): string => String(Math.round(v * 1000) / 1000);
  const put = (key: string, differs: boolean, value: string): void => {
    if (differs) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  };
  put('look', state.look !== d.look, state.look);
  put('variant', state.variant !== d.variant, state.variant);
  put('n', num(state.n) !== num(d.n), num(state.n));
  put('m', num(state.m) !== num(d.m), num(state.m));
  put('blend', state.additive !== d.additive, 'add');
  put('still', state.sway !== d.sway, '');
  put('zoom', num(state.zoom) !== num(d.zoom), num(state.zoom));
  const at = [state.atX, state.atY, state.atZ].map(num);
  put('at', at.some((v) => v !== '0'), (at[2] === '0' ? at.slice(0, 2) : at).join(','));
  // Degrees to a tenth: finer than the eye can tell.
  const deg = (v: number): string => String(Math.round(v * 10) / 10);
  put('turn', deg(state.turn) !== '0', deg(state.turn));
  put('tilt', deg(state.tilt) !== '0', deg(state.tilt));
  // Only the active look's own settings go in the URL; the others' names are cleared.
  for (const look of looks) for (const name of Object.keys(look.defaults)) url.searchParams.delete(look.params[name]);
  const active = looks.find((l) => l.key === state.look)!;
  for (const name of Object.keys(active.defaults)) {
    const value = state.settings[active.key][name];
    if (num(value) !== num(active.defaults[name])) url.searchParams.set(active.params[name], num(value));
  }
  const variant = variantOf(state.variant);
  for (const name of Object.keys(CARNATION_DEFAULTS)) {
    // Petals and teeth are always written with a form change, so the address reads the same whichever way it is read.
    const formCount = (name === 'petals' || name === 'teeth') && state.flower.form !== variant.flower.form;
    put(CARNATION_PARAMS[name], formCount || num(state.flower[name]) !== num(variant.flower[name]), num(state.flower[name]));
  }
  for (const name of Object.keys(LIGHT_PARAMS)) {
    put(LIGHT_PARAMS[name], num(state.light[name]) !== num(variant.light[name]), num(state.light[name]));
  }
  const bg = [state.bg.top, state.bg.bottom].map((c) => c.toLowerCase());
  const sky = variant.sky.map((c) => c.toLowerCase());
  put('bg', bg[0] !== sky[0] || bg[1] !== sky[1], bg.map((c) => c.slice(1)).join(','));
  // Keep the address readable: `?still` rather than `?still=`, and `at=1,2` rather than `at=1%2C2`.
  url.search = url.search.replace(/still=(&|$)/, 'still$1').replace(/%2C/gi, ',');
  history.replaceState(null, '', url);
}

/** Puts a variant's flower, lighting and background in place (the panel's controls are bound to these very objects). */
export function applyVariant(state: State, key: string): void {
  const variant = variantOf(key);
  state.variant = variant.key;
  Object.assign(state.flower, variant.flower);
  Object.assign(state.light, variant.light);
  Object.assign(state.bg, { top: variant.sky[0], bottom: variant.sky[1] });
}

/** Puts the defaults back in place (the panel's controls are bound to these very objects). */
export function resetState(state: State, looks: Look[]): void {
  const { settings, flower, light, bg, ...rest } = defaultState(looks);
  Object.assign(state, rest);
  Object.assign(state.flower, flower);
  Object.assign(state.light, light);
  Object.assign(state.bg, bg);
  for (const look of looks) Object.assign(state.settings[look.key], settings[look.key]);
}

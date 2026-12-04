/**
 * Everything the control panel and the URL can set, in the units the panel shows; how it is read from
 * the URL, turned into the page's counts, and written back to the URL.
 */
import { numberParam } from '../../experiment';
import { DEFAULT_LOOK } from './looks';
import { type Common, type Look, type LookSettings, ORIGINAL } from './look';
import { CARNATION_DEFAULTS, CARNATION_PARAMS, type CarnationSettings } from './carnation/settings';
import { DEFAULT_VARIANT, variantOf } from './carnation/variants';

export interface State {
  /** The active look's key. */
  look: string;
  blooms: 1 | 3;
  /**
   * Dots per bloom, before the density multiplier. A carnation hides most of its petal area under
   * other petals, so it takes about five times the Original's count per bloom to look as dense.
   */
  n: number;
  /** Density multiplier on every count: dots, strands and backdrop lines. */
  m: number;
  additive: boolean;
  sway: boolean;
  zoom: number;
  atX: number;
  atY: number;
  /** Each look's own settings, by look key. Every look keeps its own, so switching doesn't disturb them. */
  settings: Record<string, LookSettings>;
  /** Which reference photo's flower the bar is on; `flower` starts from its settings. */
  variant: string;
  /** The carnation's shape and colour. */
  flower: CarnationSettings;
}

const DEFAULTS = {
  blooms: 1 as 1 | 3,
  n: Math.round((5 * ORIGINAL.points) / 3),
  m: 1,
  additive: false,
  sway: true,
  zoom: 1,
  atX: 0,
  atY: 0,
};

export function defaultState(looks: Look[]): State {
  return {
    ...DEFAULTS,
    look: DEFAULT_LOOK,
    settings: Object.fromEntries(looks.map((l) => [l.key, { ...l.defaults }])),
    variant: DEFAULT_VARIANT,
    flower: { ...variantOf(DEFAULT_VARIANT).flower },
  };
}

export function stateFromParams(params: URLSearchParams, looks: Look[]): State {
  const d = defaultState(looks);
  const requested = (params.get('look') ?? '').toLowerCase();
  const [atX, atY] = (params.get('at') ?? '0,0').split(',').map(Number);
  // Every look reads the same URL names (`?size=` means a dot or stitch size alike).
  for (const look of looks) {
    for (const name of Object.keys(look.defaults)) {
      d.settings[look.key][name] = numberParam(params, look.params[name], look.defaults[name]);
    }
  }
  // The carnation starts from the variant's settings; the URL holds only what differs from them.
  const variant = variantOf(params.get('variant') ?? DEFAULT_VARIANT);
  d.variant = variant.key;
  for (const name of Object.keys(CARNATION_DEFAULTS)) {
    d.flower[name] = numberParam(params, CARNATION_PARAMS[name], variant.flower[name]);
  }
  return {
    ...d,
    look: looks.some((l) => l.key === requested) ? requested : d.look,
    blooms: params.get('blooms') === '3' ? 3 : 1,
    n: numberParam(params, 'n', d.n),
    m: numberParam(params, 'm', d.m),
    additive: params.get('blend') === 'add',
    sway: !params.has('still'),
    zoom: numberParam(params, 'zoom', d.zoom),
    atX: atX || 0,
    atY: atY || 0,
  };
}

export function commonFrom(state: State, pixelRatio: number): Common {
  return {
    blooms: state.blooms,
    marksPerBloom: Math.round(state.n * state.m),
    strandsPerBloom: Math.round((ORIGINAL.strands / 3) * state.m),
    backdropPerBloom: Math.round((ORIGINAL.backdrop / 3) * state.m),
    additive: state.additive,
    sway: state.sway,
    pixelRatio,
    flower: state.flower,
  };
}

/** Keeps the address bar in step with the state, with history.replaceState. Only what differs from the defaults is written. */
export function writeUrl(state: State, looks: Look[]): void {
  const d = defaultState(looks);
  const url = new URL(location.href);
  const num = (v: number): string => String(Math.round(v * 1000) / 1000);
  const put = (key: string, differs: boolean, value: string): void => {
    if (differs) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  };
  put('look', state.look !== d.look, state.look);
  put('variant', state.variant !== d.variant, state.variant);
  put('blooms', state.blooms !== d.blooms, String(state.blooms));
  put('n', num(state.n) !== num(d.n), num(state.n));
  put('m', num(state.m) !== num(d.m), num(state.m));
  put('blend', state.additive !== d.additive, 'add');
  put('still', state.sway !== d.sway, '');
  put('zoom', num(state.zoom) !== num(d.zoom), num(state.zoom));
  put('at', num(state.atX) !== num(d.atX) || num(state.atY) !== num(d.atY), `${num(state.atX)},${num(state.atY)}`);
  // Only the active look's own settings go in the URL; the others' names are cleared.
  for (const look of looks) for (const name of Object.keys(look.defaults)) url.searchParams.delete(look.params[name]);
  const active = looks.find((l) => l.key === state.look)!;
  for (const name of Object.keys(active.defaults)) {
    const value = state.settings[active.key][name];
    if (num(value) !== num(active.defaults[name])) url.searchParams.set(active.params[name], num(value));
  }
  const preset = variantOf(state.variant).flower;
  for (const name of Object.keys(CARNATION_DEFAULTS)) {
    put(CARNATION_PARAMS[name], num(state.flower[name]) !== num(preset[name]), num(state.flower[name]));
  }
  // Keep the address readable: `?still` rather than `?still=`, and `at=1,2` rather than `at=1%2C2`.
  url.search = url.search.replace(/still=(&|$)/, 'still$1').replace(/%2C/gi, ',');
  history.replaceState(null, '', url);
}

/** Puts the defaults back in place (the panel's controls are bound to these very objects). */
export function resetState(state: State, looks: Look[]): void {
  const { settings, flower, ...rest } = defaultState(looks);
  Object.assign(state, rest);
  Object.assign(state.flower, flower);
  for (const look of looks) Object.assign(state.settings[look.key], settings[look.key]);
}

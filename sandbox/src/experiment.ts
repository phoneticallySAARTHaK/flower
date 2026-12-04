import type { PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu';

/**
 * What the harness gives an experiment. Each file in `src/experiments/` default-exports an
 * {@link ExperimentFactory}; `?exp=<file name>` picks which one runs.
 */
export interface ExperimentContext {
  renderer: WebGPURenderer;
  /** The page's query string, for experiment-specific settings such as `?n=` or `?size=`. */
  params: URLSearchParams;
  canvas: HTMLCanvasElement;
}

export interface Experiment {
  scene: Scene;
  /** The harness keeps its aspect ratio in step with the canvas. */
  camera: PerspectiveCamera;
  /** One line for the HUD, such as "200,000 points, 2 px". */
  info?: string;
  /** Called every frame before rendering. `time` and `delta` are in seconds. */
  update?(time: number, delta: number): void;
}

export type ExperimentFactory = (context: ExperimentContext) => Experiment | Promise<Experiment>;

/** Reads a positive number from the query string, or returns `fallback`. */
export function numberParam(params: URLSearchParams, name: string, fallback: number): number {
  const value = Number(params.get(name));
  return params.has(name) && Number.isFinite(value) && value > 0 ? value : fallback;
}

/** A setting's range: smallest, largest, and the panel's step. A step of exactly 1 means whole numbers only. */
export type Range = readonly [min: number, max: number, step: number];

/**
 * A number from text, held inside `range` (rounded if the range is whole numbers), or `fallback` when the
 * text is missing or not a number. Zero and negatives are fine where the range allows them.
 */
export function rangeNumber(raw: string | null | undefined, fallback: number, [min, max, step]: Range): number {
  const value = Number(raw);
  if (raw == null || raw.trim() === '' || !Number.isFinite(value)) return fallback;
  const held = Math.min(max, Math.max(min, value));
  return step === 1 ? Math.round(held) : held;
}

/** {@link rangeNumber} for a setting in the query string. */
export function rangeParam(params: URLSearchParams, name: string, fallback: number, range: Range): number {
  return rangeNumber(params.get(name), fallback, range);
}

/** A small seeded random number generator (mulberry32), so runs are repeatable. Returns [0, 1). */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

import { TimestampQuery, Vector2, WebGPURenderer } from 'three/webgpu';
import { type ExperimentFactory, numberParam } from './experiment';
import { FpsMeter, Hud } from './hud';
import { ReferenceSlot } from './reference';
import './style.css';

/** Aspect ratio (width / height) of the Original's screencast frame, the default canvas shape. */
const ORIGINAL_ASPECT = 631 / 898;

const experiments = import.meta.glob<{ default: ExperimentFactory }>('./experiments/*.ts');
const experimentNames = Object.keys(experiments)
  .map((path) => path.slice('./experiments/'.length, -'.ts'.length))
  .sort();

const hud = new Hud(document.querySelector<HTMLElement>('#hud')!);

main().catch((error: unknown) => {
  console.error(error);
  hud.showError(`Failed to start:\n${error instanceof Error ? error.message : String(error)}`);
});

async function main(): Promise<void> {
  const params = new URLSearchParams(location.search);
  const forceWebGL = params.has('webgl');
  const gpuTimeRequested = params.has('gputime');
  // ?clean: only the picture, with no HUD, panel or bar over it (for screenshots).
  document.body.classList.toggle('clean', params.has('clean'));

  // --- Renderer: WebGPU when the browser offers it, otherwise three.js falls back to WebGL2 itself.
  const renderer = new WebGPURenderer({
    forceWebGL,
    trackTimestamp: gpuTimeRequested,
    antialias: params.has('aa'),
  });
  renderer.setPixelRatio(numberParam(params, 'dpr', window.devicePixelRatio));
  await renderer.init();
  const backend = describeBackend(renderer, forceWebGL);
  console.info(`[sandbox] backend: ${backend}`);

  // --- Experiment
  const name = params.get('exp') || 'thread-look';
  const load = experiments[`./experiments/${name}.ts`];
  if (!load) throw new Error(`No experiment "${name}". Available: ${experimentNames.join(', ')}`);
  const experiment = await (await load()).default({ renderer, params, canvas: renderer.domElement });

  // --- Layout: one or two panes of the same size, as large as the window allows.
  const view = document.querySelector<HTMLElement>('#view')!;
  view.append(renderer.domElement);
  const reference = new ReferenceSlot(document.querySelector<HTMLElement>('#reference')!);
  const aspect = parseAspect(params.get('aspect'));
  const fixedHeight = numberParam(params, 'height', 0);

  const layout = (): void => {
    const gap = 12;
    const margin = 16;
    const panes = reference.visible ? 2 : 1;
    const maxW = (window.innerWidth - 2 * margin - gap * (panes - 1)) / panes;
    const maxH = window.innerHeight - 2 * margin;
    const height = Math.floor(fixedHeight || Math.min(maxH, maxW / aspect));
    const width = Math.floor(height * aspect);
    document.body.style.setProperty('--pane-w', `${width}px`);
    document.body.style.setProperty('--pane-h', `${height}px`);
    renderer.setSize(width, height);
    experiment.camera.aspect = width / height;
    experiment.camera.updateProjectionMatrix();
  };
  reference.onShow = layout;
  reference.loadFromParams(params);
  reference.acceptDrops(document.body);
  window.addEventListener('resize', layout);
  layout();

  // --- Loop
  hud.addControls(experimentNames, name);
  const fps = new FpsMeter();
  const bufferSize = new Vector2();
  let gpuMs: number | null = null;
  let last = -1;

  await renderer.setAnimationLoop((now) => {
    const time = now / 1000;
    const delta = last < 0 ? 0 : Math.min(time - last, 0.1);
    last = time;

    experiment.update?.(time, delta);
    renderer.render(experiment.scene, experiment.camera);

    if (gpuTimeRequested) {
      void renderer.resolveTimestampsAsync(TimestampQuery.RENDER).then((ms) => {
        if (typeof ms === 'number' && ms > 0) gpuMs = gpuMs === null ? ms : gpuMs * 0.9 + ms * 0.1;
      });
    }

    if (fps.tick(now)) {
      renderer.getDrawingBufferSize(bufferSize);
      hud.render({
        backend,
        fps,
        gpuMs,
        gpuTimeRequested,
        bufferSize: { width: bufferSize.x, height: bufferSize.y },
        pixelRatio: renderer.getPixelRatio(),
        info: experiment.info ?? '',
      });
    }
  });
}

function describeBackend(renderer: WebGPURenderer, forceWebGL: boolean): string {
  // The concrete backend classes carry these; the base Backend type in @types/three doesn't.
  const backend = renderer.backend as { isWebGPUBackend?: boolean; device?: GPUDevice };
  if (backend.isWebGPUBackend) {
    // Brave/Chrome can hand out a software adapter (SwiftShader) when WebGPU is forced on without
    // Vulkan. It works, but at a fraction of a frame per second, so say so.
    const info = backend.device?.adapterInfo;
    const name = [info?.vendor, info?.architecture].filter(Boolean).join(' ') || 'unknown adapter';
    return info?.isFallbackAdapter ? `WebGPU (SOFTWARE: ${name}, very slow)` : `WebGPU (${name})`;
  }
  if (forceWebGL) return 'WebGL2 (forced by ?webgl)';
  return 'gpu' in navigator
    ? 'WebGL2 (fallback: no WebGPU adapter)'
    : 'WebGL2 (fallback: browser has WebGPU off)';
}

/** Accepts "w:h" (such as "9:16") or a plain ratio such as "0.5625". */
function parseAspect(value: string | null): number {
  if (!value) return ORIGINAL_ASPECT;
  const parts = value.split(':').map(Number);
  const ratio = parts.length === 2 ? parts[0] / parts[1] : parts[0];
  return Number.isFinite(ratio) && ratio > 0 ? ratio : ORIGINAL_ASPECT;
}

/**
 * Frame-rate meter. Reports frames per second averaged over roughly the last two seconds,
 * refreshed twice a second. requestAnimationFrame is tied to the display's refresh rate, so on a
 * 60 Hz screen the readout tops out at about 60: use `?gputime` or raise `?n=` to find headroom.
 */
export class FpsMeter {
  private samples: { frames: number; ms: number }[] = [];
  private frames = 0;
  private windowStart = -1;
  fps = 0;
  frameMs = 0;

  /** Call once per frame with the animation-loop timestamp. Returns true when the reading changed. */
  tick(now: number): boolean {
    if (this.windowStart < 0) {
      this.windowStart = now;
      return false;
    }
    this.frames++;
    const elapsed = now - this.windowStart;
    if (elapsed < 500) return false;

    this.samples.push({ frames: this.frames, ms: elapsed });
    if (this.samples.length > 4) this.samples.shift();
    this.frames = 0;
    this.windowStart = now;

    const frames = this.samples.reduce((sum, s) => sum + s.frames, 0);
    const ms = this.samples.reduce((sum, s) => sum + s.ms, 0);
    this.fps = (frames * 1000) / ms;
    this.frameMs = ms / frames;
    return true;
  }
}

export interface HudState {
  backend: string;
  fps: FpsMeter;
  /** GPU time per frame in ms, when `?gputime` is on and the browser supports timestamp queries. */
  gpuMs: number | null;
  gpuTimeRequested: boolean;
  /** Drawing-buffer size in device pixels. */
  bufferSize: { width: number; height: number };
  pixelRatio: number;
  info: string;
}

/** The text panel in the top-left corner: readings, an experiment picker and a backend toggle. */
export class Hud {
  private readonly text = document.createTextNode('');

  constructor(private readonly element: HTMLElement) {
    element.replaceChildren(this.text);
  }

  /** Adds the experiment picker, the WebGL2 toggle and a link to the guide. Built once so an open dropdown isn't reset. */
  addControls(experiments: string[], current: string): void {
    const select = document.createElement('select');
    for (const name of experiments) select.add(new Option(name, name, false, name === current));
    select.addEventListener('change', () => reloadWith((p) => p.set('exp', select.value)));

    const forced = new URLSearchParams(location.search).has('webgl');
    const toggle = document.createElement('a');
    toggle.href = '#';
    toggle.textContent = forced ? 'allow WebGPU' : 'force WebGL2';
    toggle.addEventListener('click', (event) => {
      event.preventDefault();
      reloadWith((p) => (forced ? p.delete('webgl') : p.set('webgl', '')));
    });

    // The guide to every setting, for people and AI agents (public/guide.md).
    const guide = document.createElement('a');
    guide.href = 'guide.md';
    guide.target = '_blank';
    guide.textContent = 'guide';

    const box = document.createElement('div');
    box.append(select, '  ', toggle, '  ', guide);
    this.element.append(box);
  }

  showError(message: string): void {
    const p = document.createElement('div');
    p.className = 'error';
    p.textContent = message;
    this.element.replaceChildren(p);
  }

  render(state: HudState): void {
    const { width, height } = state.bufferSize;
    const gpu = !state.gpuTimeRequested
      ? 'GPU time: add ?gputime'
      : state.gpuMs === null
        ? 'GPU time: waiting (or unsupported)'
        : `GPU time: ${state.gpuMs.toFixed(2)} ms`;

    this.text.data = [
      state.backend,
      `${state.fps.fps.toFixed(1)} fps  ${state.fps.frameMs.toFixed(1)} ms/frame`,
      gpu,
      `${width}×${height} px @${state.pixelRatio.toFixed(2)}x`,
      state.info,
    ]
      .filter(Boolean)
      .join('\n');
  }
}

function reloadWith(change: (params: URLSearchParams) => void): void {
  const params = new URLSearchParams(location.search);
  change(params);
  location.search = params.toString();
}

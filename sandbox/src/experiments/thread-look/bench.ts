/**
 * The bench: runs each look at the Original's whole-bouquet budget × 0.5, 1, 2 and 3.4 (stopping a look
 * once it drops below 20 fps) and prints a table of median frame rates. The page drives it: it calls
 * `tick` every frame and builds whatever step `tick` returns.
 */
import { type Common, type Look, type LookSettings, ORIGINAL } from './look';
import { tooBig } from './bouquet';
import { fmt } from './math';

/** One thing to build and time. */
export interface BenchStep {
  look: Look;
  settings: LookSettings;
  common: Common;
}

interface Result {
  look: Look;
  m: number;
  fps: number | null;
  info: string;
}

const MAX_PRIMITIVES_LABEL = '4M';

export class Bench {
  private queue: { look: Look; m: number }[] = [];
  private results: Result[] = [];
  private phase: 'start' | 'settle' | 'measure' | 'done' = 'start';
  private t0 = -1;
  private last = -1;
  private frameTimes: number[] = [];
  private step: { look: Look; m: number } | null = null;
  private warmed = new Set<string>();
  private readonly out = document.createElement('pre');

  /**
   * @param looks which looks to run
   * @param base the page's counts, screen and blending, with `blooms` and the counts replaced per step
   * @param settingsFor a look's own settings (from the URL)
   * @param describe the HUD words for the bouquet on screen now, called once a step has been measured
   */
  constructor(
    private readonly looks: Look[],
    private readonly base: Common,
    private readonly settingsFor: (look: Look) => LookSettings,
    private readonly describe: () => string,
  ) {
    for (const look of looks) for (const m of [0.5, 1, 2, 3.4]) this.queue.push({ look, m });
    this.out.className = 'bench-out';
    this.out.textContent = 'Bench running. Keep this window in front and leave it alone for about a minute.';
    document.body.append(this.out);
  }

  /** Called once per frame. Returns the step to build when the bench moves on to its next one. */
  tick(time: number): BenchStep | null {
    if (this.phase === 'done') return null;
    if (this.phase === 'start') {
      const next = this.queue.shift();
      if (!next) return this.finish(), null;
      const step: BenchStep = {
        look: next.look,
        settings: this.settingsFor(next.look),
        common: {
          ...this.base,
          // The Original's whole budget, all on the one bloom.
          marksPerBloom: Math.round(ORIGINAL.points * next.m),
          strandsPerBloom: Math.round(ORIGINAL.strands * next.m),
          backdropPerBloom: Math.round(ORIGINAL.backdrop * next.m),
        },
      };
      if (tooBig(step.look, step.settings, step.common)) {
        this.results.push({ look: next.look, m: next.m, fps: null, info: `skipped: over ${MAX_PRIMITIVES_LABEL} primitives` });
        this.dropLook(next.look);
        return null;
      }
      this.step = next;
      this.phase = 'settle';
      this.t0 = -1;
      return step;
    }
    if (this.t0 < 0) this.t0 = time; // the first frame after a build includes the build itself
    // A look's first step also compiles its shaders, so it gets a longer warm-up.
    const settle = this.warmed.has(this.step!.look.key) ? 2 : 4;
    if (this.phase === 'settle' && time - this.t0 > settle) {
      this.warmed.add(this.step!.look.key);
      this.phase = 'measure';
      this.t0 = time;
      this.last = time;
      this.frameTimes = [];
    } else if (this.phase === 'measure') {
      this.frameTimes.push(time - this.last);
      this.last = time;
      if (time - this.t0 >= 3) {
        // Median frame time: one hitch from the rest of the system can't skew it.
        const sorted = [...this.frameTimes].sort((a, b) => a - b);
        const fps = 1 / sorted[Math.floor(sorted.length / 2)];
        const { look, m } = this.step!;
        this.results.push({ look, m, fps, info: this.describe() });
        if (fps < 20) this.dropLook(look);
        this.phase = 'start';
        this.out.textContent = this.table() + '\n…running';
      }
    }
    return null;
  }

  private dropLook(look: Look): void {
    this.queue = this.queue.filter((q) => q.look !== look);
  }

  private table(): string {
    const lines = this.results.map(
      (r) =>
        `${r.look.key.padEnd(8)} ×${r.m.toFixed(2).padEnd(5)} ${r.fps === null ? '      —           ' : `${r.fps.toFixed(0).padStart(5)} fps ${(1000 / r.fps).toFixed(1).padStart(5)} ms`}  ${r.info}`,
    );
    return lines.join('\n');
  }

  private finish(): void {
    this.phase = 'done';
    const best = this.looks.map((look) => {
      const ok = this.results.filter((r) => r.look === look && r.fps !== null && r.fps >= 57);
      const top = ok[ok.length - 1];
      const first = this.results.find((r) => r.look === look)?.m ?? '?';
      return `${look.key.padEnd(9)}${look.name.padEnd(18)} ${top ? `holds 57+ fps up to ×${top.m} (${top.info})` : `below 57 fps even at ×${first}`}`;
    });
    const backend = document.querySelector('#hud')?.textContent?.split('\n')[0] ?? '';
    this.out.textContent =
      `Bench done (${backend}, ×1 = the Original's whole bouquet: ${fmt(ORIGINAL.points)} points, ${fmt(ORIGINAL.strands)} strands, ${fmt(ORIGINAL.backdrop)} backdrop lines)\n\n` +
      `${this.table()}\n\nSummary\n${best.join('\n')}`;
    console.info(this.out.textContent);
  }
}

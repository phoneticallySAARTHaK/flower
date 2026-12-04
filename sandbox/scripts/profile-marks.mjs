// Times how long the CPU takes to make a carnation's marks, and prints where that time goes.
// Usage: pnpm profile-marks [marks] ["form=1&open=0.5" (carnation settings, URL names)]
// Loads the sandbox's TypeScript through Vite, so it runs the same code as the page.
import { Session } from 'node:inspector/promises';
import { createServer } from 'vite';

const marks = Number(process.argv[2] ?? 620_000);
const query = new URLSearchParams(process.argv[3] ?? '');
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const load = (path) => server.ssrLoadModule(`/src/${path}`);
const { carnationSurfaces } = await load('experiments/thread-look/carnation/bloom.ts');
const { CARNATION_DEFAULTS, CARNATION_PARAMS } = await load('experiments/thread-look/carnation/settings.ts');
const { measure, sampleSurfaces } = await load('experiments/thread-look/surface.ts');
const { markColors } = await load('experiments/thread-look/color.ts');
const { seededRandom } = await load('experiment.ts');

const settings = { ...CARNATION_DEFAULTS };
for (const [name, param] of Object.entries(CARNATION_PARAMS)) if (query.has(param)) settings[name] = Number(query.get(param));

function build() {
  const random = seededRandom(7);
  const t0 = performance.now();
  const surfaces = carnationSurfaces(settings, 1).map(measure);
  const t1 = performance.now();
  const front = [0, 0, 0];
  const back = [0, 0, 0];
  let sum = 0;
  sampleSurfaces(surfaces, marks, random, (surface, s, v, pos, normal) => {
    markColors(surface, s, v, normal, random, front, back);
    sum += pos[0] + front[0];
  });
  const t2 = performance.now();
  return { measure: t1 - t0, sample: t2 - t1, sum };
}

build(); // warm up the JIT
const session = new Session();
session.connect();
await session.post('Profiler.enable');
await session.post('Profiler.start');
const t = build();
const { profile } = await session.post('Profiler.stop');
console.log(`${marks.toLocaleString()} marks, 1 bloom: measure ${t.measure.toFixed(0)} ms, sample + colour ${t.sample.toFixed(0)} ms`);

// Self time by function, from the sampled call tree.
const byId = new Map(profile.nodes.map((n) => [n.id, n]));
const self = new Map();
const dt = (profile.endTime - profile.startTime) / profile.samples.length / 1000;
for (const id of profile.samples) {
  const { functionName, url, lineNumber } = byId.get(id).callFrame;
  const key = `${functionName || '(anonymous)'} ${url.split('/').slice(-2).join('/')}:${lineNumber + 1}`;
  self.set(key, (self.get(key) ?? 0) + dt);
}
for (const [key, ms] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`${ms.toFixed(0).padStart(6)} ms  ${key}`);
await server.close();

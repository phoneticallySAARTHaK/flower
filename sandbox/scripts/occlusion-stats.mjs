// Prints how open (unburied) the Solid mesh's vertices come out, as a histogram, and how long the bake takes.
// Usage: pnpm occlusion-stats ["variant settings as URL params, e.g. pattern=4"]
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const load = (path) => server.ssrLoadModule(`/src/experiments/thread-look/${path}`);
const { carnationSurfaces } = await load('carnation/bloom.ts');
const { CARNATION_DEFAULTS, CARNATION_PARAMS } = await load('carnation/settings.ts');
const { measure, frame } = await load('surface.ts');
const { occlusion } = await load('occlusion.ts');

const query = new URLSearchParams(process.argv[2] ?? '');
const settings = { ...CARNATION_DEFAULTS };
for (const [name, param] of Object.entries(CARNATION_PARAMS)) if (query.has(param)) settings[name] = Number(query.get(param));
const surfaces = carnationSurfaces(settings).map(measure);
let verts = 0;
let tris = 0;
for (const m of surfaces) {
  verts += (m.surface.grid[0] + 1) * (m.surface.grid[1] + 1);
  tris += 2 * m.surface.grid[0] * m.surface.grid[1];
}
const position = new Float32Array(verts * 3);
const normal = new Float32Array(verts * 3);
const index = new Uint32Array(tris * 3);
const p = [0, 0, 0], nn = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0];
let n = 0, k = 0;
for (const m of surfaces) {
  const [ns, nv] = m.surface.grid;
  const first = n;
  for (let i = 0; i <= ns; i++)
    for (let j = 0; j <= nv; j++, n++) {
      frame(m.surface, 1 - (1 - i / ns) ** 1.5, (j / nv) * 2 - 1, p, nn, a, b);
      position.set(p, n * 3);
      normal.set(nn, n * 3);
      if (i < ns && j < nv) {
        const q = first + i * (nv + 1) + j;
        index.set([q, q + nv + 1, q + 1, q + nv + 1, q + nv + 2, q + 1], k);
        k += 6;
      }
    }
}
const t0 = performance.now();
const { front, back } = occlusion(position, normal, index);
console.log(`${verts.toLocaleString()} vertices, bake ${(performance.now() - t0).toFixed(0)} ms`);
for (const [name, arr] of [['front', front], ['back', back]]) {
  const bins = new Array(10).fill(0);
  for (const x of arr) bins[Math.min(9, Math.floor(x * 10))]++;
  console.log(name.padEnd(6), bins.map((c, i) => `${(i / 10).toFixed(1)}:${((100 * c) / arr.length).toFixed(0)}%`).join(' '));
}
await server.close();

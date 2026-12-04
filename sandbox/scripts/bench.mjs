// Runs the thread-look bench with the 60 fps cap lifted, one variant per fresh page, and saves the
// combined table in bench-results/.
// Usage: pnpm bench [dpr] [extra query]   e.g. pnpm bench 2 "&aa"   (default dpr 1; add "&webgl" for WebGL2)
import { mkdir, writeFile } from 'node:fs/promises';
import { BASE_URL, launch } from './browser.mjs';

const dpr = process.argv[2] ?? '1';
const extra = process.argv[3] ?? '';
const rows = [];
const summary = [];
let header = '';
for (const variant of ['A', 'B', 'C', 'D']) {
  // A fresh browser per variant: freeing a big previous variant can slow the next one's first steps.
  const { browser, page } = await launch({ uncapped: true });
  await page.goto(`${BASE_URL}?exp=thread-look&bench=${variant}&dpr=${dpr}${extra}`);
  await page.waitForFunction(() => document.querySelector('.bench-out')?.textContent?.startsWith('Bench done'), null, {
    timeout: 300_000,
    polling: 1000,
  });
  const text = await page.evaluate(() => document.querySelector('.bench-out').textContent);
  await browser.close();
  const [head, body] = text.split('\n\n');
  header = head;
  const [table, sum] = body !== undefined ? [body, text.split('Summary\n')[1] ?? ''] : ['', ''];
  rows.push(...table.split('\n').filter((l) => /^[ABCD] /.test(l)));
  summary.push(...sum.split('\n').filter(Boolean));
  console.log(rows.filter((l) => l.startsWith(variant)).join('\n'));
}

const text = `${header}\n\n${rows.join('\n')}\n\nSummary\n${summary.join('\n')}`;
const label = `thread-look_dpr${dpr}${extra.replace(/[&?=]+/g, '_')}`;
const outDir = new URL('../bench-results/', import.meta.url);
await mkdir(outDir, { recursive: true });
await writeFile(new URL(`${label}.txt`, outDir), `${new Date().toISOString()}  ${BASE_URL}?exp=thread-look&bench=<variant>&dpr=${dpr}${extra}\n${text}\n`);

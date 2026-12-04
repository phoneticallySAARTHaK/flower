// Screenshots sandbox pages. Usage: pnpm shoot <name>=<query> ...
// Example: pnpm shoot C-close="exp=thread-look&look=stitches&zoom=4&at=-0.5,1.35"
// Saves shots/<name>.png. shots/ is gitignored, because a shot taken with ?ref contains the Original's frame.
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { BASE_URL, launch } from './browser.mjs';

const jobs = process.argv.slice(2);
if (jobs.length === 0) {
  console.log('Usage: pnpm shoot <name>=<query> ...');
  process.exit(1);
}
const outDir = new URL('../shots/', import.meta.url);
await mkdir(outDir, { recursive: true });
const { browser, page } = await launch();
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.log(`  [${m.type()}] ${m.text().slice(0, 300)}`);
});
for (const job of jobs) {
  const eq = job.indexOf('=');
  const name = job.slice(0, eq);
  const query = job.slice(eq + 1);
  await page.goto(`${BASE_URL}?${query}`);
  await page.waitForTimeout(Number(process.env.WAIT ?? 6000)); // build, shader compile, first frames
  const hud = await page.evaluate(() => document.querySelector('#hud')?.textContent ?? '');
  await page.screenshot({ path: fileURLToPath(new URL(`${name}.png`, outDir)) });
  console.log(`${name}: ${query}\n  hud: ${hud.replace(/\s+/g, ' ').slice(0, 400)}`);
}
await browser.close();

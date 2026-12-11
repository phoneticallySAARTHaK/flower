// Screenshots sandbox pages. Usage: pnpm shoot <name>=<query> ...
// Example: pnpm shoot C-close="exp=thread-look&look=stitches&zoom=4&at=-0.5,1.35"
// Saves shots/<name>.png. SELECTOR=canvas saves just that element (the picture without the page around it).
// Needs a window as big as the canvas: VIEWPORT=1400x1740 with ?aspect=3:4&height=1720&dpr=1 gives a 1290x1720 picture. shots/ is gitignored, because a shot taken with ?ref contains the Original's frame.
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
  const path = fileURLToPath(new URL(`${name}.png`, outDir));
  if (process.env.SELECTOR) await page.locator(process.env.SELECTOR).first().screenshot({ path });
  else await page.screenshot({ path });
  console.log(`${name}: ${query}\n  hud: ${hud.replace(/\s+/g, ' ').slice(0, 400)}`);
}
await browser.close();

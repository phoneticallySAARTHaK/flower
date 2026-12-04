// Launches headless Brave (or another Chromium) on the hardware GPU, for the scripts in this folder.
// CHROMIUM sets the browser executable (default /usr/bin/brave). The dev server must be running: pnpm dev.
import { chromium } from 'playwright-core';

export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173/';

/** uncapped: lift the 60 fps cap, so frame rates show real cost instead of the screen's refresh rate. */
export async function launch({ uncapped = false } = {}) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM ?? '/usr/bin/brave',
    headless: true,
    args: [
      '--hide-scrollbars',
      // Hardware WebGPU on Linux; without Vulkan, Chromium falls back to a slow CPU renderer.
      '--enable-features=Vulkan',
      '--use-angle=vulkan',
      '--enable-unsafe-webgpu',
      ...(uncapped ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []),
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1300, height: 930 } });
  page.on('pageerror', (e) => console.log(`[pageerror] ${e.message}`));
  return { browser, page };
}

# sandbox

Throwaway experiments for the prototype tickets on the map. Nothing here is the finished app.

Vite + TypeScript + three.js (r187). It uses the WebGPU renderer, which falls back to WebGL2 by itself when the browser has no WebGPU. All shaders are TSL.

## Run

```sh
cd sandbox
pnpm install
pnpm dev           # http://localhost:5173
pnpm build         # type-check, then a production build in dist/
```

With `pnpm dev` running, two scripts drive headless Brave on the hardware GPU (`CHROMIUM=<path>` picks another Chromium):

```sh
pnpm shoot <name>=<query> ...   # screenshots into shots/ (gitignored: a ?ref shot holds the Original's frame)
pnpm bench [dpr] ["&aa"]        # thread-look's bench with the 60 fps cap lifted; saves bench-results/<settings>.txt
pnpm profile-marks [marks] ["form=1"]  # times making one carnation's marks on the CPU, and where the time goes
pnpm occlusion-stats ["colour=4"]       # how buried the Solid mesh's vertices come out (a histogram), and the bake's time
python3 scripts/compare-colours.py <render> <box> <photo> <box> [red|white]  # a render's flower colours against a photo's, by brightness
```

Results saved before the looks were split into modules use the old labels: A = Dots, B = 1 px points (dropped), C = Stitches, D = Solid mesh.

## Page settings (query string)

| Setting | Effect |
| --- | --- |
| `?exp=<name>` | Which experiment runs: a file in `src/experiments/`. Default `test-cloud`. The HUD's dropdown does the same. |
| `?webgl` | Force the WebGL2 backend. The HUD's "force WebGL2" link toggles it. |
| `?gputime` | Show GPU time per frame from timestamp queries, where the browser supports them. |
| `?aspect=9:16` | Canvas shape. Default is the Original's screencast frame, 631:898. |
| `?height=800` | Fix the canvas height in CSS pixels, for repeatable measurements. Default: as tall as the window allows. |
| `?dpr=1` | Pixel ratio. Default is the screen's. |
| `?aa` | Turn on multisample antialiasing (MSAA), as the Original does. Off by default. |
| `?ref` or `?ref=<file>` | Show a reference image beside the canvas, from `public/local/` (default `original-0m03.png`). |

`test-cloud` also takes `?n=` (point count, default 200000) and `?size=` (point size in CSS px, default 2).

`thread-look` (prototype for "Which rendering technique gives the thread look?" and "How do we generate the carnation bloom's shape?") takes `?variant=red|white-red` (the bar), `?look=mesh|stitches|dots`, `?n=` (marks per bloom), `?m=`, `?size=`, `?sw=`, `?blend=add`, `?still`, `?zoom=` with `?at=x,y`, and `?bench` (all looks, or `?bench=stitches`). The carnation takes `?form=1` (spray), `?petals=`, `?open=`, `?frill=`, `?teeth=`, `?cut=`, `?rings=1`, `?colour=0..4`, `?calyx=` and `?seed=`. A control panel (top right) has a slider for each of them except `?bench` and keeps the URL in step, so a look you like can be copied.

Each look is its own file in `src/experiments/thread-look/looks/`, listed in `looks/index.ts`. To add one, write a file that default-exports a `Look` (see `thread-look/look.ts`: key, name, one-line description, settings, `build`, `primitives`, and its own panel section) and add one line to the registry. The panel, the switcher bar, the arrow keys, the URL and the bench pick it up. A look only sees surfaces (`thread-look/surface.ts`: a point, colour and light for each (s, v)); the carnation's petals, calyx, epicalyx and stem are surfaces built in `thread-look/carnation/`. Colours, edge strands, Backdrop and sway are shared files next to it. The comment at the top of `src/experiments/thread-look.ts` explains the layout and each setting.

## Reference image

`public/local/` is gitignored, so frames from the Original's screencast stay on your machine. Put a frame there and open `?ref=<file>`, or drop any image file onto the page.

## Reading the numbers

- The HUD's first line names the backend, and for WebGPU the adapter. In Brave/Chrome on Linux, WebGPU is off by default. Launching with `--enable-features=Vulkan` gives hardware WebGPU, and no `brave://flags` are needed. **"WebGPU (SOFTWARE: google swiftshader)"** means the browser gave you its CPU fallback (that's what `#enable-unsafe-webgpu` does without Vulkan), which is very slow.
- FPS can't go above the screen's refresh rate, so on a 60 Hz screen it reads about 60 whether a frame takes 3 ms or 15 ms. Use `?gputime`, or raise `?n=` until FPS drops, to see the headroom.
- Chromium drops a window that is hidden or behind other windows to 1 frame per second. Keep the window in front while measuring.

## Adding an experiment

Add `src/experiments/<name>.ts` that default-exports an `ExperimentFactory` (see `src/experiment.ts`). It returns a scene, a perspective camera, an optional HUD line and an optional per-frame `update`. It shows up in the dropdown automatically.

Import three.js only from `three/webgpu` and `three/tsl`. Addons such as `three/addons/controls/OrbitControls.js` are fine: `vite.config.ts` points their bare `three` import at the WebGPU build, so only one copy of three.js loads.

Two three.js facts that shape experiments:

- `Points` are always 1 px. For bigger points, use a `Sprite` with a `PointsNodeMaterial` and `sprite.count = n` (one instanced quad per point), as `test-cloud.ts` does.
- `ShaderMaterial` (GLSL) doesn't work with this renderer. Write shaders in TSL.

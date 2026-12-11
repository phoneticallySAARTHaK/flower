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

It is also live at <https://phoneticallysaarthak.github.io/flower/>, rebuilt from `main` by `.github/workflows/pages.yml` on every push. [`public/guide.md`](public/guide.md) (served at <https://phoneticallysaarthak.github.io/flower/guide.md>) explains every setting and control, for people and for AI agents asked about the page. Keep it in step with the settings.

With `pnpm dev` running, two scripts drive headless Brave on the hardware GPU (`CHROMIUM=<path>` picks another Chromium):

```sh
pnpm shoot <name>=<query> ...   # screenshots into shots/ (gitignored: a ?ref shot holds the Original's frame)
pnpm bench [dpr] ["&aa"]        # thread-look's bench with the 60 fps cap lifted; saves bench-results/<settings>.txt
pnpm profile-marks [marks] ["form=1"]  # times making one carnation's marks on the CPU, and where the time goes
pnpm occlusion-stats ["colour=4"]       # how buried the Solid mesh's vertices come out (a histogram), and the bake's time
python3 scripts/compare-colours.py <render> <box> <photo> <box> [red|white]  # a render's flower colours against a photo's, by brightness
```

## Blind test kit

`scripts/blind-test.py` runs the **Blind test** from the map: pairs of crops, one from a Still and one from a real carnation photo, shuffled, judged by the human and pre-checked by an AI-vision agent. Python 3 with Pillow; run it from `sandbox/`. Until real Stills exist, use a Preview screenshot as the Still.

1. **Get a Still-sized picture.** With `pnpm dev` running (it may pick another port: set `BASE_URL=http://localhost:<port>/`): `VIEWPORT=1400x1740 SELECTOR=canvas pnpm shoot oddred="variant=odd-red&clean&still&aspect=3:4&height=1720&dpr=1"` writes `shots/oddred.png` at 1290x1720, the Still's shape.
2. **Cut the pairs.** `python3 scripts/blind-test.py cut --spec scripts/blind-test-spec.odd-red.json --still shots/oddred.png --photo ../reference/local/carnations/odd-red.jpg --out shots/blind/<run> --seed 30`. The spec file lists the crop boxes (whole frame, bouquet, heart, rim, Cone, asters, stems, yellow and white blooms, bud). Each pair has a box on the Still and a box on the photo, picked to show the same thing at the same scale; both come out the same size, saved the same way (no upscaling, same JPEG settings), so neither side gives itself away by size or file type. The seed decides pair order and which side the real photo is on; leave `--seed` off for a random one (it is always recorded). It warns when a crop's sharpness differs by more than 2x, since that alone could give the Still away.
3. **The human's run.** Open `shots/blind/<run>/judge.html` in a browser (a local file, never deployed). Click the side you think is the real photo, or press the left or right arrow key. After the last pair it asks whether the Still is beautiful, then prints the score and the pass rule: 6 or fewer right out of 10 passes (for other counts, at most 60% right), and the Still must also be beautiful. "Download picks.json" saves the picks.
4. **The agent's run.** Look at each `shots/blind/<run>/pairs/pNN.png` (both crops with LEFT and RIGHT captions) and nothing in `key/`. Write the guesses, before opening the key, as `{"picks": {"p01": "left", "p02": "right", ...}, "notes": "..."}` in a file, then score it: `python3 scripts/blind-test.py score --run shots/blind/<run> --picks <file>`. The same `score` command also scores the human's `picks.json`.

The answer key is `shots/blind/<run>/key/key.json` (seed, which side was real, and the boxes), kept apart from `pairs/`. The page itself holds only hashed answers. To add a Variant or a new framing, copy the spec file and change the boxes; a pair's two boxes must have the same shape.

Everything here goes under `shots/`, which is gitignored: **crops of the reference photos must never be committed.** Only the scripts and the spec (numbers only) are in git. The page is not in the Vite build, so it is not deployed.

Results saved before the looks were split into modules use the old labels: A = Dots, B = 1 px points (dropped), C = Stitches, D = Solid mesh.

## Page settings (query string)

| Setting | Effect |
| --- | --- |
| `?exp=<name>` | Which experiment runs: a file in `src/experiments/`. Default `thread-look`. The HUD's dropdown does the same. |
| `?clean` | Only the picture: no HUD, control panel or bar (for screenshots). |
| `?webgl` | Force the WebGL2 backend. The HUD's "force WebGL2" link toggles it. |
| `?gputime` | Show GPU time per frame from timestamp queries, where the browser supports them. |
| `?aspect=9:16` | Canvas shape. Default is the Original's screencast frame, 631:898. |
| `?height=800` | Fix the canvas height in CSS pixels, for repeatable measurements. Default: as tall as the window allows. |
| `?dpr=1` | Pixel ratio. Default is the screen's. |
| `?aa` | Turn on multisample antialiasing (MSAA), as the Original does. Off by default. |
| `?ref` or `?ref=<file>` | Show a reference image beside the canvas, from `public/local/` (default `original-0m03.png`). Local only: `public/local/` is never deployed. |

`test-cloud` also takes `?n=` (point count, default 200000) and `?size=` (point size in CSS px, default 2).

`thread-look` (prototype for "Which rendering technique gives the thread look?" and "How do we generate the carnation bloom's shape?") takes `?variant=red|white-red|orange` (the bar) and `?look=mesh|stitches|dots`. The carnation takes `?form=`, `?petals=`, `?open=`, `?frill=`, `?teeth=`, `?cut=`, `?rings=`, `?colour=`, `?calyx=` and `?seed=`. Lighting takes `?sun=`, `?skylight=`, `?backlight=`, `?contrast=`, `?floor=`, `?bounce=` and `?bg=rrggbb,rrggbb`. The camera takes `?zoom=`, `?turn=`, `?tilt=` and `?at=x,y[,z]`. There are also `?n=`, `?m=`, `?size=`, `?sw=`, `?blend=add`, `?still` and `?bench` (all looks, or `?bench=stitches`). A control panel (top right) has a control for each of them except `?bench`. Dragging on the picture moves the camera. The URL is kept in step once changes pause, so a view you like can be copied. Ranges live next to each setting and are shared by the panel and the URL; `public/guide.md` lists them all.

Each look is its own file in `src/experiments/thread-look/looks/`, listed in `looks/index.ts`. To add one, write a file that default-exports a `Look` (see `thread-look/look.ts`: key, name, one-line description, settings, `build`, `primitives`, and its own panel section) and add one line to the registry. The panel, the switcher bar, the arrow keys, the URL and the bench pick it up. A look only sees surfaces (`thread-look/surface.ts`: a point, colour and light for each (s, v)); the carnation's petals, calyx, epicalyx and stem are surfaces built in `thread-look/carnation/`. Colours, edge strands, Backdrop and sway are shared files next to it. Each reference-photo variant is a file in `thread-look/carnation/variants/`, listed in `variants/index.ts`; each petal colour pattern is a file in `thread-look/carnation/patterns/`, listed in `patterns/index.ts`. A new variant or pattern is one file plus one line in its registry. The comment at the top of `src/experiments/thread-look.ts` explains the layout and each setting.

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

/**
 * PROTOTYPE, throwaway. Tickets: "Which rendering technique gives the thread look?" and "How do we
 * generate the carnation bloom's shape?"
 *
 * A coded carnation in variants modelled on the reference photos (thread-look/carnation/variants/index.ts),
 * stepped through with the bar at the bottom of the page, the ← → keys or `?variant=red|white-red|orange`.
 * It can be drawn three ways, each one a "look" in its own file, picked with `?look=<key>` or the
 * control panel (top right). Solid mesh is the default:
 *
 *   stitches  Stitches: short instanced quads laid along each surface like long-and-short
 *             stitches, and edge strands as tapered quads that can be wider than 1 px and still blend.
 *   dots      Dots: square dots drawn as instanced quads sized in pixels, plus 1 px blended strands on
 *             the petal edges. The Original's recipe, rebuilt for three.js's WebGPU renderer.
 *   mesh      Solid mesh (the default): one smooth triangle mesh per surface, lit by a key light with soft
 *             shadows, a sky fill and a light from behind, baked occlusion that darkens the crevices, and light
 *             through the petals; no strands and no Backdrop.
 *
 * Dots and Stitches also draw the Backdrop: 1 px grey lines at alpha 0.2 behind the bloom, on black. Solid mesh
 * is lit instead: it gets the variant's photo background and lighting (variants/index.ts) and is tone-mapped.
 *
 * The flower is built from surfaces (petals, calyx, epicalyx scales, stem), each a function of (s, v);
 * a look only ever sees surfaces. Everything here is written from scratch: no code from the Original.
 *
 * Layout (this file is the experiment: the page, the URL, the panel and bench wiring):
 *   thread-look/look.ts        the `Look` interface every look implements, and the shared counts
 *   thread-look/looks/*.ts     one file per look; looks/index.ts is the registry (new look: one file + one line)
 *   thread-look/carnation/*.ts the carnation: settings and forms, petal, calyx/epicalyx/stem, bloom
 *   thread-look/carnation/variants/  one file per reference-photo variant, listed in variants/index.ts
 *   thread-look/carnation/patterns/  one file per petal colour pattern, listed in patterns/index.ts
 *   thread-look/surface.ts, color.ts, strands.ts, backdrop.ts, sway.ts, gpu.ts, math.ts
 *                              the shared parts a look takes as input: surfaces and their sampling,
 *                              colours and lighting, edge strands, Backdrop, sway, small GPU helpers
 *   thread-look/bouquet.ts     builds the carnations + one look + strands + Backdrop (the single build path)
 *   thread-look/state.ts       the settings, read from and written to the URL
 *   thread-look/panel.ts       the control panel; thread-look/switcher.ts the bar and keys; bench.ts the bench
 *
 * Control panel (top right): a slider, switch, dropdown or colour picker for every setting below except
 * ?bench, in folders Carnation, Look, Lighting (lit looks only), Density, Motion and Camera, plus Reset. The
 * Look folder shows the section of the active look only; each look brings its own. Dragging on the picture
 * moves the camera, and the Camera folder follows it. The panel starts from the URL's values and writes
 * changes back to the URL with history.replaceState, once changes pause (state.ts: only what differs from
 * the defaults and the variant), so a view can be copied and shared. Sizes, widths, blending, sway, the
 * background and the camera change live; the look, the carnation, the lighting and the counts rebuild (after
 * a 150 ms pause in a drag). A setup over MAX_PRIMITIVES is not built: the HUD says so. ?bench hides the
 * panel, so it can't disturb timings.
 *
 * Settings (URL). public/guide.md lists every one with its range, for people and AI agents; keep it in step.
 *   ?variant=    red (default), white-red, orange, odd-red, picotee, dusty-rose, garden, night-rim or
 *                night-open; the carnation, lighting and background below start from it
 *   ?look=       mesh (default), stitches or dots
 *   ?form= ?petals= ?open= ?frill= ?teeth= ?cut= ?rings= ?colour= ?calyx= ?seed=   the carnation (settings.ts)
 *   ?sun= ?skylight= ?backlight= ?contrast= ?floor= ?bounce=   lighting, lit looks only (variants/index.ts)
 *   ?bg=rrggbb,rrggbb   background top and bottom, lit looks only
 *   ?zoom= ?turn= ?tilt= ?at=x,y[,z]   the camera: closeness, degrees around and above, the point it circles
 *   ?n= ?m=      marks per bloom, and a multiplier on every count (not for mesh)
 *   ?size= ?sw=  dot and stitch width, and the stitches look's strand width, in CSS px
 *   ?blend=add   additive strands instead of normal alpha blending
 *   ?still       no sway (for screenshots)
 *   ?bench       run every look at 0.5×, 1×, 2× and 3.4× the Original's whole-bouquet budget and print a
 *                table of median frame rates. ?bench=stitches (or ?bench=dots,mesh) runs only those
 *                (scripts/bench.mjs runs each look in a fresh page, so no look pays for freeing the one before it)
 * The page itself (main.ts) takes ?clean, ?webgl, ?aa, ?dpr, ?aspect, ?height and ?gputime.
 */
import {
  Color,
  Group,
  MathUtils,
  NeutralToneMapping,
  NoToneMapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  Spherical,
  Vector3,
} from 'three/webgpu';
import { mix, screenUV, uniform } from 'three/tsl';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Experiment, ExperimentFactory } from '../experiment';
import { Bench } from './thread-look/bench';
import { type Built, buildBouquet, primitives } from './thread-look/bouquet';
import { type Common, type Look, MAX_PRIMITIVES } from './thread-look/look';
import { LOOKS } from './thread-look/looks';
import { fmt } from './thread-look/math';
import { controlPanel } from './thread-look/panel';
import { RANGES, type State, applyVariant, commonFrom, resetState, stateFromParams, writeUrl } from './thread-look/state';
import { switcherBar } from './thread-look/switcher';
import { VARIANTS } from './thread-look/carnation/variants';
import { uTime } from './thread-look/sway';

const threadLook: ExperimentFactory = ({ params, canvas, renderer }) => {
  const state = stateFromParams(params, LOOKS);
  const pixelRatio = renderer.getPixelRatio();
  // Only Solid mesh is lit; its key light casts soft shadows so petals shade the ones beneath them.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const common = (): Common => commonFrom(state, pixelRatio);
  const activeLook = (): Look => LOOKS.find((l) => l.key === state.look)!;
  const benching = params.has('bench');
  // scripts/bench.mjs reads this to know which looks to run.
  document.documentElement.dataset.looks = LOOKS.map((l) => l.key).join(',');

  const scene = new Scene();
  // A lit look sits in front of its variant's photo background, top to bottom, and is tone-mapped so highlights roll off.
  const skyTop = uniform(new Color());
  const skyBottom = uniform(new Color());
  const background = mix(skyTop, skyBottom, screenUV.y);
  function applyBackdropFor(look: Look): void {
    skyTop.value.set(state.bg.top);
    skyBottom.value.set(state.bg.bottom);
    scene.backgroundNode = look.lit ? background : null;
    renderer.toneMapping = look.lit ? NeutralToneMapping : NoToneMapping;
  }
  const root = new Group();
  scene.add(root);
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  /** The camera's distance at zoom 1, where a bloom spans about half the canvas. */
  const DISTANCE = 12.2;
  // Dragging, the wheel and pinching stay inside the ranges the panel and the URL use.
  controls.minDistance = DISTANCE / RANGES.zoom[1];
  controls.maxDistance = DISTANCE / RANGES.zoom[0];
  controls.minPolarAngle = MathUtils.degToRad(90 - RANGES.tilt[1]);
  controls.maxPolarAngle = MathUtils.degToRad(90 - RANGES.tilt[0]);
  controls.maxTargetRadius = RANGES.at[1];
  const spherical = new Spherical();
  const offset = new Vector3();
  /** Puts the camera where the state says: ?zoom= ?turn= ?tilt= around the point ?at=x,y,z. */
  function applyCamera(): void {
    controls.target.set(state.atX, state.atY, state.atZ);
    spherical.set(DISTANCE / state.zoom, MathUtils.degToRad(90 - state.tilt), MathUtils.degToRad(state.turn));
    camera.position.setFromSpherical(spherical).add(controls.target);
    controls.update();
  }
  applyCamera();
  // Dragging moves the camera every frame; once it settles, the state, the panel and the URL catch up.
  let settle: ReturnType<typeof setTimeout> | undefined;
  controls.addEventListener('change', () => {
    clearTimeout(settle);
    settle = setTimeout(readCamera, 150);
  });
  function readCamera(): void {
    spherical.setFromVector3(offset.copy(camera.position).sub(controls.target));
    state.zoom = DISTANCE / spherical.radius;
    state.turn = MathUtils.radToDeg(spherical.theta);
    state.tilt = 90 - MathUtils.radToDeg(spherical.phi);
    [state.atX, state.atY, state.atZ] = controls.target.toArray();
    panel?.sync();
    writeUrl(state, LOOKS);
  }

  let current: Built | null = null;
  /** The look `current` was built for, and how long it took. */
  let shown: { look: Look; ms: number } | null = null;
  /** Set while the wanted setup is too big to build; the HUD says so and the previous bouquet stays up. */
  let blocked: string | null = null;
  const experiment: Experiment = { scene, camera, info: '', update };

  /** The HUD line for what is on screen, with the live settings (size, widths, blending) as they are now. */
  function describeShown(): string {
    const { look, ms } = shown!;
    return `${current!.describe(common(), state.settings[look.key])} · built in ${fmt(ms)} ms`;
  }
  function refreshInfo(): void {
    if (blocked) experiment.info = blocked;
    else if (current && shown) experiment.info = describeShown();
  }

  /** The single path that puts a bouquet on screen. A step from the bench goes through it too. */
  function show(look: Look, settings: State['settings'][string], c: Common): void {
    const cost = primitives(look, settings, c);
    if (cost > MAX_PRIMITIVES) {
      blocked =
        `Not drawn: about ${fmt(cost)} marks is over the ${fmt(MAX_PRIMITIVES)} limit.\n` +
        `Lower "Marks per bloom" or "Density ×".${current ? ' Still showing the last look that fit.' : ''}`;
      refreshInfo();
      return;
    }
    blocked = null;
    current?.dispose();
    root.clear();
    const start = performance.now();
    current = buildBouquet(look, settings, c);
    applyBackdropFor(look);
    shown = { look, ms: performance.now() - start };
    root.add(current.group);
    refreshInfo();
  }
  const showState = (): void => show(activeLook(), state.settings[state.look], common());

  // --- Changes from the panel, the bar and the keys all come through here.
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending = false;
  const rebuildNow = (): void => {
    clearTimeout(timer);
    if (!pending) return;
    pending = false;
    showState();
  };
  const rebuildSoon = (): void => {
    pending = true;
    clearTimeout(timer);
    timer = setTimeout(rebuildNow, 150);
    writeUrl(state, LOOKS);
  };
  const live = (): void => {
    current?.applyLive(common(), state.settings[shown!.look.key]);
    refreshInfo();
    writeUrl(state, LOOKS);
  };
  const setLook = (key: string): void => {
    state.look = key;
    panel?.sync();
    pending = true;
    rebuildNow();
    writeUrl(state, LOOKS);
  };

  // The bar steps through the variants (one per reference photo); the panel's Look menu picks the look.
  const setVariant = (key: string): void => {
    applyVariant(state, key);
    bar.set(key);
    panel?.sync();
    pending = true;
    rebuildNow();
    writeUrl(state, LOOKS);
  };
  const bar = switcherBar(VARIANTS, setVariant);
  bar.set(state.variant);
  const panel = benching
    ? null // the panel would disturb the timings
    : controlPanel(state, LOOKS, {
        live,
        rebuildSoon,
        rebuildNow,
        camera: () => {
          applyCamera();
          writeUrl(state, LOOKS);
        },
        background: () => {
          if (shown) applyBackdropFor(shown.look);
          writeUrl(state, LOOKS);
        },
        look: setLook,
        reset() {
          resetState(state, LOOKS);
          bar.set(state.variant);
          panel?.sync();
          applyCamera();
          pending = true;
          rebuildNow();
          live();
        },
      });

  // --- Bench
  const wanted = (params.get('bench') ?? '').toLowerCase().split(',').filter(Boolean);
  const bench = benching
    ? new Bench(
        LOOKS.filter((l) => wanted.length === 0 || wanted.includes(l.key)),
        common(),
        (look) => state.settings[look.key],
        describeShown,
      )
    : null;
  if (bench) bar.hide();
  else showState();

  function update(time: number): void {
    uTime.value = time;
    if (state.sway) {
      root.rotation.y = Math.sin(time * 0.23) * 0.1;
      root.rotation.x = Math.sin(time * 0.17 + 1) * 0.04;
    } else {
      root.rotation.set(0, 0, 0);
    }
    controls.update();
    if (bench) {
      const step = bench.tick(time);
      if (step) {
        show(step.look, step.settings, step.common);
        experiment.info = `bench: ${describeShown()}`;
      }
    }
  }

  return experiment;
};

export default threadLook;

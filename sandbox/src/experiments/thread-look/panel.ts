/**
 * The control panel: one folder per module of the future app (Carnation, Look, Lighting, Density, Motion, Camera).
 * The Look folder holds a section per look, supplied by the look itself; only the active one shows. Lighting
 * shows only for a lit look. Every control keeps to its setting's range (the URL uses the same ranges).
 */
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import { type Look, tip } from './look';
import { RANGES, type State } from './state';
import { CARNATION_RANGES, FORMS, PATTERNS } from './carnation/settings';
import { LIGHT_RANGES } from './carnation/variants';

/** What the panel asks the page to do. */
export interface PanelActions {
  /** Something changed that needs no rebuild (size, width, blending, sway). */
  live(): void;
  /** Something changed that needs a rebuild. The page debounces it. */
  rebuildSoon(): void;
  /** Apply a pending rebuild right now (a drag ended, or a discrete choice was made). */
  rebuildNow(): void;
  camera(): void;
  /** The background colours changed (no rebuild). */
  background(): void;
  /** The Look dropdown changed. */
  look(key: string): void;
  reset(): void;
}

export function controlPanel(state: State, looks: Look[], on: PanelActions): { sync(): void } {
  const gui = new GUI({ title: 'Settings' });
  // On a phone the open panel would cover the whole flower: start it closed (tap its title to open it).
  if (window.matchMedia('(max-width: 700px)').matches) gui.close();
  /** Count-like controls: rebuild shortly after the last change while dragging, and at once when it ends. */
  const rebuilds = <C extends { onChange(f: () => void): C; onFinishChange(f: () => void): C }>(c: C): C =>
    c.onChange(() => on.rebuildSoon()).onFinishChange(() => on.rebuildNow());

  // Carnation: the flower's shape and colour. Every change rebuilds it.
  const flower = gui.addFolder('Carnation');
  tip(flower, 'The flower itself: its form, how open it is, its petals and its colour.');
  const f = state.flower;
  tip(
    flower
      .add(f, 'form', Object.fromEntries(FORMS.map((form, i) => [form.name, i])))
      .name('Form')
      .onChange(() => {
        // Each form brings its own petal and tooth counts.
        const form = FORMS[f.form];
        f.petals = form.petals;
        f.teeth = form.teeth;
        for (const c of flower.controllers) c.updateDisplay();
        on.rebuildNow();
      }),
    'Standard: one big bloom (about 8 cm) with many petals and a high centre. Spray: smaller (about 5 cm), fewer petals, flatter.',
  );
  tip(rebuilds(flower.add(f, 'petals', ...CARNATION_RANGES.petals).name('Petals')), 'Real carnations: 5 in a single bloom, 26–33 in a spray, 40 or more in a standard.');
  tip(rebuilds(flower.add(f, 'opening', ...CARNATION_RANGES.opening).name('Opening')), '0 is a closed bud; 1 is fully open, the outer petals bent back past flat.');
  tip(rebuilds(flower.add(f, 'frill', ...CARNATION_RANGES.frill).name('Frills')), 'How much the petals ruffle. 1 is the ratio measured on real ruffled edges.');
  tip(rebuilds(flower.add(f, 'teeth', ...CARNATION_RANGES.teeth).name('Teeth')), 'Teeth across the edge of the biggest petals; smaller petals get fewer.');
  tip(rebuilds(flower.add(f, 'cut', ...CARNATION_RANGES.cut).name('Tooth depth')), 'How deep the notches between the teeth go, as a share of the petal length.');
  tip(
    flower
      .add(f, 'rings', { 'Golden spiral': 0, 'Rings of five': 1 })
      .name('Arrangement')
      .onChange(() => on.rebuildNow()),
    'How the petals are placed around the centre. Nobody has measured which a carnation uses; both look plausible.',
  );
  tip(
    flower
      .add(f, 'pattern', Object.fromEntries(PATTERNS.map((name, i) => [name, i])))
      .name('Colour')
      .onChange(() => on.rebuildNow()),
    'Colour patterns from the reference photos.',
  );
  tip(rebuilds(flower.add(f, 'calyx', ...CARNATION_RANGES.calyx).name('Calyx length')), 'The green tube under the petals: its length over its width.');
  tip(rebuilds(flower.add(f, 'blooms', ...CARNATION_RANGES.blooms).name('Blooms')), 'How many blooms stand together, stems meeting below. Each varies a little in opening, size and seed; ones behind are drawn coarser to keep the scene fast.');
  tip(rebuilds(flower.add(f, 'seed', ...CARNATION_RANGES.seed).name('Seed')), 'A different seed gives the same kind of flower with different small irregularities.');

  // Look: how the flower is drawn. A dropdown, then the active look's own section.
  const lookFolder = gui.addFolder('Look');
  tip(lookFolder, 'How the petals are drawn. (The bar at the bottom and the left and right arrow keys change the variant, not the look.)');
  const dropdown = lookFolder
    .add(state, 'look', Object.fromEntries(looks.map((l) => [l.name, l.key])))
    .name('Look')
    .onChange((key: string) => on.look(key));
  looks.forEach((look, i) => {
    // Hovering an entry of the open list explains it.
    const option = (dropdown as unknown as { $select: HTMLSelectElement }).$select.options[i];
    option.title = look.description;
  });
  const sections = new Map<string, GUI>();
  for (const look of looks) {
    const folder = lookFolder.addFolder(look.name);
    tip(folder, look.description);
    look.panel(folder, state.settings[look.key], {
      live: on.live,
      rebuildSoon: on.rebuildSoon,
      rebuildNow: on.rebuildNow,
    });
    sections.set(look.key, folder);
  }
  tip(
    lookFolder
      .add(state, 'additive')
      .name('Glowing fuzz (additive)')
      .onChange(() => on.live()),
    'Off: the fuzz strands blend normally over what is behind them. On: they add light, so overlaps glow brighter.',
  );

  // Lighting: for a lit look (Solid mesh) only. The variant sets it; these change it.
  const lighting = gui.addFolder('Lighting');
  tip(lighting, 'The lamps and shadows of the Solid mesh look, and the background behind it. Each variant brings its own.');
  const l = state.light;
  tip(rebuilds(lighting.add(l, 'sun', ...LIGHT_RANGES.sun).name('Sun')), 'The warm direct light from the upper left, in front. It casts the soft shadows.');
  tip(rebuilds(lighting.add(l, 'sky', ...LIGHT_RANGES.sky).name('Sky light')), 'Soft light from all around: bluish from above, greyish from below. Lifts the shadows.');
  tip(rebuilds(lighting.add(l, 'behind', ...LIGHT_RANGES.behind).name('Back light')), 'Light from behind and above, which glows through the thin petals.');
  tip(rebuilds(lighting.add(l, 'contrast', ...LIGHT_RANGES.contrast).name('Crevice contrast')), 'How quickly the gaps between petals darken: about 2 in hard sun, about 1 in soft light, 0 for none.');
  tip(rebuilds(lighting.add(l, 'floor', ...LIGHT_RANGES.floor).name('Darkest shadow')), 'How bright the most buried spot stays: 0 is black, 1 means no darkening at all.');
  tip(rebuilds(lighting.add(l, 'bounce', ...LIGHT_RANGES.bounce).name('Coloured shadows')), 'How much the shadows take on the flower\'s own colour (light bouncing between petals). 0 is grey.');
  tip(lighting.addColor(state.bg, 'top').name('Background top').onChange(() => on.background()), 'The background colour at the top of the picture.');
  tip(lighting.addColor(state.bg, 'bottom').name('Background bottom').onChange(() => on.background()), 'The background colour at the bottom of the picture.');

  // Density: how many marks.
  const density = gui.addFolder('Density');
  tip(density, 'How many marks make up the flower. More is richer and slower.');
  tip(
    rebuilds(density.add(state, 'n', ...RANGES.n).name('Marks per bloom')),
    'Dots on each bloom, shared out by lit area. Stitches use a quarter as many, since each is about four dots long. The Original has about 124,000 per bloom; a carnation hides most of its petals under others, so the default is five times that.',
  );
  tip(
    rebuilds(density.add(state, 'm', ...RANGES.m).name('Density ×')),
    'Multiplies everything at once: dots, fuzz strands and the faint background lines.',
  );

  // Motion.
  const motion = gui.addFolder('Motion');
  tip(
    motion
      .add(state, 'sway')
      .name('Sway')
      .onChange(() => on.live()),
    'The slow wobble of the whole bloom and the fuzz. Switch it off for steady screenshots.',
  );

  // Camera.
  const camera = gui.addFolder('Camera');
  tip(camera, 'Dragging on the picture moves the camera too, and these follow it.');
  tip(
    camera.add(state, 'zoom', ...RANGES.zoom).name('Zoom ×').onChange(() => on.camera()),
    '1 shows the whole flower; higher moves in. The scroll wheel and a two-finger pinch zoom too.',
  );
  tip(
    camera.add(state, 'turn', ...RANGES.turn).name('Turn (°)').onChange(() => on.camera()),
    'Degrees around the flower. 0 is straight in front; positive moves round to its right side, 180 is behind.',
  );
  tip(
    camera.add(state, 'tilt', ...RANGES.tilt).name('Tilt (°)').onChange(() => on.camera()),
    'Degrees above the flower. 0 is level with it; positive looks down from above, up to 89 (straight down).',
  );
  tip(
    camera.add(state, 'atX', ...RANGES.at).name('Look at x').onChange(() => on.camera()),
    'The point the camera looks at and turns around: left (−) or right (+). The bloom is about 2 wide.',
  );
  tip(
    camera.add(state, 'atY', ...RANGES.at).name('Look at y').onChange(() => on.camera()),
    'The point the camera looks at: down (−) or up (+). The bloom\'s centre is at about 0.8.',
  );
  tip(
    camera.add(state, 'atZ', ...RANGES.at).name('Look at z').onChange(() => on.camera()),
    'The point the camera looks at: back (−) or toward the front (+).',
  );

  tip(gui.add({ reset: () => on.reset() }, 'reset').name('Reset'), 'Back to the defaults: the Red variant, the Solid mesh look, one bloom.');

  /** Refreshes the controls from the state, and shows only the active look's section (none if it has no controls). */
  const sync = (): void => {
    for (const c of gui.controllersRecursive()) c.updateDisplay();
    for (const [key, folder] of sections) folder.show(key === state.look && folder.controllers.length > 0);
    lighting.show(looks.find((look) => look.key === state.look)?.lit === true);
  };
  sync();
  return { sync };
}

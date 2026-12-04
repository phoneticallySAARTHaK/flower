/**
 * The control panel: one folder per module of the future app (Carnation, Look, Density, Bouquet, Motion, Camera).
 * The Look folder holds a section per look, supplied by the look itself; only the active one shows.
 */
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import { type Look, tip } from './look';
import type { State } from './state';
import { FORMS, PATTERNS } from './carnation/settings';

/** What the panel asks the page to do. */
export interface PanelActions {
  /** Something changed that needs no rebuild (size, width, blending, sway). */
  live(): void;
  /** Something changed that needs a rebuild. The page debounces it. */
  rebuildSoon(): void;
  /** Apply a pending rebuild right now (a drag ended, or a discrete choice was made). */
  rebuildNow(): void;
  camera(): void;
  /** The Look dropdown changed. */
  look(key: string): void;
  reset(): void;
}

export function controlPanel(state: State, looks: Look[], on: PanelActions): { sync(): void } {
  const gui = new GUI({ title: 'Thread look' });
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
  tip(rebuilds(flower.add(f, 'petals', 5, 100, 1).name('Petals')), 'Real carnations: 5 in a single bloom, 26–33 in a spray, 40 or more in a standard.');
  tip(rebuilds(flower.add(f, 'opening', 0, 1, 0.01).name('Opening')), '0 is a closed bud; 1 is fully open, the outer petals bent back past flat.');
  tip(rebuilds(flower.add(f, 'frill', 0, 2, 0.05).name('Frills')), 'How much the petals ruffle. 1 is the ratio measured on real ruffled edges.');
  tip(rebuilds(flower.add(f, 'teeth', 3, 40, 1).name('Teeth')), 'Teeth across the edge of the biggest petals; smaller petals get fewer.');
  tip(rebuilds(flower.add(f, 'cut', 0, 0.2, 0.005).name('Tooth depth')), 'How deep the notches between the teeth go, as a share of the petal length.');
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
  tip(rebuilds(flower.add(f, 'calyx', 1.5, 4, 0.05).name('Calyx length')), 'The green tube under the petals: its length over its width.');
  tip(rebuilds(flower.add(f, 'seed', 1, 50, 1).name('Seed')), 'A different seed gives the same kind of flower with different small irregularities.');

  // Look: how the flower is drawn. A dropdown, then the active look's own section.
  const lookFolder = gui.addFolder('Look');
  tip(lookFolder, 'How the petals are drawn. The bar at the bottom and the left and right arrow keys change the Look too.');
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

  // Density: how many marks.
  const density = gui.addFolder('Density');
  tip(density, 'How many marks make up the flower. More is richer and slower.');
  tip(
    rebuilds(density.add(state, 'n', 10_000, 2_000_000, 1_000).name('Marks per bloom')),
    'Dots on each bloom, shared out by lit area. Stitches use a quarter as many, since each is about four dots long. The Original has about 124,000 per bloom; a carnation hides most of its petals under others, so the default is five times that.',
  );
  tip(
    rebuilds(density.add(state, 'm', 0.1, 4, 0.1).name('Density ×')),
    'Multiplies everything at once: dots, fuzz strands and the faint background lines.',
  );

  // Bouquet: how many flowers.
  const bouquet = gui.addFolder('Bouquet');
  tip(
    rebuilds(bouquet.add(state, 'blooms', { '1 bloom': 1, '3 blooms (like the Original)': 3 }).name('Blooms')),
    'One bloom in the middle, or three laid out like the Original frame.',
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
  tip(
    camera.add(state, 'zoom', 0.5, 12, 0.1).name('Zoom ×').onChange(() => on.camera()),
    'Move in on one spot. Dragging on the picture orbits, and the scroll wheel zooms too.',
  );
  tip(
    camera.add(state, 'atX', -3, 3, 0.05).name('Look at x').onChange(() => on.camera()),
    'Where the camera looks, left or right. A bloom is about 2.4 wide.',
  );
  tip(
    camera.add(state, 'atY', -3, 3, 0.05).name('Look at y').onChange(() => on.camera()),
    'Where the camera looks, up or down.',
  );

  tip(gui.add({ reset: () => on.reset() }, 'reset').name('Reset'), 'Back to the defaults: a standard red carnation, the Stitches look, one bloom, the Original-sized counts.');

  /** Refreshes the controls from the state, and shows only the active look's section (none if it has no controls). */
  const sync = (): void => {
    for (const c of gui.controllersRecursive()) c.updateDisplay();
    for (const [key, folder] of sections) folder.show(key === state.look && folder.controllers.length > 0);
  };
  sync();
  return { sync };
}

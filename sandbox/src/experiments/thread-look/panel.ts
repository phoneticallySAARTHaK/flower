/**
 * The control panel: one folder per module of the future app (Look, Density, Bouquet, Motion, Camera).
 * The Look folder holds a section per look, supplied by the look itself; only the active one shows.
 */
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import { type Look, tip } from './look';
import type { State } from './state';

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
    rebuilds(density.add(state, 'n', 500, 100_000, 100).name('Marks per petal')),
    'Dots on each petal. Stitches use a quarter as many, since each is about four dots long. The Original has about 20,700.',
  );
  tip(
    rebuilds(density.add(state, 'm', 0.1, 4, 0.1).name('Density ×')),
    'Multiplies everything at once: dots, fuzz strands and the faint background lines. 1 is about the Original.',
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

  tip(gui.add({ reset: () => on.reset() }, 'reset').name('Reset'), 'Back to the defaults: the first Look, one bloom, the Original-sized counts.');

  /** Refreshes the controls from the state, and shows only the active look's section (none if it has no controls). */
  const sync = (): void => {
    for (const c of gui.controllersRecursive()) c.updateDisplay();
    for (const [key, folder] of sections) folder.show(key === state.look && folder.controllers.length > 0);
  };
  sync();
  return { sync };
}

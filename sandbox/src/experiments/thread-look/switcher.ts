/** The floating prototype bar: ← item →, plus the arrow keys. It steps through the items in order. */
export interface BarItem {
  key: string;
  name: string;
  description: string;
}

export interface Switcher {
  set(key: string): void;
  hide(): void;
}

export function switcherBar(looks: BarItem[], onChange: (key: string) => void): Switcher {
  const style = document.createElement('style');
  style.textContent = `
    .look-bar { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); z-index: 10;
      display: flex; align-items: center; gap: 10px; padding: 6px 10px; border-radius: 999px;
      background: #fff; color: #111; font: 13px/1.2 system-ui, sans-serif; box-shadow: 0 2px 10px #0008; }
    .look-bar button { border: 0; background: #111; color: #fff; border-radius: 999px; width: 28px; height: 28px; cursor: pointer; }
    .look-bar span { min-width: 190px; text-align: center; }
    .bench-out { position: fixed; top: 12px; left: 50%; transform: translateX(-50%); z-index: 10; margin: 0;
      max-width: 95vw; max-height: 90vh; overflow: auto; padding: 10px 12px; background: #fff; color: #111;
      font: 12px/1.35 ui-monospace, monospace; border-radius: 6px; user-select: text; white-space: pre; }
  `;
  document.head.append(style);
  const bar = document.createElement('div');
  bar.className = 'look-bar';
  const prev = document.createElement('button');
  prev.textContent = '←';
  const label = document.createElement('span');
  const next = document.createElement('button');
  next.textContent = '→';
  bar.append(prev, label, next);
  document.body.append(bar);

  let current = looks[0].key;
  const go = (step: number): void => {
    const i = (looks.findIndex((l) => l.key === current) + step + looks.length) % looks.length;
    onChange(looks[i].key);
  };
  prev.onclick = () => go(-1);
  next.onclick = () => go(1);
  window.addEventListener('keydown', (e) => {
    if (bar.hidden) return;
    const el = document.activeElement;
    if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) return;
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  });
  return {
    set(key) {
      current = key;
      const look = looks.find((l) => l.key === key)!;
      label.textContent = look.name;
      bar.title = look.description;
    },
    hide() {
      bar.hidden = true;
    },
  };
}

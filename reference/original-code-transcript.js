// Transcribed from the screencast at ~0:08 (frames_code/c_05.png).
// Lines are cut off at the right edge of the video; "…" marks text I couldn't see.
// "?" marks digits I couldn't read with confidence.
// Confirmed against a cleaner screenshot of the same frame
// (~/Pictures/Screenshots/Screenshot_20261204_142653.png); nothing extra is legible.
//
// Only the scene-building function is visible. The helpers (addLily, addStem, addLeaf,
// addBud, put, norm, rand, rnd), the buffers (CONN and whatever else), the renderer,
// and the animation loop are NOT in the video.
//
// File context: the editor is VS Code. The <html>/<body>/<script>/function lines at the
// top are its "sticky scroll" headers, not the start of the file. The left edge of the
// line-number gutter is cropped (it reads "…51 … 56"), so this is the END of a long single
// HTML file, and every helper above lives earlier in the same <script>. The status bar
// shows 127.0.0.1, so it was served by a local dev server (e.g. Live Server).

// <html lang="en">
// <body>
// <script>
function buildScene() {
  const F = [
    { c: [-0.52, 0.80, 0.00], a: [-0.72, 0.28, 0.63], L: 1.15 /* … */ },
    { c: [0.52, 0.18, 0.28], a: [0.30, 0.02, 0.95], L: 1.2 },
    { c: [-0.60, -0.85, 0.12], a: [-0.42, -0.5, 0.75], L: 1.1? /* … */ },
  ];
  const wilt = { c: [0.78, -0.8, -0.1], a: [0.22, -0.95, 0.2? /* … */] /* … */ };
  const bud = { c: [0.34, 1.2, -0.3], a: [0.25, 0.95, 0.15] /* , L: … */ };
  for (const f of [...F, wilt, bud]) {
    const ax = norm(f.a), back = [f.c[0] - ax[0] * 0.7, f.c[1] /* … */];
    addStem(f.c, back, root, 0.032);
  }
  addLeaf([0.05, 0.75, -0.3], [0.2, 0.9, 0.3], 0.3, 0.9);
  addLeaf([0.1, -0.2, -0.3], [-0.1, 0.9, 0.3], 2.6, 0.85);
  addLeaf([0.2, -0.5, -0.35], [0.5, 0.7, 0.3], 0.0, 0.95);
  addLeaf([0.1, -1.? /* … */], [/* … */ 0.4], 3.3, 0.8);
  addLeaf([0.55, -0.9, -0.4], [0.6, 0.6, 0.2], 0.4, 0.7);
  addBud(bud.c /* , … */);
  addLily(wilt.c, wilt.a, wilt.L, { wilt: true, n: 9000 });
  for (const f of F) addLily(f.c, f.a, f.L);

  // Background "threads": pair up surface samples at roughly the same height
  // and draw a grey line between them, pushed back behind the flowers.
  const bins = new Map(), bh = 0.022;
  surfSamples.forEach((p, i) => { const k = Math.floor(p[1] /* / bh … */); /* … */ });
  let made = 0, guard = 0;
  while (made < 6000 && guard++ < 200000) {
    const a = surfSamples[rand() * surfSamples.length | 0];
    const row = bins.get(Math.floor(a[1] / bh) + (rand() * 3 | 0) /* - 1? … */);
    const b = surfSamples[row[rand() * row.length | 0]], dx = Math/* .abs(a[0] - b[0])? … */;
    if (dx < 0.25 || dx > 1.3) continue;
    const z = Math.min(a[2], b[2]) - rnd(0.2, 0.5), g = rnd(0.?, 0.? /* … */);
    const col = [g, g * 0.95, g * 0.93];
    put(CONN, [a[0], a[1], z], col, [0, 0, 0], rand(), 0);
    put(CONN, [b[0], b[1], z], col, [0, 0, 0], rand(), 0);
    made++;
  }
}
buildScene();

/**
 * How much open sky each face of a mesh sees at each vertex ("ambient occlusion"), baked once on the CPU.
 * It is what darkens the gaps between a carnation's ruffles and the inside of the bloom, the way the
 * photos look: light reaches the outer edges and dies away into the crevices.
 *
 * The mesh is first stamped into a grid of little cubes (filled or empty). Then from just above each
 * vertex, on each face, a fan of rays goes out over that face's half of the sky in growing steps; a ray
 * that meets a filled cube is blocked. A vertex's value is the share of its rays that got out, with
 * partial credit for rays that went far before being blocked. 1 = open sky, 0 = buried. Only every other
 * vertex is worked out; the rest take the average of their neighbours.
 */

/** Cubes along the mesh's longest side. */
const CELLS = 112;
/** Ray directions over a half sky around +Z: three rings plus straight up, spaced so each covers a similar share. */
const DIRS: [number, number, number][] = (() => {
  const dirs: [number, number, number][] = [[0, 0, 1]];
  const rings: [number, number, number][] = [
    [0.55, 5, 0], // [sin of the angle from the normal, rays in the ring, twist]
    [0.82, 7, 0.3],
    [0.96, 9, 0.1],
  ];
  for (const [r, count, twist] of rings) {
    for (let i = 0; i < count; i++) {
      const a = ((i + twist) / count) * Math.PI * 2;
      dirs.push([r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]);
    }
  }
  return dirs;
})();
/** Steps along a ray, in cubes from its start: growing, so near crevices and the deep inside both count. */
const STEPS = Array.from({ length: 11 }, (_, k) => 1.2 * 1.33 ** k);

export function occlusion(
  position: Float32Array,
  normal: Float32Array,
  index: Uint32Array,
): { front: Float32Array; back: Float32Array } {
  const count = position.length / 3;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count; i++) {
    for (let a = 0; a < 3; a++) {
      const x = position[i * 3 + a];
      if (x < lo[a]) lo[a] = x;
      if (x > hi[a]) hi[a] = x;
    }
  }
  const cell = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / CELLS;
  const pad = 2;
  const [nx, ny, nz] = [0, 1, 2].map((a) => Math.ceil((hi[a] - lo[a]) / cell) + 2 * pad);
  const grid = new Uint8Array(nx * ny * nz);
  const stamp = (x: number, y: number, z: number): void => {
    const i = Math.floor((x - lo[0]) / cell) + pad;
    const j = Math.floor((y - lo[1]) / cell) + pad;
    const k = Math.floor((z - lo[2]) / cell) + pad;
    grid[(k * ny + j) * nx + i] = 1;
  };
  // Stamp each triangle at its corners, edge midpoints and centre, so long thin triangles leave no holes.
  const P = position;
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] * 3;
    const b = index[t + 1] * 3;
    const c = index[t + 2] * 3;
    stamp(P[a], P[a + 1], P[a + 2]);
    stamp((P[a] + P[b]) / 2, (P[a + 1] + P[b + 1]) / 2, (P[a + 2] + P[b + 2]) / 2);
    stamp((P[a] + P[c]) / 2, (P[a + 1] + P[c + 1]) / 2, (P[a + 2] + P[c + 2]) / 2);
    stamp((P[b] + P[c]) / 2, (P[b + 1] + P[c + 1]) / 2, (P[b + 2] + P[c + 2]) / 2);
    stamp((P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3);
  }

  const front = new Float32Array(count);
  const back = new Float32Array(count);
  const last = STEPS.length;
  /** Open share for the face whose outward normal is (zx, zy, zz), seen from the vertex at (px, py, pz), in cube units. */
  const open = (px: number, py: number, pz: number, zx: number, zy: number, zz: number): number => {
    // A frame around the normal.
    const ux0 = Math.abs(zx) < 0.9 ? 1 : 0;
    const uy0 = ux0 ? 0 : 1;
    // x = normalize(u0 × z), y = z × x
    let xx = uy0 * zz;
    let xy = -ux0 * zz;
    let xz = ux0 * zy - uy0 * zx;
    const xl = Math.hypot(xx, xy, xz);
    xx /= xl;
    xy /= xl;
    xz /= xl;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    // Start a little off the surface, clear of the petal's own cubes.
    const sx = px + 1.8 * zx;
    const sy = py + 1.8 * zy;
    const sz = pz + 1.8 * zz;
    let sum = 0;
    for (const [a, b, c] of DIRS) {
      const dx = a * xx + b * yx + c * zx;
      const dy = a * xy + b * yy + c * zy;
      const dz = a * xz + b * yz + c * zz;
      let got = 1;
      for (let k = 0; k < last; k++) {
        const d = STEPS[k];
        const i = Math.floor(sx + dx * d);
        const j = Math.floor(sy + dy * d);
        const l = Math.floor(sz + dz * d);
        if (i < 0 || j < 0 || l < 0 || i >= nx || j >= ny || l >= nz) break;
        if (grid[(l * ny + j) * nx + i]) {
          got = k / last;
          break;
        }
      }
      sum += got;
    }
    return sum / DIRS.length;
  };
  // Every other vertex: along a petal's row neighbours are a few hundredths of a cube apart, so the ones between
  // take their neighbours' average (below) at half the cost.
  for (let v = 0; v < count; v += 2) {
    const px = (P[v * 3] - lo[0]) / cell + pad;
    const py = (P[v * 3 + 1] - lo[1]) / cell + pad;
    const pz = (P[v * 3 + 2] - lo[2]) / cell + pad;
    const zx = normal[v * 3];
    const zy = normal[v * 3 + 1];
    const zz = normal[v * 3 + 2];
    front[v] = open(px, py, pz, zx, zy, zz);
    back[v] = open(px, py, pz, -zx, -zy, -zz);
  }
  for (let v = 1; v < count; v += 2) {
    const w = v + 1 < count ? v + 1 : v - 1;
    front[v] = (front[v - 1] + front[w]) / 2;
    back[v] = (back[v - 1] + back[w]) / 2;
  }
  return { front, back };
}

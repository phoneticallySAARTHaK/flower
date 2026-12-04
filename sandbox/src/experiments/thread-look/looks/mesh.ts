/**
 * Solid mesh: each petal as a triangle mesh. The colour comes from a texture of the printed pattern; the
 * dots come from cutting (u, v) into cells about one dot across and giving each cell its own grain and
 * sparkle in the fragment shader.
 */
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  LinearFilter,
  Mesh,
  MeshBasicNodeMaterial,
  RGBAFormat,
  SRGBColorSpace,
} from 'three/webgpu';
import { attribute, floor, step, texture, varying, vec2 } from 'three/tsl';
import { hash, unculled } from '../gpu';
import { type V3, cross, fmt, normalize, scale, sub } from '../math';
import { PETALS_PER_BLOOM, type Petal, petalPoint, sampleSurface } from '../petals';
import { baseColor, lightAt } from '../color';
import { defineLook } from '../look';

/** The petals as one triangle mesh, with the dots and grain cut into cells in the fragment shader. */
function petalMesh(petals: Petal[], dotsPerPetal: number): { mesh: Mesh; dispose(): void } {
  const atlas = colorAtlas(petals);
  const U = 120;
  const V = 40;
  const vertsPerPetal = (U + 1) * (V + 1);
  const position = new Float32Array(petals.length * vertsPerPetal * 3);
  const puv = new Float32Array(petals.length * vertsPerPetal * 2);
  const auv = new Float32Array(petals.length * vertsPerPetal * 2);
  const shade = new Float32Array(petals.length * vertsPerPetal);
  const index: number[] = [];
  const pos: V3 = [0, 0, 0];
  const pu: V3 = [0, 0, 0];
  const pv: V3 = [0, 0, 0];
  let n = 0;
  petals.forEach((p, pi) => {
    const first = pi * vertsPerPetal;
    for (let i = 0; i <= U; i++) {
      for (let j = 0; j <= V; j++, n++) {
        const u = Math.min(i / U, 0.999);
        const v = (j / V) * 2 - 1;
        petalPoint(p, u, v, pos);
        petalPoint(p, u + 1e-3, v, pu);
        petalPoint(p, u, v + (v > 0.99 ? -1e-3 : 1e-3), pv);
        const normal = normalize(cross(sub(pu, pos), scale(sub(pv, pos), v > 0.99 ? -1 : 1)));
        position.set(pos, n * 3);
        puv.set([u, v], n * 2);
        auv.set([u, (p.k + (v + 1) / 2) / PETALS_PER_BLOOM], n * 2);
        shade[n] = lightAt(normal, u);
        if (i < U && j < V) {
          const a = first + i * (V + 1) + j;
          const b = a + V + 1;
          index.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('puv', new BufferAttribute(puv, 2));
  geometry.setAttribute('auv', new BufferAttribute(auv, 2));
  geometry.setAttribute('shade', new BufferAttribute(shade, 1));
  geometry.setIndex(index);

  // About as many cells per petal as the Dots look has dots, three times longer than wide.
  const cellsAlong = Math.sqrt(dotsPerPetal * 3.3);
  const cellsAcross = dotsPerPetal / cellsAlong;
  const material = new MeshBasicNodeMaterial({ side: DoubleSide });
  const uvp = varying(attribute('puv', 'vec2'));
  const cell = floor(vec2(uvp.x.mul(cellsAlong), uvp.y.add(1).mul(0.5).mul(cellsAcross)));
  const grain = hash(cell).mul(0.3).add(0.85);
  const sparkle = step(hash(cell.add(vec2(17.3, 5.1))), 0.04).mul(0.5).add(1);
  material.colorNode = texture(atlas, varying(attribute('auv', 'vec2')))
    .rgb.mul(varying(attribute('shade', 'float')))
    .mul(grain)
    .mul(sparkle);
  return { mesh: unculled(new Mesh(geometry, material)), dispose: () => atlas.dispose() };
}

/** The printed pattern of the six petal positions, stacked: x is u, each band of rows is v for one k. */
function colorAtlas(petals: Petal[]): DataTexture {
  const W = 512;
  const H = 128;
  const data = new Uint8Array(W * H * PETALS_PER_BLOOM * 4);
  const c: V3 = [0, 0, 0];
  for (let k = 0; k < PETALS_PER_BLOOM; k++) {
    const p = petals.find((q) => q.k === k)!;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        baseColor(p, (x + 0.5) / W, ((y + 0.5) / H) * 2 - 1, c);
        data.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], ((k * H + y) * W + x) * 4);
      }
    }
  }
  const tex = new DataTexture(data, W, H * PETALS_PER_BLOOM, RGBAFormat);
  tex.colorSpace = SRGBColorSpace;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export default defineLook({
  key: 'mesh',
  name: 'Solid mesh',
  description: 'Each petal as one solid surface, with the dots and grain faked on it.',
  defaults: {},
  params: {},
  strands: 'lines',
  primitives: () => 0, // a fixed mesh; its size doesn't grow with the counts
  build({ petals, dotsPerPetal, random, samples }) {
    const { mesh, dispose } = petalMesh(petals, dotsPerPetal);
    sampleSurface(petals, Math.round(dotsPerPetal / 14), random, (_p, _u, _v, pos) => {
      samples.push([pos[0], pos[1], pos[2]]);
    });
    const tris = (mesh.geometry.getIndex()?.count ?? 0) / 3;
    return { object: mesh, info: () => `${fmt(tris)} triangles, dots faked per pixel`, dispose };
  },
  panel() {
    // Nothing to set: the mesh has no marks to size.
  },
});

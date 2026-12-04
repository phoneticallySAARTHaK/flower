/**
 * Solid mesh: each surface as a triangle mesh with its printed colour baked into the corners (both
 * faces). The dots come from cutting (s, v) into cells about one dot across and giving each cell its own
 * grain and sparkle in the fragment shader.
 */
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicNodeMaterial } from 'three/webgpu';
import { attribute, floor, positionGeometry, step, varying, vec2 } from 'three/tsl';
import { facingColor, hash, unculled } from '../gpu';
import { type V3, fmt, toLinear } from '../math';
import { frame, type Measured, sampleSurfaces } from '../surface';
import { lightAt } from '../color';
import { defineLook } from '../look';

/** One mesh for every surface: a grid per surface (finer toward the outer edge, where rims and teeth are), colours baked per vertex. */
function surfaceMesh(surfaces: Measured[], marks: number): Mesh {
  let verts = 0;
  for (const m of surfaces) verts += (m.surface.grid[0] + 1) * (m.surface.grid[1] + 1);
  const position = new Float32Array(verts * 3);
  const normals = new Float32Array(verts * 3);
  const fronts = new Float32Array(verts * 3);
  const backs = new Float32Array(verts * 3);
  const cells = new Float32Array(verts * 2);
  const index: number[] = [];
  // Grain cells about the size of the Dots look's spacing, so the two read alike.
  const area = surfaces.reduce((sum, m) => sum + m.area, 0);
  const cell = Math.sqrt(area / Math.max(marks, 1));
  const pos: V3 = [0, 0, 0];
  const normal: V3 = [0, 0, 0];
  const ts: V3 = [0, 0, 0];
  const tv: V3 = [0, 0, 0];
  const c: V3 = [0, 0, 0];
  let n = 0;
  for (const m of surfaces) {
    const [ns, nv] = m.surface.grid;
    const first = n;
    for (let i = 0; i <= ns; i++) {
      const s = 1 - (1 - i / ns) ** 1.5;
      for (let j = 0; j <= nv; j++, n++) {
        const v = (j / nv) * 2 - 1;
        frame(m.surface, s, v, pos, normal, ts, tv);
        const light = lightAt(normal) * m.surface.light(s, v);
        position.set(pos, n * 3);
        normals.set(normal, n * 3);
        m.surface.color(s, v, false, c);
        fronts.set([toLinear(c[0]) * light, toLinear(c[1]) * light, toLinear(c[2]) * light], n * 3);
        m.surface.color(s, v, true, c);
        backs.set([toLinear(c[0]) * light, toLinear(c[1]) * light, toLinear(c[2]) * light], n * 3);
        cells.set([(s * m.lengthS) / cell, (((v + 1) / 2) * m.lengthV) / cell], n * 2);
        if (i < ns && j < nv) {
          const a = first + i * (nv + 1) + j;
          const b = a + nv + 1;
          index.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('nrm', new BufferAttribute(normals, 3));
  geometry.setAttribute('col', new BufferAttribute(fronts, 3));
  geometry.setAttribute('colb', new BufferAttribute(backs, 3));
  geometry.setAttribute('cell', new BufferAttribute(cells, 2));
  geometry.setIndex(new BufferAttribute(new Uint32Array(index), 1));

  const material = new MeshBasicNodeMaterial({ side: DoubleSide });
  const color = facingColor(positionGeometry, attribute('nrm', 'vec3'), attribute('col', 'vec3'), attribute('colb', 'vec3'));
  const at = floor(varying(attribute('cell', 'vec2')));
  const grain = hash(at).mul(0.3).add(0.85);
  const sparkle = step(hash(at.add(vec2(17.3, 5.1))), 0.04).mul(0.5).add(1);
  material.colorNode = color.mul(grain).mul(sparkle);
  return unculled(new Mesh(geometry, material));
}

export default defineLook({
  key: 'mesh',
  name: 'Solid mesh',
  description: 'Each petal as one solid surface, with the dots and grain faked on it.',
  defaults: {},
  params: {},
  strands: 'lines',
  primitives: () => 0, // a fixed mesh; its size doesn't grow with the counts
  build({ surfaces, marks, random, samples }) {
    const mesh = surfaceMesh(surfaces, marks);
    sampleSurfaces(surfaces, Math.round(marks / 14), random, (_surface, _s, _v, pos) => {
      samples.push([pos[0], pos[1], pos[2]]);
    });
    const tris = (mesh.geometry.getIndex()?.count ?? 0) / 3;
    return { object: mesh, info: () => `${fmt(tris)} triangles, dots faked per pixel` };
  },
  panel() {
    // Nothing to set: the mesh has no marks to size.
  },
});

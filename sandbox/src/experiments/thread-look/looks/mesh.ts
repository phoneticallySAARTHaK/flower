/**
 * Solid mesh: each surface as a smooth triangle mesh with its printed colour baked into the corners
 * (both faces), lit like a real flower: a warm key light whose soft shadows let petals shade the ones
 * beneath them, a sky fill, a rim light from behind, a velvet sheen, and light glowing through petals
 * that face away from the key light.
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshPhysicalNodeMaterial,
  Vector3,
} from 'three/webgpu';
import { attribute, dot, floor, normalWorld, positionGeometry, smoothstep, uniform, varying } from 'three/tsl';
import { facingColor, hash, unculled } from '../gpu';
import { type V3, fmt, toLinear } from '../math';
import { frame, type Measured, sampleSurfaces } from '../surface';
import { defineLook } from '../look';

/** Where the key light comes from: upper left, in front. */
const KEY = new Vector3(-0.35, 0.55, 0.75).normalize();

/** One mesh for every surface: a grid per surface (finer toward the outer edge, where rims and teeth are), colours baked per vertex. */
function surfaceMesh(surfaces: Measured[], marks: number): Mesh {
  let verts = 0;
  for (const m of surfaces) verts += (m.surface.grid[0] + 1) * (m.surface.grid[1] + 1);
  const position = new Float32Array(verts * 3);
  const normals = new Float32Array(verts * 3);
  const fronts = new Float32Array(verts * 3);
  const backs = new Float32Array(verts * 3);
  const cells = new Float32Array(verts * 2);
  const index = new Uint32Array(surfaces.reduce((sum, m) => sum + 6 * m.surface.grid[0] * m.surface.grid[1], 0));
  // Grain cells about the size of the Dots look's spacing.
  const area = surfaces.reduce((sum, m) => sum + m.area, 0);
  const cell = Math.sqrt(area / Math.max(marks, 1));
  const pos: V3 = [0, 0, 0];
  const normal: V3 = [0, 0, 0];
  const ts: V3 = [0, 0, 0];
  const tv: V3 = [0, 0, 0];
  const c: V3 = [0, 0, 0];
  let n = 0;
  let k = 0;
  for (const m of surfaces) {
    const [ns, nv] = m.surface.grid;
    const first = n;
    for (let i = 0; i <= ns; i++) {
      const s = 1 - (1 - i / ns) ** 1.5;
      for (let j = 0; j <= nv; j++, n++) {
        const v = (j / nv) * 2 - 1;
        frame(m.surface, s, v, pos, normal, ts, tv);
        // The surface's own shade stands in for the light the lamps can't see being blocked: deep in the bloom it's dim.
        const shade = 0.2 + 0.8 * m.surface.light(s, v);
        position.set(pos, n * 3);
        normals.set(normal, n * 3);
        m.surface.color(s, v, false, c);
        fronts.set([toLinear(c[0]) * shade, toLinear(c[1]) * shade, toLinear(c[2]) * shade], n * 3);
        m.surface.color(s, v, true, c);
        backs.set([toLinear(c[0]) * shade, toLinear(c[1]) * shade, toLinear(c[2]) * shade], n * 3);
        cells.set([(s * m.lengthS) / cell, (((v + 1) / 2) * m.lengthV) / cell], n * 2);
        if (i < ns && j < nv) {
          const a = first + i * (nv + 1) + j;
          const b = a + nv + 1;
          index.set([a, b, a + 1, b, b + 1, a + 1], k);
          k += 6;
        }
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('col', new BufferAttribute(fronts, 3));
  geometry.setAttribute('colb', new BufferAttribute(backs, 3));
  geometry.setAttribute('cell', new BufferAttribute(cells, 2));
  geometry.setIndex(new BufferAttribute(index, 1));

  const material = new MeshPhysicalNodeMaterial({
    side: DoubleSide,
    roughness: 0.62,
    metalness: 0,
    sheen: 1,
    sheenRoughness: 0.45,
    specularIntensity: 0.25,
  });
  const color = facingColor(positionGeometry, attribute('normal', 'vec3'), attribute('col', 'vec3'), attribute('colb', 'vec3'));
  // A faint fabric grain, one value per cell.
  const grain = hash(floor(varying(attribute('cell', 'vec2')))).mul(0.12).add(0.94);
  const base = color.mul(grain);
  material.colorNode = base;
  material.sheenNode = base.mul(2.5).add(0.02);
  // Petals are thin: where a face looks away from the key light, the light coming through it shows as a glow of its colour.
  const through = smoothstep(-0.1, 0.8, dot(normalWorld, uniform(KEY)).negate());
  material.emissiveNode = base.mul(through).mul(0.45);
  const mesh = unculled(new Mesh(geometry, material));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** The lamps, aimed at the bouquet: their shadow box is fitted to it. */
function lamps(mesh: Mesh): Group {
  mesh.geometry.computeBoundingSphere();
  const { center, radius } = mesh.geometry.boundingSphere!;
  const group = new Group();
  const key = new DirectionalLight(new Color(1, 0.95, 0.88), 2.8);
  key.position.copy(KEY).multiplyScalar(radius + 5).add(center);
  key.target.position.copy(center);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: 0.1, far: 2 * radius + 10 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 3;
  const rim = new DirectionalLight(new Color(1, 0.92, 0.9), 1.1);
  rim.position.set(0.6, 0.7, -0.7).add(center);
  rim.target.position.copy(center);
  group.add(key, key.target, rim, rim.target, new HemisphereLight(new Color(0.78, 0.82, 0.92), new Color(0.22, 0.16, 0.13), 0.55));
  return group;
}

export default defineLook({
  key: 'mesh',
  name: 'Solid mesh',
  description: 'Each petal as one smooth, lit surface, with soft shadows and a velvet sheen.',
  defaults: {},
  params: {},
  strands: 'none',
  backdrop: false,
  primitives: () => 0, // a fixed mesh; its size doesn't grow with the counts
  build({ surfaces, marks, random, samples }) {
    const mesh = surfaceMesh(surfaces, marks);
    const object = new Group().add(mesh, lamps(mesh));
    sampleSurfaces(surfaces, Math.round(marks / 14), random, (_surface, _s, _v, pos) => {
      samples.push([pos[0], pos[1], pos[2]]);
    });
    const tris = (mesh.geometry.getIndex()?.count ?? 0) / 3;
    return { object, info: () => `${fmt(tris)} triangles, lit, soft shadows` };
  },
  panel() {
    // Nothing to set: the mesh has no marks to size.
  },
});

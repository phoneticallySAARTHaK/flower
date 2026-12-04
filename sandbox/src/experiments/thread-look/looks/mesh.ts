/**
 * Solid mesh: each surface as a smooth triangle mesh, shaded to look like the photos:
 *  - occlusion baked per vertex (occlusion.ts): the gaps between ruffles and the inside of the bloom go
 *    dark, and darker colours get deeper rather than greyer (a red petal's shadow is a deep red);
 *  - thin petals let light through: a petal lit from behind glows in its own colour;
 *  - a soft velvet sheen and a faint, broad highlight, no plastic shine;
 *  - the variant's photo lighting: a warm sun with soft shadows, a sky fill and a light from behind.
 * The page tone-maps it and puts the variant's background behind it (see `lit`).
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
  MeshSSSNodeMaterial,
  Vector3,
} from 'three/webgpu';
import { attribute, dot, float, normalWorld, positionGeometry, smoothstep, uniform } from 'three/tsl';
import { facingColor, unculled } from '../gpu';
import { type V3, fmt, toLinear } from '../math';
import { occlusion } from '../occlusion';
import { frame, type Measured, sampleSurfaces } from '../surface';
import { defineLook } from '../look';
import type { Light } from '../carnation/variants';

/** Where the sun comes from: upper left, in front. */
const SUN = new Vector3(-0.45, 0.6, 0.65).normalize();

/**
 * A colour darkened by occlusion: `open` 1 leaves it as is; toward 0 it gets darker and takes on `tint`, the
 * colour of the light that bounces around inside the bloom off its petals (linear, brightest channel 1).
 * So a red bloom's crevices go a deep red, and a white bloom with red hearts gets pinkish shadows, as in the photos.
 */
function shaded(c: V3, open: number, tint: V3, light: Light, out: Float32Array, at: number): void {
  const shade = light.floor + (1 - light.floor) * open ** light.contrast;
  const deepen = 1.6 * (1 - open) * (1 - light.floor);
  for (let k = 0; k < 3; k++) out[at + k] = toLinear(c[k]) * shade * tint[k] ** deepen;
}

/**
 * A surface's bounce tint: the average of its colour over the outer part that light reaches, in linear terms,
 * scaled so the brightest channel is 1, then washed toward white as `bounce` goes to 0.
 */
function tintOf(surface: Measured['surface'], bounce: number, out: V3): V3 {
  const sum = [0, 0, 0];
  for (const s of [0.6, 0.8, 0.95]) {
    for (const v of [-0.5, 0, 0.5]) {
      surface.color(s, v, false, out);
      for (let k = 0; k < 3; k++) sum[k] += toLinear(out[k]);
    }
  }
  const top = Math.max(sum[0], sum[1], sum[2], 1e-4);
  for (let k = 0; k < 3; k++) out[k] = 1 - bounce + (bounce * sum[k]) / top;
  return out;
}

/** One mesh for every surface: a grid per surface (finer toward the outer edge, where rims and teeth are). */
function surfaceMesh(surfaces: Measured[], light: Light): Mesh {
  let verts = 0;
  for (const m of surfaces) verts += (m.surface.grid[0] + 1) * (m.surface.grid[1] + 1);
  const position = new Float32Array(verts * 3);
  const normals = new Float32Array(verts * 3);
  const index = new Uint32Array(surfaces.reduce((sum, m) => sum + 6 * m.surface.grid[0] * m.surface.grid[1], 0));
  const pos: V3 = [0, 0, 0];
  const normal: V3 = [0, 0, 0];
  const ts: V3 = [0, 0, 0];
  const tv: V3 = [0, 0, 0];
  let n = 0;
  let k = 0;
  for (const m of surfaces) {
    const [ns, nv] = m.surface.grid;
    const first = n;
    for (let i = 0; i <= ns; i++) {
      const s = 1 - (1 - i / ns) ** 1.5;
      for (let j = 0; j <= nv; j++, n++) {
        frame(m.surface, s, (j / nv) * 2 - 1, pos, normal, ts, tv);
        position.set(pos, n * 3);
        normals.set(normal, n * 3);
        if (i < ns && j < nv) {
          const a = first + i * (nv + 1) + j;
          const b = a + nv + 1;
          index.set([a, b, a + 1, b, b + 1, a + 1], k);
          k += 6;
        }
      }
    }
  }

  // Colours, once the whole mesh exists to say how buried each vertex is.
  const open = occlusion(position, normals, index);
  const fronts = new Float32Array(verts * 3);
  const backs = new Float32Array(verts * 3);
  const c: V3 = [0, 0, 0];
  const tint: V3 = [0, 0, 0];
  n = 0;
  for (const m of surfaces) {
    const [ns, nv] = m.surface.grid;
    tintOf(m.surface, light.bounce, tint);
    for (let i = 0; i <= ns; i++) {
      const s = 1 - (1 - i / ns) ** 1.5;
      for (let j = 0; j <= nv; j++, n++) {
        const v = (j / nv) * 2 - 1;
        shaded(m.surface.color(s, v, false, c), open.front[n], tint, light, fronts, n * 3);
        shaded(m.surface.color(s, v, true, c), open.back[n], tint, light, backs, n * 3);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('col', new BufferAttribute(fronts, 3));
  geometry.setAttribute('colb', new BufferAttribute(backs, 3));
  geometry.setIndex(new BufferAttribute(index, 1));

  const material = new MeshSSSNodeMaterial({
    side: DoubleSide,
    roughness: 0.8,
    metalness: 0,
    sheen: 1,
    sheenRoughness: 0.6,
    specularIntensity: 0.12,
  });
  const base = facingColor(positionGeometry, attribute('normal', 'vec3'), attribute('col', 'vec3'), attribute('colb', 'vec3'));
  material.colorNode = base;
  // Velvet: a soft brightening toward the grazing edges, in the petal's own colour.
  material.sheenNode = base.mul(0.7).add(0.015);
  // Light through the petal, seen when looking toward a lamp through it.
  material.thicknessColorNode = base;
  material.thicknessDistortionNode = float(0.25);
  material.thicknessAmbientNode = float(0);
  material.thicknessAttenuationNode = float(0.9);
  material.thicknessPowerNode = float(2.5);
  material.thicknessScaleNode = float(5);
  // And where a face turns away from the sun, the sun still shows through it, dimly.
  const through = smoothstep(0, 0.9, dot(normalWorld, uniform(SUN)).negate());
  material.emissiveNode = base.mul(through).mul(0.35);
  const mesh = unculled(new Mesh(geometry, material));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Daylight, aimed at the bloom: the sun's shadow box is fitted to it. */
function lamps(mesh: Mesh, light: Light): Group {
  mesh.geometry.computeBoundingSphere();
  const { center, radius } = mesh.geometry.boundingSphere!;
  const group = new Group();
  const sun = new DirectionalLight(new Color(1, 0.94, 0.86), light.sun);
  sun.position.copy(SUN).multiplyScalar(radius + 5).add(center);
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: 0.1, far: 2 * radius + 10 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.015;
  sun.shadow.radius = 5;
  // From behind and above, so the petals between it and the camera glow.
  const behind = new DirectionalLight(new Color(1, 0.96, 0.92), light.behind);
  behind.position.set(0.4, 0.8, -0.9).add(center);
  behind.target.position.copy(center);
  const sky = new HemisphereLight(new Color(0.85, 0.9, 1), new Color(0.45, 0.38, 0.32), light.sky);
  group.add(sun, sun.target, behind, behind.target, sky);
  return group;
}

export default defineLook({
  key: 'mesh',
  name: 'Solid mesh',
  description: 'Each petal as one smooth surface, in daylight: soft shadows, dark crevices, light through the petals.',
  defaults: {},
  params: {},
  strands: 'none',
  backdrop: false,
  lit: true,
  primitives: () => 0, // a fixed mesh; its size doesn't grow with the counts
  build({ surfaces, marks, light, random, samples }) {
    const mesh = surfaceMesh(surfaces, light);
    const object = new Group().add(mesh, lamps(mesh, light));
    sampleSurfaces(surfaces, Math.round(marks / 14), random, (_surface, _s, _v, pos) => {
      samples.push([pos[0], pos[1], pos[2]]);
    });
    const tris = (mesh.geometry.getIndex()?.count ?? 0) / 3;
    return { object, info: () => `${fmt(tris)} triangles, daylight, baked occlusion` };
  },
  panel() {
    // Nothing to set: the mesh has no marks to size.
  },
});

/**
 * Solid mesh: each surface as a smooth triangle mesh, shaded to look like the photos:
 *  - occlusion baked per vertex (occlusion.ts): the gaps between ruffles and the inside of the bloom go
 *    dark, and darker colours get deeper rather than greyer (a red petal's shadow is a deep red);
 *  - matte-shiny, varying across each petal: mostly diffuse, with a soft sheen tinted by the petal's own colour
 *    and the faintest clearcoat, like the dome-celled epidermis of a real carnation petal ("matte-shiny" in
 *    cultivar descriptions). Roughness, sheen, clearcoat and the translucency strength are per-vertex (the
 *    `aux` attribute, from each surface's `material(s, v)`): rough matte claw → glossier moist rim, thick
 *    claw barely glowing → thinnest rim letting the light through;
 *  - thin petals let light through: a subsurface-scattering translucency by default, plus a dim glow in the
 *    petal's own colour on faces turned away from a lamp;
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
  MeshPhysicalNodeMaterial,
  MeshSSSNodeMaterial,
  Vector3,
} from 'three/webgpu';
import { attribute, dot, float, mix, normalWorld, positionGeometry, smoothstep, uniform, varying, vec3 } from 'three/tsl';
import { facingColor, unculled } from '../gpu';
import { type V3, fmt, toLinear } from '../math';
import { occlusion } from '../occlusion';
import { frame, type Measured, sampleSurfaces } from '../surface';
import { defineLook, tip } from '../look';
import type { Light } from '../carnation/variants';

/** Where the sun comes from: upper left, in front. */
const SUN = new Vector3(-0.45, 0.6, 0.65).normalize();
/** Where the light from behind comes from: above, behind the bloom. */
const BEHIND = new Vector3(0.4, 0.8, -0.9).normalize();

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
function surfaceMesh(surfaces: Measured[], light: Light, scattering: boolean): Mesh {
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

  // Rim normals: frame()'s finite difference is finer than the mesh facets there, so tooth and crinkle facets
  // sparkle like dry serration. One smoothing pass along each outer row (s > 0.7) softens the shading while
  // the geometry keeps its teeth.
  {
    let first = 0;
    for (const m of surfaces) {
      const [ns, nv] = m.surface.grid;
      for (let i = 0; i <= ns; i++) {
        if (1 - (1 - i / ns) ** 1.5 <= 0.7) continue;
        const row = first + i * (nv + 1);
        for (let j = 1; j < nv; j++) {
          const at = (jj: number): number => (row + jj) * 3;
          const a = at(j - 1);
          const b = at(j);
          const c = at(j + 1);
          let x = normals[a] + 2 * normals[b] + normals[c];
          let y = normals[a + 1] + 2 * normals[b + 1] + normals[c + 1];
          let z = normals[a + 2] + 2 * normals[b + 2] + normals[c + 2];
          const l = Math.hypot(x, y, z) || 1;
          normals[b] = x / l;
          normals[b + 1] = y / l;
          normals[b + 2] = z / l;
        }
      }
      first += (ns + 1) * (nv + 1);
    }
  }

  // Colours, once the whole mesh exists to say how buried each vertex is.
  const open = occlusion(position, normals, index);
  const fronts = new Float32Array(verts * 3);
  const backs = new Float32Array(verts * 3);
  // Per-vertex material variation (research round 2, E1): roughness, thinness (SSS strength),
  // sheen amount and clearcoat, packed as one vec4 attribute and filled from each surface's
  // optional `material(s, v)` in this same loop. Surfaces without one get the generic matte
  // defaults below — constant-for-everything was the "airbrushed" tell this replaces.
  const aux = new Float32Array(verts * 4);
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
        const mt = m.surface.material?.(s, v) ?? { roughness: 0.62, thin: 0, sheen: 0.18, clearcoat: 0.05 };
        aux[n * 4] = mt.roughness;
        aux[n * 4 + 1] = mt.thin;
        aux[n * 4 + 2] = mt.sheen;
        aux[n * 4 + 3] = mt.clearcoat;
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('col', new BufferAttribute(fronts, 3));
  geometry.setAttribute('colb', new BufferAttribute(backs, 3));
  geometry.setAttribute('aux', new BufferAttribute(aux, 4));
  geometry.setIndex(new BufferAttribute(index, 1));

  // Matte-shiny: diffuse-dominant physical material. A broad roughness and low specular give the moist soft
  // scatter of petal tissue; the sheen, tinted by the petal's own (front/back-aware) colour, lifts grazing
  // edges like velvet without a gloss highlight; the faintest clearcoat is the moisture film. No transmission:
  // petals scatter light, they are not glass, and transmission would cost an extra scene pass. By default the
  // physical base carries three.js's experimental subsurface-scattering approximation (`proto=1`, the
  // `Prototype look` panel setting): a wrap-scattering translucency tinted by the petal's own colour, so light
  // bleeds a little way into the tissue as it does in a real petal. Screenshot A/Bs against the plain physical
  // material (`proto=0`) showed warmer, less chalky crevices; solid-thickness petals were also tried and
  // rejected (edge-on petals read as dark rods). The hand-made through-glow below is then cut right back.
  const params = {
    side: DoubleSide,
    roughness: 0.62,
    metalness: 0,
    specularIntensity: 0.35,
    clearcoat: 0.12,
    clearcoatRoughness: 0.55,
    sheenRoughness: 0.55,
  };
  const material = scattering ? new MeshSSSNodeMaterial(params) : new MeshPhysicalNodeMaterial(params);
  const base = facingColor(positionGeometry, attribute('normal', 'vec3'), attribute('col', 'vec3'), attribute('colb', 'vec3'));
  material.colorNode = base;
  // The E1 aux channel: roughness (glossier rims), clearcoat (waxy film), sheen amount, and —
  // via `thin` — how strongly the SSS translucency glows, all varying foot → rim per vertex
  // instead of one constant for the whole flower. The sheen tint is washed a little toward white:
  // the light scattered back out of a petal is paler mesophyll light, not epidermal pigment. Only
  // 12% — in linear space a 30% wash added a visible pink veil over saturated reds in screenshots.
  // (The r187 `diffuseRoughness`/`retroreflectivity` knobs are deliberately not used: stock
  // MeshSSSNodeMaterial silently drops them — fixed upstream only in an unreleased dev build.)
  const auxNode = varying(attribute('aux', 'vec4'));
  material.roughnessNode = auxNode.x;
  material.clearcoatNode = auxNode.w;
  material.sheenNode = mix(base, vec3(1.0), float(0.12)).mul(auxNode.z);
  if (scattering) {
    const m = material as MeshSSSNodeMaterial; // thickness nodes must be set after construction (they are nulled in it)
    m.thicknessColorNode = base;
    m.thicknessAttenuationNode = mix(float(0.12), float(0.55), auxNode.y);
    m.thicknessScaleNode = mix(float(1.5), float(4), auxNode.y);
    m.thicknessPowerNode = float(2.5);
    m.thicknessDistortionNode = float(0.15);
    m.thicknessAmbientNode = float(0.04);
  }
  // Where a face turns away from a lamp, that lamp still shows through the thin petal, dimly and the same from
  // every viewpoint (a glow that followed the eye would read as shine).
  const through = (dir: Vector3, strength: number) =>
    smoothstep(0, 0.9, dot(normalWorld, uniform(dir)).negate()).mul(strength);
  const throughScale = scattering ? 0.35 : 1; // SSS already carries the translucency; the fake glow would blow out the rims
  material.emissiveNode = base.mul(
    through(SUN, 0.07 * light.sun * throughScale).add(through(BEHIND, 0.09 * light.behind * throughScale)),
  );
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
  behind.position.copy(BEHIND).multiplyScalar(radius + 5).add(center);
  behind.target.position.copy(center);
  // A warm, diffused ambient: these are cut flowers on a windowsill, not out under a blue sky.
  const sky = new HemisphereLight(new Color(0.96, 0.94, 0.9), new Color(0.52, 0.47, 0.42), light.sky);
  group.add(sun, sun.target, behind, behind.target, sky);
  return group;
}

export default defineLook({
  key: 'mesh',
  name: 'Solid mesh',
  description: 'Each petal as one smooth surface, in daylight: soft shadows, dark crevices, light through the petals.',
  defaults: { proto: 1 },
  params: { proto: 'proto' },
  ranges: { proto: [0, 1, 1] },
  strands: 'none',
  backdrop: false,
  lit: true,
  primitives: () => 0, // a fixed mesh; its size doesn't grow with the counts
  build({ surfaces, marks, light, random, samples }, settings) {
    const scattering = Math.round(settings.proto) === 1;
    const mesh = surfaceMesh(surfaces, light, scattering);
    const object = new Group().add(mesh, lamps(mesh, light));
    sampleSurfaces(surfaces, Math.round(marks / 14), random, (_surface, _s, _v, pos) => {
      samples.push([pos[0], pos[1], pos[2]]);
    });
    const tris = (mesh.geometry.getIndex()?.count ?? 0) / 3;
    const trial = scattering ? ' · subsurface scattering' : ' · plain physical petals';
    return { object, info: () => `${fmt(tris)} triangles, daylight, baked occlusion${trial}` };
  },
  panel(folder, settings, on) {
    tip(
      folder
        .add(settings, 'proto', ...this.ranges.proto)
        .name('Prototype look')
        .onChange(() => on.rebuildSoon())
        .onFinishChange(() => on.rebuildNow()),
      'A softer-material trial, kept as a switch: 1 (the default) adds a subsurface-scattering translucency, so light bleeds a little way into the petal tissue and crevices read warm instead of chalky; 0 is the plain matte-shiny physical material. Only affects Solid mesh.',
    );
  },
});

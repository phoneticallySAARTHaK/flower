/** Small pieces every look's shaders and geometry share. */
import { InstancedBufferGeometry, type Object3D, PlaneGeometry } from 'three/webgpu';
import {
  cameraPosition,
  cameraProjectionMatrix,
  dot,
  float,
  fract,
  length,
  max,
  mix,
  modelViewMatrix,
  modelWorldMatrix,
  positionGeometry,
  screenDPR,
  select,
  sin,
  varying,
  vec2,
  vec4,
  viewportSize,
} from 'three/tsl';

// Prototype: TSL node types are kept loose.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type N = any;

/** A simple hash of a 2D cell coordinate to [0, 1). */
export const hash = (p: N): N => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));

/** A unit quad, used as the per-instance shape for dots, stitches and strand quads. */
export function quadGeometry(): InstancedBufferGeometry {
  const quad = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(quad.getIndex());
  geometry.setAttribute('position', quad.getAttribute('position'));
  return geometry;
}

/**
 * Clip-space position for a quad corner stretched from point `a` to point `b`, `widthPx` wide on
 * screen (CSS px) and capped by half a width at each end. Corner x (−0.5…0.5) runs a → b, y runs across.
 */
export function segmentClip(a: N, b: N, widthPx: N): N {
  const mvp = cameraProjectionMatrix.mul(modelViewMatrix);
  const ca = mvp.mul(vec4(a, 1));
  const cb = mvp.mul(vec4(b, 1));
  const half = viewportSize.mul(0.5);
  const d = cb.xy.div(cb.w).sub(ca.xy.div(ca.w)).mul(half);
  const len = length(d);
  const dir = select(len.greaterThan(0.001), d.div(max(len, 0.001)), vec2(1, 0));
  const t = positionGeometry.x.add(0.5);
  const clip = mix(ca, cb, t);
  const w = float(widthPx).mul(screenDPR);
  const across = vec2(dir.y.negate(), dir.x).mul(positionGeometry.y).mul(w);
  const along = dir.mul(positionGeometry.x.mul(w));
  const offset = across.add(along).div(half).mul(clip.w);
  return vec4(clip.xy.add(offset), clip.zw);
}

export function unculled<T extends Object3D>(object: T): T {
  object.frustumCulled = false; // instanced bounds are a single quad, not the whole cloud
  return object;
}

/**
 * `front` or `back`, whichever face of the surface the camera sees at `pos` (both in the object's frame),
 * judged by the surface normal. Worked out per corner and passed on to the pixels.
 */
export function facingColor(pos: N, normal: N, front: N, back: N): N {
  const p = modelWorldMatrix.mul(vec4(pos, 1)).xyz;
  const n = modelWorldMatrix.mul(vec4(normal, 0)).xyz;
  return varying(select(dot(n, cameraPosition.sub(p)).greaterThanEqual(0), front, back)) as N;
}

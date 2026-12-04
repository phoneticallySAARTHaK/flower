/** Stitches: short instanced quads laid along the petal like long-and-short stitches, with tapered quad strands. */
import { DoubleSide, InstancedBufferAttribute, Mesh, MeshBasicNodeMaterial } from 'three/webgpu';
import { attribute, float, positionGeometry, uniform, varying } from 'three/tsl';
import { facingColor, quadGeometry, segmentClip, unculled } from '../gpu';
import { type V3, fmt } from '../math';
import { sampleSurfaces } from '../surface';
import { markColors } from '../color';
import { uStrandWidth } from '../strands';
import { defineLook, tip } from '../look';

/** A stitch's length on a surface of size 1, in world units (about 1 mm). */
const STITCH = 0.026;

/** Stitch width, CSS px. A uniform, so the panel changes it live. */
const uSize = uniform(2);

/** Stitches: quads from `a` to `b`, `uSize` wide, shaded lighter in the middle like a laid thread. */
function stitchesObject(a: Float32Array, b: Float32Array, color: Float32Array, back: Float32Array, normal: Float32Array): Mesh {
  const geometry = quadGeometry();
  geometry.setAttribute('ia', new InstancedBufferAttribute(a, 3));
  geometry.setAttribute('ib', new InstancedBufferAttribute(b, 3));
  geometry.setAttribute('icol', new InstancedBufferAttribute(color, 3));
  geometry.setAttribute('icolb', new InstancedBufferAttribute(back, 3));
  geometry.setAttribute('inrm', new InstancedBufferAttribute(normal, 3));
  geometry.instanceCount = a.length / 3;
  const material = new MeshBasicNodeMaterial({ side: DoubleSide });
  material.vertexNode = segmentClip(attribute('ia', 'vec3'), attribute('ib', 'vec3'), uSize);
  const q = varying(positionGeometry.xy).mul(2);
  const sheen = float(1).sub(q.x.mul(q.x).mul(0.35)).mul(float(1).sub(q.y.mul(q.y).mul(0.3)));
  const color3 = facingColor(attribute('ia', 'vec3'), attribute('inrm', 'vec3'), attribute('icol', 'vec3'), attribute('icolb', 'vec3'));
  material.colorNode = color3.mul(sheen);
  return unculled(new Mesh(geometry, material));
}

export default defineLook({
  key: 'stitches',
  name: 'Stitches',
  description: 'Short thread stitches laid along each petal, with fuzz strands that can be wider than a hair.',
  defaults: { size: 2, strandWidth: 1.2 },
  params: { size: 'size', strandWidth: 'sw' },
  ranges: { size: [0.5, 8, 0.1], strandWidth: [0.5, 6, 0.1] },
  strands: 'tapered',
  // A stitch is about four dots long, so a quarter as many cover the same area.
  primitives: ({ marks }) => Math.round(marks / 4),
  build({ surfaces, marks, random, keepSample }, settings) {
    uSize.value = settings.size;
    uStrandWidth.value = settings.strandWidth;
    const capacity = (Math.round(marks / 4) + surfaces.length) * 3;
    const a = new Float32Array(capacity);
    const b = new Float32Array(capacity);
    const colors = new Float32Array(capacity);
    const backs = new Float32Array(capacity);
    const normals = new Float32Array(capacity);
    const front: V3 = [0, 0, 0];
    const back: V3 = [0, 0, 0];
    let count = 0;
    const ahead: V3 = [0, 0, 0];
    sampleSurfaces(surfaces, Math.round(marks / 4), random, (surface, s, v, pos, normal) => {
      // A stitch is laid on the surface itself, from base toward edge (fanning out toward the sides, like
      // long-and-short stitch; straight along a tube), and stops at the edge rather than poking past it.
      surface.point(Math.min(s + 1e-3, 1), v, ahead);
      const perS = Math.hypot(ahead[0] - pos[0], ahead[1] - pos[1], ahead[2] - pos[2]) / 1e-3 || 1;
      const half = (0.5 * STITCH * Math.sqrt(surface.size) * (0.7 + 0.6 * random())) / perS;
      let s1 = Math.min(1, s + half);
      const s0 = Math.max(0, s1 - 2 * half);
      s1 = Math.min(1, s0 + 2 * half);
      const fan = surface.closed ? 0 : 0.25 * v * (s1 - s0);
      surface.point(s0, Math.max(-1, Math.min(1, v - fan)), pos);
      a.set(pos, count * 3);
      surface.point(s1, Math.max(-1, Math.min(1, v + fan)), ahead);
      b.set(ahead, count * 3);
      markColors(surface, s, v, normal, random, front, back);
      colors.set(front, count * 3);
      backs.set(back, count * 3);
      normals.set(normal, count * 3);
      keepSample(pos);
      count++;
    });
    const used = (x: Float32Array): Float32Array => x.slice(0, count * 3);
    return {
      object: stitchesObject(used(a), used(b), used(colors), used(backs), used(normals)),
      info: (s) => `${fmt(count)} stitches (${s.size} px wide)`,
      applyLive: (s) => {
        uSize.value = s.size;
        uStrandWidth.value = s.strandWidth;
      },
    };
  },
  panel(folder, settings, on) {
    tip(
      folder
        .add(settings, 'size', ...this.ranges.size)
        .name('Stitch width (px)')
        .onChange(() => on.live()),
      'Width of each stitch, in screen pixels.',
    );
    tip(
      folder
        .add(settings, 'strandWidth', ...this.ranges.strandWidth)
        .name('Fuzz strand width (px)')
        .onChange(() => on.live()),
      'Width of the fuzz strands on the petal edges, in screen pixels. They taper toward the tip.',
    );
  },
});

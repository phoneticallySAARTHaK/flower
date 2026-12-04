/** Stitches: short instanced quads laid along the petal like long-and-short stitches, with tapered quad strands. */
import { DoubleSide, InstancedBufferAttribute, Mesh, MeshBasicNodeMaterial } from 'three/webgpu';
import { attribute, float, positionGeometry, uniform, varying } from 'three/tsl';
import { quadGeometry, segmentClip, unculled } from '../gpu';
import { type V3, fmt, normalize } from '../math';
import { sampleSurface } from '../petals';
import { shadedColor } from '../color';
import { uStrandWidth } from '../strands';
import { defineLook, tip } from '../look';

/** Stitch width, CSS px. A uniform, so the panel changes it live. */
const uSize = uniform(2);

/** Stitches: quads from `a` to `b`, `uSize` wide, shaded lighter in the middle like a laid thread. */
function stitchesObject(a: Float32Array, b: Float32Array, color: Float32Array): Mesh {
  const geometry = quadGeometry();
  geometry.setAttribute('ia', new InstancedBufferAttribute(a, 3));
  geometry.setAttribute('ib', new InstancedBufferAttribute(b, 3));
  geometry.setAttribute('icol', new InstancedBufferAttribute(color, 3));
  geometry.instanceCount = a.length / 3;
  const material = new MeshBasicNodeMaterial({ side: DoubleSide });
  material.vertexNode = segmentClip(attribute('ia', 'vec3'), attribute('ib', 'vec3'), uSize);
  const q = varying(positionGeometry.xy).mul(2);
  const sheen = float(1).sub(q.x.mul(q.x).mul(0.35)).mul(float(1).sub(q.y.mul(q.y).mul(0.3)));
  material.colorNode = varying(attribute('icol', 'vec3')).mul(sheen);
  return unculled(new Mesh(geometry, material));
}

export default defineLook({
  key: 'stitches',
  name: 'Stitches',
  description: 'Short thread stitches laid along each petal, with fuzz strands that can be wider than a hair.',
  defaults: { size: 2, strandWidth: 1.2 },
  params: { size: 'size', strandWidth: 'sw' },
  strands: 'tapered',
  // A stitch is about four dots long, so a quarter as many cover the same area.
  primitives: ({ petals, dotsPerPetal }) => petals * Math.round(dotsPerPetal / 4),
  build({ petals, dotsPerPetal, random, keepSample }, settings) {
    uSize.value = settings.size;
    uStrandWidth.value = settings.strandWidth;
    const perPetal = Math.round(dotsPerPetal / 4);
    const count = petals.length * perPetal;
    const a = new Float32Array(count * 3);
    const b = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const color: V3 = [0, 0, 0];
    let n = 0;
    sampleSurface(petals, perPetal, random, (p, u, v, pos, normal, tu, tv) => {
      // Stitches run along the petal and fan out toward the edges, like long-and-short stitch.
      const dir = normalize([tu[0] + 0.5 * v * tv[0], tu[1] + 0.5 * v * tv[1], tu[2] + 0.5 * v * tv[2]]);
      const half = 0.5 * p.length * p.bloom.scale * 0.035 * (0.7 + 0.6 * random());
      a.set([pos[0] - dir[0] * half, pos[1] - dir[1] * half, pos[2] - dir[2] * half], n * 3);
      b.set([pos[0] + dir[0] * half, pos[1] + dir[1] * half, pos[2] + dir[2] * half], n * 3);
      colors.set(shadedColor(p, u, v, normal, random, color), n * 3);
      keepSample(pos);
      n++;
    });
    return {
      object: stitchesObject(a, b, colors),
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
        .add(settings, 'size', 0.5, 8, 0.1)
        .name('Stitch width (px)')
        .onChange(() => on.live()),
      'Width of each stitch, in screen pixels.',
    );
    tip(
      folder
        .add(settings, 'strandWidth', 0.5, 6, 0.1)
        .name('Fuzz strand width (px)')
        .onChange(() => on.live()),
      'Width of the fuzz strands on the petal edges, in screen pixels. They taper toward the tip.',
    );
  },
});

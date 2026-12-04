/** Dots: square dots drawn as instanced quads sized in pixels. The Original's recipe, rebuilt for three.js's WebGPU renderer. */
import { InstancedBufferAttribute, Mesh, MeshBasicNodeMaterial } from 'three/webgpu';
import {
  attribute,
  cameraProjectionMatrix,
  modelViewMatrix,
  positionGeometry,
  screenDPR,
  uniform,
  varying,
  vec4,
  viewportSize,
} from 'three/tsl';
import { quadGeometry, unculled } from '../gpu';
import { type V3, fmt } from '../math';
import { sampleSurface } from '../petals';
import { shadedColor } from '../color';
import { defineLook, tip } from '../look';

/** Dot width, CSS px. A uniform, so the panel changes it live. */
const uSize = uniform(2);

/** Square dots, `uSize` CSS px wide, as instanced quads. Opaque and depth-tested. */
function dotsObject(position: Float32Array, color: Float32Array): Mesh {
  const geometry = quadGeometry();
  geometry.setAttribute('ipos', new InstancedBufferAttribute(position, 3));
  geometry.setAttribute('icol', new InstancedBufferAttribute(color, 3));
  geometry.instanceCount = position.length / 3;
  const material = new MeshBasicNodeMaterial();
  const clip = cameraProjectionMatrix.mul(modelViewMatrix).mul(vec4(attribute('ipos', 'vec3'), 1));
  const offset = positionGeometry.xy.mul(uSize.mul(screenDPR)).div(viewportSize.mul(0.5)).mul(clip.w);
  material.vertexNode = vec4(clip.xy.add(offset), clip.zw);
  material.colorNode = varying(attribute('icol', 'vec3'));
  return unculled(new Mesh(geometry, material));
}

export default defineLook({
  key: 'dots',
  name: 'Dots',
  description: 'Square dots of colour, like a printed screen, with hair-thin fuzz on the petal edges.',
  defaults: { size: 2 },
  params: { size: 'size' },
  strands: 'lines',
  primitives: ({ petals, dotsPerPetal }) => petals * dotsPerPetal,
  build({ petals, dotsPerPetal, random, keepSample }, settings) {
    uSize.value = settings.size;
    const count = petals.length * dotsPerPetal;
    const position = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const color: V3 = [0, 0, 0];
    let n = 0;
    sampleSurface(petals, dotsPerPetal, random, (p, u, v, pos, normal) => {
      position.set(pos, n * 3);
      colors.set(shadedColor(p, u, v, normal, random, color), n * 3);
      keepSample(pos);
      n++;
    });
    return {
      object: dotsObject(position, colors),
      info: (s) => `${fmt(count)} dots (${s.size} px)`,
      applyLive: (s) => {
        uSize.value = s.size;
      },
    };
  },
  panel(folder, settings, on) {
    tip(
      folder
        .add(settings, 'size', 0.5, 8, 0.1)
        .name('Mark size (px)')
        .onChange(() => on.live()),
      'Width of each dot, in screen pixels.',
    );
  },
});

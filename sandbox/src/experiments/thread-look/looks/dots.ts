/** Dots: square dots drawn as instanced quads sized in pixels. The Original's recipe, rebuilt for three.js's WebGPU renderer. */
import { InstancedBufferAttribute, Mesh, MeshBasicNodeMaterial } from 'three/webgpu';
import {
  attribute,
  cameraProjectionMatrix,
  modelViewMatrix,
  positionGeometry,
  screenDPR,
  uniform,
  vec4,
  viewportSize,
} from 'three/tsl';
import { facingColor, quadGeometry, unculled } from '../gpu';
import { type V3, fmt } from '../math';
import { sampleSurfaces } from '../surface';
import { markColors } from '../color';
import { defineLook, tip } from '../look';

/** Dot width, CSS px. A uniform, so the panel changes it live. */
const uSize = uniform(2);

/** Square dots, `uSize` CSS px wide, as instanced quads. Opaque and depth-tested. */
function dotsObject(position: Float32Array, color: Float32Array, back: Float32Array, normal: Float32Array): Mesh {
  const geometry = quadGeometry();
  geometry.setAttribute('ipos', new InstancedBufferAttribute(position, 3));
  geometry.setAttribute('icol', new InstancedBufferAttribute(color, 3));
  geometry.setAttribute('icolb', new InstancedBufferAttribute(back, 3));
  geometry.setAttribute('inrm', new InstancedBufferAttribute(normal, 3));
  geometry.instanceCount = position.length / 3;
  const material = new MeshBasicNodeMaterial();
  const clip = cameraProjectionMatrix.mul(modelViewMatrix).mul(vec4(attribute('ipos', 'vec3'), 1));
  const offset = positionGeometry.xy.mul(uSize.mul(screenDPR)).div(viewportSize.mul(0.5)).mul(clip.w);
  material.vertexNode = vec4(clip.xy.add(offset), clip.zw);
  material.colorNode = facingColor(attribute('ipos', 'vec3'), attribute('inrm', 'vec3'), attribute('icol', 'vec3'), attribute('icolb', 'vec3'));
  return unculled(new Mesh(geometry, material));
}

export default defineLook({
  key: 'dots',
  name: 'Dots',
  description: 'Square dots of colour, like a printed screen, with hair-thin fuzz on the petal edges.',
  defaults: { size: 2 },
  params: { size: 'size' },
  ranges: { size: [0.5, 8, 0.1] },
  strands: 'lines',
  primitives: ({ marks }) => marks,
  build({ surfaces, marks, random, keepSample }, settings) {
    uSize.value = settings.size;
    // Rounding gives each surface at most one extra mark.
    const capacity = (marks + surfaces.length) * 3;
    const position = new Float32Array(capacity);
    const colors = new Float32Array(capacity);
    const backs = new Float32Array(capacity);
    const normals = new Float32Array(capacity);
    const front: V3 = [0, 0, 0];
    const back: V3 = [0, 0, 0];
    let count = 0;
    sampleSurfaces(surfaces, marks, random, (surface, s, v, pos, normal) => {
      markColors(surface, s, v, normal, random, front, back);
      position.set(pos, count * 3);
      colors.set(front, count * 3);
      backs.set(back, count * 3);
      normals.set(normal, count * 3);
      keepSample(pos);
      count++;
    });
    const used = (a: Float32Array): Float32Array => a.slice(0, count * 3);
    return {
      object: dotsObject(used(position), used(colors), used(backs), used(normals)),
      info: (s) => `${fmt(count)} dots (${s.size} px)`,
      applyLive: (s) => {
        uSize.value = s.size;
      },
    };
  },
  panel(folder, settings, on) {
    tip(
      folder
        .add(settings, 'size', ...this.ranges.size)
        .name('Mark size (px)')
        .onChange(() => on.live()),
      'Width of each dot, in screen pixels.',
    );
  },
});

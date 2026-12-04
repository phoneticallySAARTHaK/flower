import {
  InstancedBufferAttribute,
  PerspectiveCamera,
  PointsNodeMaterial,
  Scene,
  Sprite,
  type SpriteMaterial,
} from 'three/webgpu';
import { instancedBufferAttribute } from 'three/tsl';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { type ExperimentFactory, numberParam, seededRandom } from '../experiment';

/**
 * Pipeline check and frame-rate baseline: a slowly turning torus of opaque, depth-tested square
 * points, shaded once on the CPU (light, grain and the odd bright speck baked into each point's colour).
 *
 * Settings: `?n=` point count (default 200000), `?size=` point size in CSS pixels (default 2).
 * Drag to orbit, scroll to zoom.
 *
 * Why a Sprite and not Points: in three.js's WebGPU renderer, `Points` are always 1 px on both
 * backends. Larger points are drawn as one instanced quad per point, which is what a `Sprite`
 * with `count = n` and a `PointsNodeMaterial` does.
 */
const testCloud: ExperimentFactory = ({ params, canvas }) => {
  const count = Math.round(numberParam(params, 'n', 200_000));
  const size = numberParam(params, 'size', 2);
  const random = seededRandom(1);

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const light = normalize([0.4, 0.75, 0.55]);
  const base = [0.75, 0.05, 0.25]; // a deep pink, in linear RGB
  const ringRadius = 0.9;
  const tubeRadius = 0.38;

  for (let i = 0; i < count; i++) {
    // Pick an even spread over the torus surface: the outer side has more area than the inner
    // side, so reject inner-side picks in proportion (area element is ringRadius + tubeRadius·cos v).
    const u = random() * Math.PI * 2;
    let v: number;
    do v = random() * Math.PI * 2;
    while (random() * (ringRadius + tubeRadius) > ringRadius + tubeRadius * Math.cos(v));

    const normal = [Math.cos(v) * Math.cos(u), Math.sin(v), Math.cos(v) * Math.sin(u)];
    const ring = ringRadius + tubeRadius * Math.cos(v);
    positions.set([ring * Math.cos(u), tubeRadius * Math.sin(v), ring * Math.sin(u)], i * 3);

    const lambert = Math.max(0, normal[0] * light[0] + normal[1] * light[1] + normal[2] * light[2]);
    const grain = 0.85 + random() * 0.3;
    const shade = (0.2 + 0.8 * lambert) * grain;
    const speck = random() < 0.04 ? 0.6 : 0;
    for (let c = 0; c < 3; c++) colors[i * 3 + c] = Math.min(1, base[c] * shade + speck);
  }

  const material = new PointsNodeMaterial({ size, sizeAttenuation: false, transparent: false });
  material.positionNode = instancedBufferAttribute(new InstancedBufferAttribute(positions, 3), 'vec3');
  material.colorNode = instancedBufferAttribute(new InstancedBufferAttribute(colors, 3), 'vec3');

  // @types/three 0.187 only lets a Sprite take a SpriteMaterial, but the WebGPU renderer instances
  // node materials on Sprites (this is how three.js's own particle examples do it).
  const cloud = new Sprite(material as unknown as SpriteMaterial);
  cloud.count = count;
  cloud.frustumCulled = false; // the sprite's own bounds are a single point, not the whole cloud
  cloud.rotation.x = 0.55;

  const scene = new Scene();
  scene.add(cloud);

  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 7.5); // far enough back that the whole torus fits a narrow canvas
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;

  return {
    scene,
    camera,
    info: `test-cloud: ${count.toLocaleString('en')} points, ${size} px`,
    update(_time, delta) {
      cloud.rotation.y += delta * 0.3;
      controls.update();
    },
  };
};

function normalize([x, y, z]: number[]): number[] {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

export default testCloud;

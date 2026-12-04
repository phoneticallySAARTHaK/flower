/**
 * The edge strands (the "fuzz"): short hairs rooted on both petal edges, shared by every look. A look
 * says which drawing it wants: 1 px blended lines, or tapered quads that can be wider than 1 px.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  InstancedBufferAttribute,
  LineBasicNodeMaterial,
  LineSegments,
  Mesh,
  MeshBasicNodeMaterial,
  NormalBlending,
  DoubleSide,
} from 'three/webgpu';
import { attribute, float, mix, positionGeometry, positionLocal, uniform, varying, vec3 } from 'three/tsl';
import { cross, normalize, sub, toLinear, type V3 } from './math';
import { type Petal, petalPoint } from './petals';
import { quadGeometry, segmentClip, unculled } from './gpu';
import { swayOffset } from './sway';

/** Strand width in CSS px for the tapered style. A look that draws them tapered sets it. */
export const uStrandWidth = uniform(1.2);

export type StrandStyle = 'lines' | 'tapered';

/** The words for the HUD. */
export function strandKind(style: StrandStyle): string {
  return style === 'tapered' ? `${uStrandWidth.value} px tapered` : '1 px';
}

// The Original's edge fuzz reads lavender-white against black.
export const STRAND_ROOT: V3 = [0.96, 0.82, 0.98];

export const STRAND_TIP: V3 = [0.92, 0.92, 1.0];

export interface Strands {
  count: number;
  root: Float32Array;
  tip: Float32Array;
  color: Float32Array;
  /** Per strand: a random seed and how far its tip sways. */
  sway: Float32Array;
}

/** Short strands rooted on both petal edges, pointing outward with some scatter; 8% are 2.2× longer. */
export function makeStrands(petals: Petal[], perPetal: number, random: () => number): Strands {
  const count = petals.length * perPetal;
  const s: Strands = {
    count,
    root: new Float32Array(count * 3),
    tip: new Float32Array(count * 3),
    color: new Float32Array(count * 3),
    sway: new Float32Array(count * 2),
  };
  const pos: V3 = [0, 0, 0];
  const pu: V3 = [0, 0, 0];
  const pv: V3 = [0, 0, 0];
  const rootColor = STRAND_ROOT.map(toLinear) as V3;
  let i = 0;
  for (const p of petals) {
    for (let j = 0; j < perPetal; j++, i++) {
      const u = 0.04 + 0.94 * random();
      const side = random() < 0.5 ? -1 : 1;
      petalPoint(p, u, side, pos);
      petalPoint(p, u + 1e-3, side, pu);
      petalPoint(p, u, side * (1 - 1e-3), pv);
      const out = normalize(sub(pos, pv));
      const tu = normalize(sub(pu, pos));
      const n = normalize(cross(tu, out));
      const j1 = (random() * 2 - 1) * 0.45;
      const j2 = (random() * 2 - 1) * 0.45;
      const dir = normalize([
        out[0] + n[0] * j1 + tu[0] * j2,
        out[1] + n[1] * j1 + tu[1] * j2,
        out[2] + n[2] * j1 + tu[2] * j2,
      ]);
      const len = p.length * p.bloom.scale * (0.025 + 0.05 * random()) * (random() < 0.08 ? 2.2 : 1);
      s.root.set(pos, i * 3);
      s.tip.set([pos[0] + dir[0] * len, pos[1] + dir[1] * len, pos[2] + dir[2] * len], i * 3);
      const tint = 0.9 + 0.15 * random();
      s.color.set([rootColor[0] * tint, rootColor[1] * tint, rootColor[2] * tint], i * 3);
      s.sway.set([random(), 0.18 * len], i * 2);
    }
  }
  return s;
}

/** Lines style: strands as 1 px blended lines, alpha 0.7 fading toward the tip, no depth write. Only the tip sways. */
export function strandLines(s: Strands, additive: boolean): LineSegments {
  const position = new Float32Array(s.count * 6);
  const color = new Float32Array(s.count * 6);
  const alpha = new Float32Array(s.count * 2);
  const sway = new Float32Array(s.count * 4);
  const tipColor = STRAND_TIP.map(toLinear);
  for (let i = 0; i < s.count; i++) {
    position.set(s.root.subarray(i * 3, i * 3 + 3), i * 6);
    position.set(s.tip.subarray(i * 3, i * 3 + 3), i * 6 + 3);
    color.set(s.color.subarray(i * 3, i * 3 + 3), i * 6);
    color.set(tipColor, i * 6 + 3);
    alpha.set([0.7, 0.7 * 0.55], i * 2);
    sway.set([s.sway[i * 2], 0, s.sway[i * 2], s.sway[i * 2 + 1]], i * 4);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('color', new BufferAttribute(color, 3));
  geometry.setAttribute('alpha', new BufferAttribute(alpha, 1));
  geometry.setAttribute('sway', new BufferAttribute(sway, 2));
  const material = new LineBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? AdditiveBlending : NormalBlending,
  });
  const swayAttr = attribute('sway', 'vec2');
  material.positionNode = positionLocal.add(swayOffset(swayAttr.x, swayAttr.y));
  material.colorNode = varying(attribute('color', 'vec3'));
  material.opacityNode = varying(attribute('alpha', 'float'));
  return unculled(new LineSegments(geometry, material));
}

/** C: strands as tapered quads, `uStrandWidth` wide at the root, blended like the lines. */
export function strandQuads(s: Strands, additive: boolean): Mesh {
  const geometry = quadGeometry();
  geometry.setAttribute('ia', new InstancedBufferAttribute(s.root, 3));
  geometry.setAttribute('ib', new InstancedBufferAttribute(s.tip, 3));
  geometry.setAttribute('icol', new InstancedBufferAttribute(s.color, 3));
  geometry.setAttribute('isway', new InstancedBufferAttribute(s.sway, 2));
  geometry.instanceCount = s.count;
  const material = new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: additive ? AdditiveBlending : NormalBlending,
  });
  const sway = attribute('isway', 'vec2');
  const tip = attribute('ib', 'vec3').add(swayOffset(sway.x, sway.y));
  const taper = float(1).sub(positionGeometry.x.add(0.5).mul(0.65));
  material.vertexNode = segmentClip(attribute('ia', 'vec3'), tip, taper.mul(uStrandWidth));
  const t = varying(positionGeometry.x.add(0.5));
  material.colorNode = mix(varying(attribute('icol', 'vec3')), vec3(...STRAND_TIP.map(toLinear)), t);
  material.opacityNode = mix(float(0.7), float(0.7 * 0.55), t);
  return unculled(new Mesh(geometry, material));
}

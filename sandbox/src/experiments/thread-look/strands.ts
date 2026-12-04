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
import { attribute, float, mix, positionGeometry, positionLocal, uniform, varying } from 'three/tsl';
import { cross, normalize, toLinear, type V3 } from './math';
import { type Measured, sampleEdges } from './surface';
import { lightAt } from './color';
import { quadGeometry, segmentClip, unculled } from './gpu';
import { swayOffset } from './sway';

/** Strand width in CSS px for the tapered style. A look that draws them tapered sets it. */
export const uStrandWidth = uniform(1.2);

/** How a look draws the edge strands; 'none' draws none. */
export type StrandStyle = 'lines' | 'tapered' | 'none';

/** The words for the HUD. */
export function strandKind(style: StrandStyle): string {
  return style === 'tapered' ? `${uStrandWidth.value} px tapered` : style === 'none' ? 'none' : '1 px';
}

export interface Strands {
  count: number;
  root: Float32Array;
  tip: Float32Array;
  /** Linear RGB at the root and at the tip. */
  color: Float32Array;
  tipColor: Float32Array;
  /** Per strand: a random seed and how far its tip sways. */
  sway: Float32Array;
}

/**
 * About `total` short strands rooted on the fuzzy surfaces' edges (shared out by edge length), pointing
 * outward with some scatter; 8% are 2.2× longer. Each takes the colour of the edge it grows from, paler.
 */
export function makeStrands(surfaces: Measured[], total: number, random: () => number): Strands {
  const roots: number[] = [];
  const tips: number[] = [];
  const colors: number[] = [];
  const tipColors: number[] = [];
  const sways: number[] = [];
  const c: V3 = [0, 0, 0];
  sampleEdges(surfaces, total, random, (surface, s, v, pos, out, n) => {
    const along = cross(n, out);
    const j1 = (random() * 2 - 1) * 0.45;
    const j2 = (random() * 2 - 1) * 0.45;
    const dir = normalize([
      out[0] + n[0] * j1 + along[0] * j2,
      out[1] + n[1] * j1 + along[1] * j2,
      out[2] + n[2] * j1 + along[2] * j2,
    ]);
    const len = surface.size * (0.012 + 0.028 * random()) * (random() < 0.05 ? 2 : 1);
    roots.push(pos[0], pos[1], pos[2]);
    tips.push(pos[0] + dir[0] * len, pos[1] + dir[1] * len, pos[2] + dir[2] * len);
    surface.color(s, v, false, c);
    // Lit like the surface it grows from, so fuzz deep in the bloom stays in shadow.
    const shade = lightAt(n) * surface.light(s, v);
    const tint = (0.9 + 0.15 * random()) * shade;
    for (let k = 0; k < 3; k++) {
      colors.push(Math.min(1, toLinear(c[k] + (1 - c[k]) * 0.12) * tint));
      tipColors.push(Math.min(1, toLinear(c[k] + (1 - c[k]) * 0.35) * shade));
    }
    sways.push(random(), 0.18 * len);
  });
  return {
    count: roots.length / 3,
    root: new Float32Array(roots),
    tip: new Float32Array(tips),
    color: new Float32Array(colors),
    tipColor: new Float32Array(tipColors),
    sway: new Float32Array(sways),
  };
}

/** Lines style: strands as 1 px blended lines, alpha 0.7 fading toward the tip, no depth write. Only the tip sways. */
export function strandLines(s: Strands, additive: boolean): LineSegments {
  const position = new Float32Array(s.count * 6);
  const color = new Float32Array(s.count * 6);
  const alpha = new Float32Array(s.count * 2);
  const sway = new Float32Array(s.count * 4);
  for (let i = 0; i < s.count; i++) {
    position.set(s.root.subarray(i * 3, i * 3 + 3), i * 6);
    position.set(s.tip.subarray(i * 3, i * 3 + 3), i * 6 + 3);
    color.set(s.color.subarray(i * 3, i * 3 + 3), i * 6);
    color.set(s.tipColor.subarray(i * 3, i * 3 + 3), i * 6 + 3);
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

/** Tapered style: strands as tapered quads, `uStrandWidth` wide at the root, blended like the lines. */
export function strandQuads(s: Strands, additive: boolean): Mesh {
  const geometry = quadGeometry();
  geometry.setAttribute('ia', new InstancedBufferAttribute(s.root, 3));
  geometry.setAttribute('ib', new InstancedBufferAttribute(s.tip, 3));
  geometry.setAttribute('icol', new InstancedBufferAttribute(s.color, 3));
  geometry.setAttribute('itcol', new InstancedBufferAttribute(s.tipColor, 3));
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
  material.colorNode = mix(varying(attribute('icol', 'vec3')), varying(attribute('itcol', 'vec3')), t);
  material.opacityNode = mix(float(0.7), float(0.7 * 0.55), t);
  return unculled(new Mesh(geometry, material));
}

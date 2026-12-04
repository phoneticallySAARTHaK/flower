/** The Backdrop: faint grey lines strung across behind the bloom, shared by every look. */
import { BufferAttribute, BufferGeometry, LineBasicNodeMaterial, LineSegments } from 'three/webgpu';
import { attribute, varying } from 'three/tsl';
import { toLinear, type V3 } from './math';
import { unculled } from './gpu';

export interface Backdrop {
  count: number;
  position: Float32Array;
  color: Float32Array;
}

/** Faint grey lines strung across between surface samples at about the same height, set back behind them. */
export function makeBackdrop(samples: V3[], count: number, random: () => number): Backdrop {
  const band = 0.022;
  const byBand = new Map<number, V3[]>();
  for (const s of samples) {
    const key = Math.floor(s[1] / band);
    let list = byBand.get(key);
    if (!list) byBand.set(key, (list = []));
    list.push(s);
  }
  const position = new Float32Array(count * 6);
  const color = new Float32Array(count * 6);
  let made = 0;
  for (let guard = 0; made < count && guard < count * 40 && samples.length > 0; guard++) {
    const a = samples[Math.floor(random() * samples.length)];
    const list = byBand.get(Math.floor(a[1] / band) + Math.floor(random() * 3) - 1);
    if (!list) continue;
    const b = list[Math.floor(random() * list.length)];
    const dx = Math.abs(a[0] - b[0]);
    if (dx < 0.35 || dx > 2.0) continue; // long enough to cross the gaps between petals and blooms
    const z = Math.min(a[2], b[2]) - (0.2 + 0.3 * random());
    position.set([a[0], a[1], z, b[0], b[1], z], made * 6);
    const grey = toLinear(0.3 + 0.6 * random());
    color.set([grey, grey, grey, grey, grey, grey], made * 6);
    made++;
  }
  return { count: made, position: position.subarray(0, made * 6), color: color.subarray(0, made * 6) };
}

export function backdropLines(b: Backdrop): LineSegments {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(b.position, 3));
  geometry.setAttribute('color', new BufferAttribute(b.color, 3));
  const material = new LineBasicNodeMaterial({ transparent: true, opacity: 0.2, depthWrite: false });
  material.colorNode = varying(attribute('color', 'vec3'));
  return unculled(new LineSegments(geometry, material));
}

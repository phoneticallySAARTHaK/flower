/** Where a bloom sits in the world, and the function that moves points from the bloom's frame there. */
import type { V3 } from '../math';

export interface Placement {
  x: number;
  y: number;
  z: number;
  /** How far the bloom's axis leans from facing the viewer toward the top of the screen (radians). */
  tilt: number;
  /** Turn about the screen's vertical. */
  turn: number;
  /** Turn about the bloom's own axis. */
  spin: number;
  /** Scales the bloom's own coordinates (a smaller bloom in a bouquet); the position itself is not scaled. */
  scale?: number;
}

/** Bloom frame → world. The bloom frame has the axis on +Z and the calyx mouth at z = 0. */
export type Place = (x: number, y: number, z: number, out: V3) => V3;

export function placer(p: Placement): Place {
  const cs = Math.cos(p.spin);
  const ss = Math.sin(p.spin);
  const ct = Math.cos(p.tilt);
  const st = Math.sin(p.tilt);
  const cb = Math.cos(p.turn);
  const sb = Math.sin(p.turn);
  const k = p.scale ?? 1;
  return (x0, y0, z0, out) => {
    const x = x0 * k;
    const y = y0 * k;
    const z = z0 * k;
    const x1 = x * cs - y * ss;
    const y1 = x * ss + y * cs;
    const y2 = y1 * ct + z * st; // the axis (0, 0, 1) leans to (0, sin tilt, cos tilt)
    const z2 = -y1 * st + z * ct;
    out[0] = x1 * cb + z2 * sb + p.x;
    out[1] = y2 + p.y;
    out[2] = -x1 * sb + z2 * cb + p.z;
    return out;
  };
}

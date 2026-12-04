/** Small maths helpers on plain 3-number arrays, shared by the petal, colour and strand code. */
export type V3 = [number, number, number];

export function smooth(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function mix3(a: V3, b: V3, t: number, out: V3): V3 {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
  return out;
}

export function sub(a: V3, b: V3): V3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function scale(a: V3, k: number): V3 {
  return [a[0] * k, a[1] * k, a[2] * k];
}

export function cross(a: V3, b: V3): V3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function normalize(a: number[]): V3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

function toLinearExact(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

// A table, since a mark's colours need six of these and a bloom has hundreds of thousands of marks.
const LINEAR_STEPS = 4096;
const LINEAR = Float64Array.from({ length: LINEAR_STEPS + 1 }, (_, i) => toLinearExact(i / LINEAR_STEPS));

/** sRGB (0–1) → linear, from a table with interpolation (error under 1e-6). */
export function toLinear(c: number): number {
  const f = Math.min(Math.max(c, 0), 1) * LINEAR_STEPS;
  const i = Math.min(Math.floor(f), LINEAR_STEPS - 1);
  return LINEAR[i] + (LINEAR[i + 1] - LINEAR[i]) * (f - i);
}

export function fmt(n: number): string {
  return Math.round(n).toLocaleString('en');
}

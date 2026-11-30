import {n, TAU, hash} from '../animation/curves';

export type Pt = readonly [number, number];

/** Catmull-Rom through every point, expressed as cubic Béziers. */
export function spline(points: readonly Pt[], closed = false): string {
  const count = points.length;
  const at = (i: number) => (closed ? points[(i + count) % count] : points[Math.max(0, Math.min(count - 1, i))]);
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}

/** Point and unit tangent at u ∈ [0,1] along a Catmull-Rom polyline. */
export function along(points: readonly Pt[], u: number): {x: number; y: number; tx: number; ty: number} {
  const segments = points.length - 1;
  const s = Math.max(0, Math.min(0.999999, u)) * segments;
  const i = Math.floor(s), t = s - i;
  const at = (k: number) => points[Math.max(0, Math.min(segments, k))];
  const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
  const value = (a: number) => 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t * t * t);
  const slope = (a: number) => 0.5 * (-p0[a] + p2[a] + 2 * (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t + 3 * (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t * t);
  const tx = slope(0), ty = slope(1), length = Math.hypot(tx, ty) || 1;
  return {x: value(0), y: value(1), tx: tx / length, ty: ty / length};
}

/** Filled band of varying width following a centre line (rivers, trunks, roots, hair). */
export function ribbon(points: readonly Pt[], widths: readonly number[], samples = 40, upTo = 1): string {
  const left: Pt[] = [], right: Pt[] = [];
  for (let i = 0; i <= samples; i++) {
    const u = (i / samples) * upTo;
    const p = along(points, u);
    const w = u * (widths.length - 1), k = Math.min(widths.length - 2, Math.floor(w));
    const half = (widths[k] + (widths[k + 1] - widths[k]) * (w - k)) / 2;
    left.push([p.x - p.ty * half, p.y + p.tx * half]);
    right.push([p.x + p.ty * half, p.y - p.tx * half]);
  }
  right.reverse();
  return 'M' + [...left, ...right].map(([x, y]) => `${n(x)} ${n(y)}`).join('L') + 'Z';
}

/** Irregular organic blob used for canopies, bushes, rocks and clouds. */
export function blob(cx: number, cy: number, rx: number, ry: number, seed: number, rough = 0.14, count = 13): string {
  const points: Pt[] = Array.from({length: count}, (_, i) => {
    const a = (i / count) * TAU;
    const r = 1 - rough / 2 + hash(seed * 7 + i * 13) * rough;
    return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r];
  });
  return spline(points, true);
}

/** One pointed leaf from (x,y) with a given length, angle (radians) and width ratio. */
export function leafPath(x: number, y: number, length: number, angle: number, fat = 0.42): string {
  const c = Math.cos(angle), s = Math.sin(angle);
  const p = (a: number, b: number) => `${n(x + a * c - b * s)} ${n(y + a * s + b * c)}`;
  return `M${p(0, 0)}Q${p(length * 0.45, -length * fat)} ${p(length, 0)}Q${p(length * 0.45, length * fat)} ${p(0, 0)}Z`;
}

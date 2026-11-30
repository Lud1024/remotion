import {clamp, hash, lerp} from '../../core/util';
import {easeInOut, easeInOutSine, easeOut, fbm, springStep} from '../../core/motion';

export {clamp, hash, lerp, easeInOut, easeInOutSine, easeOut, fbm, springStep};

/** Short numeric formatter: keeps SVG strings small and rejects float noise. */
export const n = (v: number) => Math.round(v * 100) / 100;
export const TAU = Math.PI * 2;
export const smooth = (t: number) => {
  const v = clamp(t);
  return v * v * (3 - 2 * v);
};
/** 0 before `a`, 1 after `b`, eased in between. */
export const ramp = (frame: number, a: number, b: number, ease: (t: number) => number = smooth) =>
  ease((frame - a) / Math.max(1, b - a));
/** 0 → 1 → 0 window with independent fade lengths. */
export const window01 = (frame: number, a: number, b: number, fadeIn = 12, fadeOut = 12) =>
  ramp(frame, a, a + fadeIn) * (1 - ramp(frame, b - fadeOut, b));
/** One organic bump starting at `at`, lasting `length` frames. */
export const bump = (frame: number, at: number, length: number) => {
  const u = (frame - at) / length;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** 2;
};
/** Overshooting arrival (spring step response) over `length` frames. */
export const arrive = (frame: number, at: number, length: number, overshoot = 0.08) =>
  springStep((frame - at) / length, overshoot);

export type Key = readonly [frame: number, value: number];

/**
 * Keyframe track with C1 continuity (monotone cubic), so cameras and bodies never stop dead
 * at an intermediate key. Holds the first/last value outside the range.
 */
export function track(frame: number, keys: readonly Key[]): number {
  const last = keys.length - 1;
  if (frame <= keys[0][0]) return keys[0][1];
  if (frame >= keys[last][0]) return keys[last][1];
  let i = 0;
  while (frame > keys[i + 1][0]) i++;
  const slope = (k: number) => (keys[k + 1][1] - keys[k][1]) / Math.max(1e-6, keys[k + 1][0] - keys[k][0]);
  const tangent = (k: number) => {
    if (k === 0 || k === last) return 0;
    const a = slope(k - 1), b = slope(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [x0, y0] = keys[i], [x1, y1] = keys[i + 1];
  const h = x1 - x0, u = (frame - x0) / h, u2 = u * u, u3 = u2 * u;
  return (
    y0 * (2 * u3 - 3 * u2 + 1) + h * tangent(i) * (u3 - 2 * u2 + u) +
    y1 * (-2 * u3 + 3 * u2) + h * tangent(i + 1) * (u3 - u2)
  );
}

export interface Shot {
  /** Camera offset in composition pixels (positive x looks to the right). */
  x: number;
  y: number;
  zoom: number;
}

/** Transform for a parallax layer. depth 0 = infinitely far, 1 = subject plane, >1 = foreground. */
export function layer(shot: Shot, depth: number, width: number, height: number, focusY = height * 0.62) {
  const z = 1 + (shot.zoom - 1) * Math.min(1.5, depth);
  return `translate(${n(width / 2)} ${n(focusY)}) scale(${n(z * 1000) / 1000}) translate(${n(-width / 2 - shot.x * depth)} ${n(-focusY - shot.y * depth)})`;
}

/** Wind shared by every plant of a shot: slow gusts with a travelling phase. `calm` damps it. */
export const wind = (frame: number, x = 0, calm = 0) =>
  (Math.sin(frame * 0.036 - x * 0.004) * 0.65 + fbm(frame * 0.018 - x * 0.002, 5) * 0.9) * (1 - calm * 0.85);

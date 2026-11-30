import React from 'react';
import {n, TAU, hash, clamp, fbm} from '../animation/curves';
import {leafPath} from './geometry';

/** Floating pollen or fireflies. Stable ids, frame-pure drift. */
export const Motes: React.FC<{width: number; height: number; frame: number; count?: number; color?: string; opacity?: number; seed?: number; glow?: boolean; top?: number}> = ({width, height, frame, count = 36, color = '#fbeeb6', opacity = 0.6, seed = 1, glow = false, top = 0}) => (
  <g data-set="motes" opacity={opacity}>
    {Array.from({length: count}, (_, i) => {
      const x = hash(seed + i * 7) * width + fbm(frame * 0.01 + i, seed + i) * 40;
      const y = top + ((((hash(seed + i * 11) * (height - top) - frame * (0.12 + hash(i + seed) * 0.35)) % (height - top)) + (height - top)) % (height - top));
      const pulse = 0.5 + 0.5 * Math.sin(frame * (0.03 + hash(i) * 0.06) + i * 2.4);
      const r = 1 + hash(seed * 3 + i) * 2.4;
      return (
        <g key={i} transform={`translate(${n(x)} ${n(y)})`} opacity={n(0.25 + 0.75 * pulse)}>
          {glow && <circle r={n(r * 4.2)} fill={color} opacity=".16" />}
          <circle r={n(r)} fill={color} />
        </g>
      );
    })}
  </g>
);

/** Leaves detach, rock as they fall and optionally wither (colour shifts to brown). */
export const FallingLeaf: React.FC<{frame: number; from: number; length: number; x: number; y: number; drop: number; sway?: number; size?: number; wither?: boolean; color?: string}> = ({frame, from, length, x, y, drop, sway = 60, size = 26, wither = false, color = '#6f9c8a'}) => {
  const u = (frame - from) / length;
  if (u <= 0 || u > 1.35) return null;
  const k = clamp(u);
  const px = x + Math.sin(k * TAU * 1.4) * sway * (0.3 + k * 0.7);
  const py = y + drop * (k * 0.75 + k * k * 0.25) - Math.abs(Math.cos(k * TAU * 1.4)) * 10 * k;
  const angle = Math.cos(k * TAU * 1.4) * 0.75 + (k >= 1 ? 0.15 : 0);
  const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const fill = wither ? mix(color, '#7a5a3a', clamp(k * 1.35)) : color;
  return (
    <g data-set="falling-leaf" transform={`translate(${n(px)} ${n(py)}) scale(1 ${n(0.72 + 0.28 * Math.abs(Math.cos(k * 9)))})`} opacity={n(clamp(u * 8) * (1 - clamp((u - 1.1) / 0.25)))}>
      <path d={leafPath(-size / 2, 0, size, angle, wither ? 0.42 - k * 0.14 : 0.42)} fill={fill} />
      <path d={`M${n((-size / 2) * Math.cos(angle))} ${n((-size / 2) * Math.sin(angle))}L${n((size / 2) * Math.cos(angle))} ${n((size / 2) * Math.sin(angle))}`} stroke="#e9dcae" strokeWidth="1.2" opacity=".55" />
    </g>
  );
};

/** Wind-blown sand and dust band, used to motivate a transition back in time. */
export const DustSweep: React.FC<{width: number; height: number; progress: number; color?: string}> = ({width, height, progress, color = '#e6c891'}) => {
  if (progress <= 0 || progress >= 1) return null;
  const strength = Math.sin(Math.PI * progress);
  return (
    <g data-set="dust-sweep">
      {Array.from({length: 150}, (_, i) => {
        const lag = hash(i + 2) * 0.55;
        const k = clamp((progress - lag * 0.6) / 0.62);
        if (k <= 0 || k >= 1) return null;
        const x = width * 1.18 - k * width * (1.35 + hash(i + 9) * 0.25);
        const y = hash(i + 31) * height + Math.sin(k * 6 + i) * 42;
        return <path key={i} d={`M${n(x)} ${n(y)}l${n(24 + hash(i) * 70)} ${n((hash(i + 4) - 0.5) * 16)}`} stroke={color} strokeWidth={n(1.5 + hash(i + 77) * 5)} strokeLinecap="round" opacity={n(Math.sin(Math.PI * k) * strength * (0.3 + hash(i + 5) * 0.6))} />;
      })}
    </g>
  );
};

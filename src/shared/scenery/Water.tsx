import React from 'react';
import {n, hash} from '../animation/curves';
import {along, ribbon, spline, type Pt} from './geometry';

export interface RiverProps {
  uid: string;
  id: string;
  points: Pt[];
  widths: number[];
  frame: number;
  /** 0..1 portion already filled, used to draw a river progressively. */
  reveal?: number;
  colors?: [string, string, string];
  bank?: string;
  glint?: string;
  speed?: number;
}

/** Flowing water: bank, depth gradient, current lines travelling downstream and sun glints. */
export const River: React.FC<RiverProps> = ({uid, id, points, widths, frame, reveal = 1, colors = ['#9fdcd2', '#3f96a2', '#1d5d76'], bank = '#31564a', glint = '#eafff4', speed = 1}) => {
  if (reveal <= 0.002) return null;
  const grad = `${uid}-river-${id}`;
  const shape = ribbon(points, widths, 60, reveal);
  const first = points[0], last = points[points.length - 1];
  const lane = (offset: number): string => {
    const line: Pt[] = [];
    for (let i = 0; i <= 28; i++) {
      const u = (i / 28) * reveal;
      const p = along(points, u);
      const w = u * (widths.length - 1), k = Math.min(widths.length - 2, Math.floor(w));
      const width = widths[k] + (widths[k + 1] - widths[k]) * (w - k);
      const shift = offset * width + Math.sin(u * 19 + offset * 11) * width * 0.045;
      line.push([p.x - p.ty * shift, p.y + p.tx * shift]);
    }
    return spline(line);
  };
  return (
    <g data-set="river">
      <defs>
        <linearGradient id={grad} gradientUnits="userSpaceOnUse" x1={first[0]} y1={first[1]} x2={last[0]} y2={last[1]}>
          <stop offset="0" stopColor={colors[0]} />
          <stop offset=".45" stopColor={colors[1]} />
          <stop offset="1" stopColor={colors[2]} />
        </linearGradient>
      </defs>
      <path d={ribbon(points, widths.map((w) => w * 1.22 + 8), 60, reveal)} fill={bank} opacity=".85" />
      <path d={shape} fill={`url(#${grad})`} />
      <g fill="none" strokeLinecap="round">
        {[-0.29, -0.1, 0.12, 0.31].map((offset, i) => (
          <path
            key={offset} d={lane(offset)} stroke={glint} strokeWidth={i % 2 ? 2.4 : 1.5} opacity={i % 2 ? 0.34 : 0.24}
            strokeDasharray={i % 2 ? '34 62' : '18 47'} strokeDashoffset={n(-frame * speed * (1.5 + i * 0.28) - i * 23)}
          />
        ))}
      </g>
      {Array.from({length: 16}, (_, i) => {
        const u = ((hash(i * 7 + id.length) + frame * speed * (0.0012 + hash(i) * 0.0012)) % 1) * reveal;
        const p = along(points, u);
        const w = widths[Math.min(widths.length - 1, Math.round(u * (widths.length - 1)))];
        const off = (hash(i * 3 + 5) - 0.5) * w * 0.65;
        const shine = Math.max(0, Math.sin(frame * 0.16 + i * 2.7));
        return <ellipse key={i} cx={n(p.x - p.ty * off)} cy={n(p.y + p.tx * off)} rx={n(2 + shine * 4)} ry={n(0.8 + shine)} fill={glint} opacity={n(shine * 0.75)} />;
      })}
    </g>
  );
};

/** Still water seen at a low angle, with reflections that breathe. */
export const Lake: React.FC<{uid: string; width: number; top: number; bottom: number; frame: number; colors: [string, string]; reflection?: {x: number; color: string; strength: number}; ripple?: number}> = ({uid, width, top, bottom, frame, colors, reflection, ripple = 1}) => (
  <g data-set="lake">
    <defs>
      <linearGradient id={`${uid}-lake`} x1="0" y1={top} x2="0" y2={bottom} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={colors[0]} />
        <stop offset="1" stopColor={colors[1]} />
      </linearGradient>
    </defs>
    <rect x={-width * 0.4} y={top} width={width * 1.8} height={bottom - top} fill={`url(#${uid}-lake)`} />
    <path d={`M${-width * 0.4} ${top}H${width * 1.4}`} stroke="#dff2e4" strokeWidth="2.4" opacity=".4" />
    {reflection &&
      Array.from({length: 22}, (_, i) => {
        const u = i / 21;
        const y = top + 8 + u * u * (bottom - top - 16);
        const half = (16 + u * 78) * (0.6 + 0.4 * Math.sin(frame * 0.06 * ripple + i * 1.9));
        return <path key={i} d={`M${n(reflection.x - half + Math.sin(frame * 0.04 + i) * 8)} ${n(y)}h${n(half * 2)}`} stroke={reflection.color} strokeWidth={n(2 + u * 3)} strokeLinecap="round" opacity={n(reflection.strength * (1 - u * 0.6))} />;
      })}
    {Array.from({length: 24}, (_, i) => {
      const u = hash(i + 61);
      const y = top + 10 + u * (bottom - top - 20);
      const x = ((hash(i + 12) * width * 1.4 + frame * (0.18 + u * 0.5) * ripple) % (width * 1.4)) - width * 0.2;
      return <path key={i} d={`M${n(x)} ${n(y)}q${n(20 + u * 30)} ${n(Math.sin(frame * 0.07 + i) * 3)} ${n(46 + u * 70)} 0`} stroke="#c9eee2" strokeWidth={n(0.9 + u * 1.6)} fill="none" opacity={n(0.13 + 0.16 * (0.5 + 0.5 * Math.sin(frame * 0.05 + i * 2)))} />;
    })}
  </g>
);

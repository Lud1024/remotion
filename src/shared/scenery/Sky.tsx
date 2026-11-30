import React from 'react';
import {n, TAU, hash, fbm} from '../animation/curves';
import {blob, spline, type Pt} from './geometry';

export interface SkyProps {
  uid: string;
  width: number;
  height: number;
  frame: number;
  stops: [string, string, string];
  sun?: {x: number; y: number; r: number; color: string; opacity?: number; disc?: boolean};
  rays?: number;
  stars?: number;
  clouds?: {y: number; opacity: number; color?: string; count?: number};
}

export const Sky: React.FC<SkyProps> = ({uid, width, height, frame, stops, sun, rays = 0, stars = 0, clouds}) => (
  <g data-set="sky">
    <defs>
      <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={stops[0]} />
        <stop offset=".52" stopColor={stops[1]} />
        <stop offset="1" stopColor={stops[2]} />
      </linearGradient>
      {sun && (
        <radialGradient id={`${uid}-sun`}>
          <stop offset="0" stopColor={sun.color} stopOpacity="1" />
          <stop offset=".18" stopColor={sun.color} stopOpacity=".62" />
          <stop offset=".52" stopColor={sun.color} stopOpacity=".2" />
          <stop offset="1" stopColor={sun.color} stopOpacity="0" />
        </radialGradient>
      )}
    </defs>
    <rect x={-width * 0.5} y={-height * 0.5} width={width * 2} height={height * 2} fill={`url(#${uid}-sky)`} />
    {stars > 0 &&
      Array.from({length: 90}, (_, i) => (
        <circle
          key={i} cx={n(hash(i + 3) * width * 1.2 - width * 0.1)} cy={n(hash(i + 91) * height * 0.62)}
          r={n(0.8 + hash(i + 7) * 1.9)} fill="#e8f0ee"
          opacity={n(stars * (0.25 + 0.45 * hash(i + 5)) * (0.75 + 0.25 * Math.sin(frame * 0.05 + i * 2.3)))}
        />
      ))}
    {sun && (
      <g opacity={sun.opacity ?? 1}>
        <circle cx={n(sun.x)} cy={n(sun.y)} r={n(sun.r * (1 + 0.012 * Math.sin(frame * 0.03)))} fill={`url(#${uid}-sun)`} />
        {sun.disc && (
          <>
            <circle cx={n(sun.x)} cy={n(sun.y)} r={n(sun.r * 0.12)} fill={sun.color} opacity=".32" />
            <circle cx={n(sun.x)} cy={n(sun.y)} r={n(sun.r * 0.085)} fill={sun.color} opacity=".55" />
            <circle cx={n(sun.x)} cy={n(sun.y)} r={n(sun.r * 0.062)} fill="#fffaf0" />
          </>
        )}
      </g>
    )}
    {sun && rays > 0 && (
      <g opacity={rays} transform={`translate(${n(sun.x)} ${n(sun.y)})`}>
        {Array.from({length: 9}, (_, i) => {
          const a = 0.35 + i * 0.29 + Math.sin(frame * 0.008 + i * 1.7) * 0.025;
          const spread = 0.022 + hash(i + 40) * 0.035;
          const far = Math.max(width, height) * 1.3;
          return (
            <path
              key={i}
              d={`M0 0L${n(Math.cos(a - spread) * far)} ${n(Math.sin(a - spread) * far)}L${n(Math.cos(a + spread) * far)} ${n(Math.sin(a + spread) * far)}Z`}
              fill={sun.color} opacity={n(0.05 + 0.04 * (0.5 + 0.5 * fbm(frame * 0.012 + i, i)))}
            />
          );
        })}
      </g>
    )}
    {clouds &&
      Array.from({length: clouds.count ?? 6}, (_, i) => {
        const span = width * 1.4;
        const x = ((hash(i + 17) * span + frame * (0.12 + hash(i + 2) * 0.2)) % span) - width * 0.2;
        const y = clouds.y + (hash(i + 33) - 0.5) * height * 0.14;
        const rx = width * (0.07 + hash(i + 51) * 0.09);
        return (
          <g key={i} opacity={clouds.opacity * (0.55 + hash(i + 8) * 0.45)} fill={clouds.color ?? '#f6ead2'}>
            <path d={blob(x, y, rx, rx * 0.13, i + 4, 0.3)} />
            <path d={blob(x + rx * 0.28, y - rx * 0.06, rx * 0.5, rx * 0.13, i + 9, 0.25)} opacity=".8" />
          </g>
        );
      })}
  </g>
);

/** Mountain or forest ridge: a seeded silhouette with a vertical atmospheric gradient. */
export const Ridge: React.FC<{
  uid: string;
  width: number;
  height: number;
  base: number;
  amplitude: number;
  seed: number;
  top: string;
  bottom: string;
  steps?: number;
  rim?: string;
}> = ({uid, width, height, base, amplitude, seed, top, bottom, steps = 11, rim}) => {
  const id = `${uid}-ridge-${seed}`;
  const from = -width * 0.35, span = width * 1.7;
  const points: Pt[] = Array.from({length: steps + 1}, (_, i) => [
    from + (span * i) / steps,
    base - amplitude * (0.18 + 0.82 * hash(seed * 31 + i * 7)) * (0.72 + 0.28 * Math.sin((i / steps) * TAU * 1.4 + seed)),
  ]);
  const crest = spline(points);
  return (
    <g data-set="ridge">
      <defs>
        <linearGradient id={id} x1="0" y1={base - amplitude} x2="0" y2={base + amplitude * 0.9} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <path d={`${crest}L${n(from + span)} ${n(height * 1.5)}L${n(from)} ${n(height * 1.5)}Z`} fill={`url(#${id})`} />
      {rim && <path d={crest} fill="none" stroke={rim} strokeWidth="2.5" opacity=".35" />}
    </g>
  );
};

/** Soft horizontal haze that separates depth planes. */
export const Mist: React.FC<{uid: string; width: number; y: number; thickness: number; color: string; opacity: number; frame: number; seed?: number}> = ({uid, width, y, thickness, color, opacity, frame, seed = 1}) => (
  <g data-set="mist" opacity={opacity}>
    <defs>
      <radialGradient id={`${uid}-mist-${seed}`}>
        <stop offset="0" stopColor={color} stopOpacity=".9" />
        <stop offset=".6" stopColor={color} stopOpacity=".34" />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
    </defs>
    {Array.from({length: 7}, (_, i) => (
      <ellipse
        key={i}
        cx={n(((i + hash(seed + i)) / 6) * width + Math.sin(frame * 0.011 + i * 1.9 + seed) * width * 0.035)}
        cy={n(y + Math.sin(frame * 0.017 + i + seed * 2) * thickness * 0.16 + (hash(seed * 3 + i) - 0.5) * thickness * 0.5)}
        rx={n(width * (0.14 + hash(seed + i * 5) * 0.1))}
        ry={n(thickness * (0.38 + hash(seed + i * 9) * 0.35))}
        fill={`url(#${uid}-mist-${seed})`}
      />
    ))}
  </g>
);

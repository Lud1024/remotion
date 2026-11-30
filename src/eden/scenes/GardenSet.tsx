import React from 'react';
import {layer, n, hash, clamp, type Shot} from '../../shared/animation/curves';
import {Sky, Ridge, Mist} from '../../shared/scenery/Sky';
import {Tree, Palm, Bush, Grass, Flowers, Rock, BroadLeaves, Fern, GREENS, type Tones} from '../../shared/scenery/Plants';
import {River} from '../../shared/scenery/Water';
import {Motes} from '../../shared/scenery/Particles';
import {FlyingBird, Butterfly, BIRDS} from '../../shared/characters/Animals';
import {blob, spline, type Pt} from '../../shared/scenery/geometry';

/** Time-of-day palettes of the garden. The brand blue and leaf green anchor the dark ones. */
export interface Light {
  sky: [string, string, string];
  sun: string;
  far: [string, string];
  mid: [string, string];
  woods: [string, string];
  ground: [string, string, string];
  tones: Tones;
  grass: [string, string];
  mist: string;
  rim: string;
  water: [string, string, string];
}

export const LIGHTS: Record<'day' | 'morning' | 'golden' | 'dusk' | 'night' | 'mystery', Light> = {
  day: {sky: ['#2c7187', '#8fc0b0', '#f6dda4'], sun: '#fff0bd', far: ['#7fa8a8', '#a9c3ad'], mid: ['#4c8273', '#7ea585'], woods: ['#2d5d50', '#4f7f5f'], ground: ['#9dbb6c', '#5d8c55', '#27523f'], tones: GREENS.meadow, grass: ['#3c6d47', '#9fbe6e'], mist: '#f3efd2', rim: '#ffeab0', water: ['#c4ece0', '#4ea5ad', '#1d6078']},
  morning: {sky: ['#3d7d9c', '#a9d0c3', '#fde8ba'], sun: '#fff4cc', far: ['#8db3bb', '#c3d3c2'], mid: ['#5f9188', '#93b596'], woods: ['#366a5c', '#61906c'], ground: ['#abc577', '#689558', '#2d5a43'], tones: GREENS.meadow, grass: ['#417349', '#b3cd78'], mist: '#fdf6de', rim: '#fff0c4', water: ['#d6f4e8', '#5cb1b6', '#24697e']},
  golden: {sky: ['#35597c', '#c19a82', '#ffd690'], sun: '#ffdf9a', far: ['#8f8a96', '#d0ad88'], mid: ['#5c7266', '#a89a6c'], woods: ['#33564a', '#6f7a4e'], ground: ['#b3ad62', '#6b7f47', '#27493a'], tones: GREENS.dawn, grass: ['#47603c', '#c9b869'], mist: '#ffe2b0', rim: '#ffd382', water: ['#cfc9a2', '#6f9896', '#2a5267']},
  dusk: {sky: ['#141f40', '#5d4c6e', '#e9a072'], sun: '#ffbd85', far: ['#4d4b72', '#9c7586'], mid: ['#2d4457', '#5d6468'], woods: ['#17333c', '#38504a'], ground: ['#6a7658', '#33524a', '#0f2a31'], tones: GREENS.dusk, grass: ['#1f3c37', '#7d8660'], mist: '#c99a9a', rim: '#ffb284', water: ['#f0b28c', '#4c5f80', '#162c47']},
  night: {sky: ['#030a17', '#0d2140', '#24476a'], sun: '#cfe2ff', far: ['#152c48', '#22405c'], mid: ['#0f2838', '#1b3d49'], woods: ['#081d29', '#123038'], ground: ['#1f4348', '#122e37', '#061722'], tones: GREENS.night, grass: ['#0b2429', '#2f5a56'], mist: '#6f93b4', rim: '#a9ccff', water: ['#8fb6da', '#1f4566', '#0a1c33']},
  mystery: {sky: ['#07101c', '#0f2538', '#2b4a52'], sun: '#f4d79a', far: ['#122b3c', '#23444d'], mid: ['#0d2730', '#1c4040'], woods: ['#071c23', '#133131'], ground: ['#1d4038', '#112c2c', '#06151b'], tones: GREENS.night, grass: ['#0a2123', '#2c5143'], mist: '#7fa8a6', rim: '#f4c66f', water: ['#8fc4c0', '#1c4c5c', '#091f2f']},
};

export interface GardenProps {
  uid: string;
  f: number;
  W: number;
  H: number;
  shot: Shot;
  light: keyof typeof LIGHTS;
  horizon: number;
  sunAt?: {x: number; y: number; r?: number; disc?: boolean; opacity?: number};
  rays?: number;
  stars?: number;
  /** 0..1 how far the planted grove has grown (used by «Hizo crecer árboles»). */
  grove?: number;
  groveFruit?: number;
  river?: boolean;
  birds?: number;
  butterflies?: number;
  calm?: number;
  /** Trees of the middle distance; false leaves the centre completely open. */
  woods?: boolean;
  middle?: React.ReactNode;
  children?: React.ReactNode;
  front?: React.ReactNode;
  foreground?: boolean;
}

/** Full immersive garden with parallax layers. No floating platform: the land leaves every edge. */
export const Garden: React.FC<GardenProps> = ({uid, f, W, H, shot, light, horizon, sunAt, rays = 0, stars = 0, grove = 1, groveFruit = 1, river = true, birds = 0, butterflies = 0, calm = 0, woods = true, middle, children, front, foreground = true}) => {
  const p = LIGHTS[light];
  const vertical = H > W;
  const T = (depth: number) => layer(shot, depth, W, H, horizon + H * 0.08);
  const sun = sunAt ?? {x: W * 0.8, y: horizon - H * 0.13};
  const unit = vertical ? 0.82 : 1;
  const stream: Pt[] = [[W * 0.6, horizon + H * 0.058], [W * 0.565, horizon + H * 0.085], [W * 0.66, horizon + H * 0.13], [W * (vertical ? 0.6 : 0.585), horizon + H * 0.26], [W * (vertical ? 0.72 : 0.66), H * 1.08]];
  const hill = (base: number, amp: number, seed: number) => {
    const points: Pt[] = Array.from({length: 9}, (_, i) => [-W * 0.35 + (W * 1.7 * i) / 8, base + (hash(seed + i * 3) - 0.5) * amp]);
    return `${spline(points)}L${n(W * 1.35)} ${n(H * 1.5)}L${n(-W * 0.35)} ${n(H * 1.5)}Z`;
  };
  return (
    <g data-set="eden-garden" data-light={light}>
      <defs>
        <linearGradient id={`${uid}-ground`} gradientUnits="userSpaceOnUse" x1="0" y1={horizon} x2="0" y2={H}>
          <stop offset="0" stopColor={p.ground[0]} />
          <stop offset=".38" stopColor={p.ground[1]} />
          <stop offset="1" stopColor={p.ground[2]} />
        </linearGradient>
      </defs>
      <g transform={T(0.08)}>
        <Sky uid={uid} width={W} height={H} frame={f} stops={p.sky} sun={{x: sun.x, y: sun.y, r: sun.r ?? Math.min(W, H) * 0.46, color: p.sun, disc: sun.disc, opacity: sun.opacity}} rays={rays} stars={stars} clouds={{y: horizon - H * 0.28, opacity: light === 'night' || light === 'mystery' ? 0.07 : 0.2, color: p.mist}} />
      </g>
      <g transform={T(0.18)}>
        <Ridge uid={uid} width={W} height={H} base={horizon - H * 0.025} amplitude={H * 0.2} seed={3} top={p.far[0]} bottom={p.far[1]} rim={p.rim} />
        <Mist uid={uid} width={W} y={horizon - H * 0.02} thickness={H * 0.1} color={p.mist} opacity={0.5} frame={f} seed={2} />
      </g>
      <g transform={T(0.32)}>
        <Ridge uid={uid} width={W} height={H} base={horizon + H * 0.008} amplitude={H * 0.115} seed={8} top={p.mid[0]} bottom={p.mid[1]} steps={15} />
      </g>
      <g transform={T(0.46)}>
        {/* distant forest: overlapping crowns hug the horizon */}
        {Array.from({length: 40}, (_, i) => {
          const x = -W * 0.2 + (W * 1.4 * i) / 39 + (hash(i + 5) - 0.5) * 40;
          const gap = river ? clamp(1 - Math.abs(x - W * 0.62) / (W * 0.07)) : 0;
          const r = H * (0.018 + hash(i + 12) * 0.022) * (1 - gap * 0.8);
          return <path key={i} d={blob(x, horizon + H * 0.012 - r * 0.7 + hash(i + 3) * 8, r * 1.05, r * 1.2, i + 20, 0.28, 11)} fill={p.woods[i % 2]} />;
        })}
        <Mist uid={uid} width={W} y={horizon + H * 0.02} thickness={H * 0.06} color={p.mist} opacity={0.34} frame={f} seed={5} />
      </g>
      <g transform={T(0.72)}>
        <path d={hill(horizon + H * 0.03, H * 0.035, 31)} fill={p.ground[1]} />
        <path d={hill(horizon + H * 0.036, H * 0.035, 31)} fill={`url(#${uid}-ground)`} />
        {river && (
          <>
            <River uid={uid} id="eden" points={stream} widths={[4, 30, 64, vertical ? 118 : 126, vertical ? 230 : 280]} frame={f} colors={p.water} bank={p.woods[0]} />
            {/* the spring: rocks and reeds hide where the water comes out of the ground */}
            <Rock x={stream[0][0] - 26} y={stream[0][1] + 2} rx={30} ry={14} seed={91} color="#55604f" light="#c7ccae" />
            <Rock x={stream[0][0] + 24} y={stream[0][1] + 1} rx={24} ry={12} seed={93} color="#5d6856" light="#c7ccae" />
            <Grass x={stream[0][0]} y={stream[0][1] + 6} height={22} spread={70} blades={12} frame={f} seed={95} color={p.grass[0]} light={p.grass[1]} calm={calm} />
          </>
        )}
        {woods &&
          [
            {x: 0.045, y: 0.07, s: 0.62, seed: 4, shape: 'tall' as const},
            {x: 0.135, y: 0.045, s: 0.46, seed: 6, shape: 'round' as const},
            {x: 0.27, y: 0.035, s: 0.38, seed: 9, shape: 'round' as const},
            {x: 0.37, y: 0.028, s: 0.3, seed: 12, shape: 'wide' as const},
            {x: 0.75, y: 0.035, s: 0.4, seed: 15, shape: 'round' as const},
            {x: 0.87, y: 0.052, s: 0.52, seed: 18, shape: 'tall' as const},
            {x: 0.965, y: 0.075, s: 0.66, seed: 21, shape: 'wide' as const},
          ].map((t, i) => {
            const g = clamp(grove * 1.55 - hash(i + 71) * 0.55);
            return <Tree key={t.seed} x={W * t.x} y={horizon + H * t.y} size={t.s * unit} frame={f} seed={t.seed} shape={t.shape} tones={p.tones} growth={g} fruit={i % 3 === 0 ? '#e9a94e' : i % 3 === 1 ? '#f1cf6a' : '#d9805c'} fruitGrowth={clamp(groveFruit * 1.3 - i * 0.05)} calm={calm} />;
          })}
        {woods && <Palm x={W * 0.2} y={horizon + H * 0.055} size={0.58 * unit} frame={f} seed={8} tones={p.tones} growth={clamp(grove * 1.4 - 0.3)} />}
        {woods && <Palm x={W * 0.93} y={horizon + H * 0.04} size={0.46 * unit} frame={f} seed={3} tones={p.tones} growth={clamp(grove * 1.4 - 0.2)} />}
      </g>
      <g transform={T(1)}>
        <path d={hill(horizon + H * 0.14, H * 0.03, 57)} fill={p.ground[2]} opacity=".26" />
        {middle}
        {Array.from({length: 16}, (_, i) => {
          const x = W * (hash(i + 40) * 1.2 - 0.1);
          const depth = hash(i + 80);
          const y = horizon + H * (0.09 + depth * 0.22);
          if (river && Math.abs(x - W * 0.62) < W * 0.12) return null;
          return <Grass key={i} x={x} y={y} height={(18 + depth * 34) * unit} spread={50 + depth * 60} blades={14} frame={f} seed={i + 3} color={p.grass[0]} light={p.grass[1]} calm={calm} />;
        })}
        <Bush x={W * 0.075} y={horizon + H * 0.15} size={0.9 * unit} frame={f} seed={5} tones={p.tones} flower={light === 'night' ? undefined : '#f1cfd6'} />
        <Bush x={W * 0.93} y={horizon + H * 0.16} size={1.05 * unit} frame={f} seed={9} tones={p.tones} flower={light === 'night' ? undefined : '#ffe2a8'} />
        <Rock x={W * 0.485} y={horizon + H * 0.225} rx={44} ry={24} seed={4} />
        <Rock x={W * 0.74} y={horizon + H * 0.2} rx={32} ry={18} seed={11} />
        {light !== 'night' && light !== 'mystery' && (
          <>
            <Flowers x={W * 0.03} y={horizon + H * 0.19} width={W * 0.36} depth={H * 0.12} count={30} frame={f} seed={7} />
            <Flowers x={W * 0.72} y={horizon + H * 0.21} width={W * 0.27} depth={H * 0.11} count={22} frame={f} seed={13} />
          </>
        )}
        {children}
      </g>
      {birds > 0 && (
        <g transform={T(0.55)} opacity={n(birds)}>
          {Array.from({length: 6}, (_, i) => {
            const span = W * 1.5;
            const x = ((hash(i + 3) * span + f * (1.5 + hash(i) * 1.4)) % span) - W * 0.25;
            const y = horizon - H * (0.14 + hash(i + 9) * 0.2) + Math.sin(f * 0.04 + i) * 12;
            return <FlyingBird key={i} x={x} y={y} scale={(0.42 + hash(i + 5) * 0.3) * unit} frame={f + i * 7} seed={i + 2} colors={i % 3 === 0 ? BIRDS.blue : i % 3 === 1 ? BIRDS.dove : BIRDS.gold} bank={-4} />;
          })}
        </g>
      )}
      <g transform={T(1.08)}>
        {butterflies > 0 && (
          <g opacity={n(butterflies)}>
            <Butterfly x={W * 0.31} y={horizon + H * 0.1} frame={f} seed={2} scale={0.9} />
            <Butterfly x={W * 0.71} y={horizon + H * 0.04} frame={f} seed={7} color="#d9c2f0" scale={0.75} />
            <Butterfly x={W * 0.83} y={horizon + H * 0.16} frame={f} seed={11} color="#f2e6c9" scale={0.85} />
          </g>
        )}
        {front}
      </g>
      {foreground && (
        <g transform={T(1.38)}>
          <BroadLeaves x={-W * 0.015} y={H * 1.07} size={vertical ? 1.35 : 1.7} frame={f} seed={2} tones={light === 'night' || light === 'mystery' ? GREENS.night : GREENS.deep} spread={2.1} />
          <BroadLeaves x={W * 1.02} y={H * 1.07} size={vertical ? 1.3 : 1.65} frame={f} seed={12} tones={light === 'night' || light === 'mystery' ? GREENS.night : GREENS.deep} spread={2.2} />
          <Fern x={W * (vertical ? 0.18 : 0.12)} y={H * 1.035} size={vertical ? 1 : 1.15} frame={f} seed={4} tones={p.tones} />
          <Fern x={W * (vertical ? 0.86 : 0.9)} y={H * 1.04} size={vertical ? 0.95 : 1.2} frame={f} seed={9} tones={p.tones} />
        </g>
      )}
      <Motes width={W} height={H} frame={f} count={light === 'night' || light === 'mystery' ? 40 : 30} color={light === 'night' || light === 'mystery' ? '#f6e39a' : '#fff6cf'} opacity={light === 'night' || light === 'mystery' ? 0.85 : 0.5} glow={light === 'night' || light === 'mystery' || light === 'dusk'} seed={4} top={H * 0.12} />
    </g>
  );
};

/** Colour grade laid over a set (cooling, darkening) without redrawing it. */
export const Grade: React.FC<{W: number; H: number; color: string; amount: number}> = ({W, H, color, amount}) =>
  amount > 0.002 ? <rect x={-W * 0.5} y={-H * 0.5} width={W * 2} height={H * 2} fill={color} opacity={n(amount)} /> : null;

/** Soft spotlight that closes the picture around a point. */
export const Focus: React.FC<{uid: string; W: number; H: number; x: number; y: number; radius: number; amount: number; color?: string}> = ({uid, W, H, x, y, radius, amount, color = '#030b17'}) =>
  amount > 0.002 ? (
    <g>
      <defs>
        <radialGradient id={`${uid}-focus`} gradientUnits="userSpaceOnUse" cx={n(x)} cy={n(y)} r={n(radius)}>
          <stop offset=".34" stopColor={color} stopOpacity="0" />
          <stop offset="1" stopColor={color} stopOpacity="1" />
        </radialGradient>
      </defs>
      {/* oversized: the spotlight often lives inside a panning camera and must never show an edge */}
      <rect x={-W} y={-H} width={W * 3} height={H * 3} fill={`url(#${uid}-focus)`} opacity={n(amount)} />
    </g>
  ) : null;

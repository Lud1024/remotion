import React from 'react';
import {n, TAU, hash, clamp, fbm, bump, wind} from '../animation/curves';
import {footAt, LEG_OFFSET, walkAmount, walkProgress, type Leg, type WalkPlan} from './gait';
import {solve, type V} from './humanRig';
import {blob, leafPath, ribbon, spline, type Pt} from '../scenery/geometry';
import {capsule} from './Human';

export type Species = 'deer' | 'sheep' | 'lion' | 'elephant' | 'fox';

interface Anatomy {
  length: number;
  girth: number;
  hip: number;
  leg: [number, number, number];
  neck: {length: number; angle: number; from: number; to: number};
  coat: string;
  shade: string;
  far: string;
  light: string;
  belly: string;
  hoof: string;
  line: string;
  stride: number;
}

export const ANATOMY: Record<Species, Anatomy> = {
  deer: {length: 150, girth: 38, hip: 116, leg: [17, 8.5, 5.5], neck: {length: 78, angle: 57, from: 34, to: 19}, coat: '#bb8a5c', shade: '#8f6542', far: '#77553a', light: '#e4bd8e', belly: '#ecd6b4', hoof: '#3f332c', line: '#6f4d34', stride: 96},
  sheep: {length: 104, girth: 43, hip: 74, leg: [12, 8, 6], neck: {length: 36, angle: 38, from: 40, to: 27}, coat: '#e9e0cc', shade: '#c3b69e', far: '#4f473f', light: '#fbf5e4', belly: '#d8cdb6', hoof: '#312b27', line: '#a8987f', stride: 62},
  lion: {length: 168, girth: 42, hip: 90, leg: [25, 14, 11], neck: {length: 48, angle: 34, from: 54, to: 40}, coat: '#d9a55e', shade: '#ac7c40', far: '#916a39', light: '#f2c987', belly: '#f0d6a6', hoof: '#ac7c40', line: '#8e6232', stride: 98},
  elephant: {length: 214, girth: 84, hip: 150, leg: [46, 34, 31], neck: {length: 50, angle: 22, from: 92, to: 76}, coat: '#8e97a0', shade: '#69737f', far: '#59636f', light: '#bac2c4', belly: '#a4abb0', hoof: '#c8c2b2', line: '#56606b', stride: 112},
  fox: {length: 100, girth: 25, hip: 58, leg: [13, 6.5, 5], neck: {length: 34, angle: 42, from: 26, to: 17}, coat: '#c9733c', shade: '#9d552d', far: '#7f4627', light: '#eca565', belly: '#f4e3c7', hoof: '#3a2c27', line: '#7e4425', stride: 60},
};

export interface QuadrupedProps {
  species: Species;
  x: number;
  y: number;
  scale: number;
  frame: number;
  seed: number;
  facing?: 1 | -1;
  walk?: WalkPlan;
  /** 0 head up … 1 grazing at ground level. */
  graze?: number;
  /** Head turned up (+) or down (−) in degrees, to look at something. */
  look?: number;
  tint?: {color: string; amount: number};
  opacity?: number;
}

const blinkAt = (frame: number, seed: number) => {
  const period = 96 + Math.floor(hash(seed + 5) * 70);
  const phase = (frame + seed * 41) % period;
  return phase < 7 ? Math.sin((phase / 7) * Math.PI) : 0;
};

const Eye: React.FC<{x: number; y: number; r: number; blink: number; line: string}> = ({x, y, r, blink, line}) => (
  <g data-part="eye">
    <ellipse cx={x} cy={y} rx={r} ry={n(r * 1.08 * (1 - blink * 0.92))} fill="#2a211d" />
    {blink < 0.5 && <circle cx={x + r * 0.34} cy={y - r * 0.4} r={r * 0.32} fill="#fff8e6" />}
    <path d={`M${n(x - r * 1.25)} ${n(y - r * 0.9)}Q${x} ${n(y - r * 1.9)} ${n(x + r * 1.25)} ${n(y - r * 0.8)}`} stroke={line} strokeWidth={n(r * 0.38)} fill="none" strokeLinecap="round" />
  </g>
);

function Head({species, a, frame, seed}: {species: Species; a: Anatomy; frame: number; seed: number}) {
  const blink = blinkAt(frame, seed);
  const twitch = bump((frame + seed * 53) % 131, 20, 14) * 13;
  if (species === 'deer')
    return (
      <g data-part="head">
        <g stroke="#cbb28c" strokeWidth="4.5" fill="none" strokeLinecap="round">
          <path d="M0 -18Q-10 -42 -2 -62Q4 -72 18 -80M-7 -40Q-20 -46 -28 -60M-2 -58Q-8 -70 -6 -84" />
          <path d="M14 -19Q18 -44 34 -56Q44 -62 52 -74M24 -43Q38 -42 48 -50M33 -55Q32 -68 38 -80" opacity=".75" />
        </g>
        <path d={leafPath(-4, -13, 32, -2.45 - twitch * 0.02, 0.34)} fill={a.shade} />
        <path d={leafPath(-5, -14, 22, -2.45 - twitch * 0.02, 0.2)} fill={a.belly} />
        <path d="M-12 -4C-10 -20 12 -24 24 -13C34 -4 48 0 56 8C60 16 50 22 38 19C24 17 14 18 4 15C-10 12 -14 6 -12 -4Z" fill={a.coat} stroke={a.line} strokeWidth="1.5" />
        <path d="M28 8C40 5 54 9 55 15C48 22 36 19 24 16Z" fill={a.belly} />
        <ellipse cx="54" cy="9" rx="5" ry="4" fill="#3a2a22" />
        <path d={leafPath(6, -15, 31, -1.15 + twitch * 0.025, 0.34)} fill={a.coat} />
        <path d={leafPath(8, -17, 20, -1.15 + twitch * 0.025, 0.18)} fill="#efd3ad" />
        <Eye x={18} y={-4} r={4.6} blink={blink} line={a.line} />
        <path d="M-4 -12Q10 -20 20 -14" stroke={a.light} strokeWidth="3" fill="none" opacity=".6" strokeLinecap="round" />
      </g>
    );
  if (species === 'sheep')
    return (
      <g data-part="head">
        <path d={leafPath(-4, -6, 30, 2.75 + twitch * 0.02, 0.32)} fill="#463e37" />
        <path d="M-10 -8C-6 -24 20 -22 28 -6C36 6 44 12 40 20C34 30 18 26 10 20C-2 14 -14 4 -10 -8Z" fill="#5a5047" stroke="#3b342f" strokeWidth="1.5" />
        <path d="M26 17Q34 22 40 17M36 11l3 3" stroke="#c9a99a" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d={blob(2, -17, 20, 13, seed + 3, 0.34, 11)} fill={a.coat} />
        <path d={leafPath(0, -8, 31, 2.35 - twitch * 0.03, 0.34)} fill="#6a5e53" />
        <Eye x={17} y={-1} r={4.2} blink={blink} line="#2f2824" />
      </g>
    );
  if (species === 'lion') {
    const breeze = wind(frame + seed, 0) * 2;
    return (
      <g data-part="head">
        <g transform={`rotate(${n(breeze)})`}>
          <path d={blob(2, 0, 62, 66, seed + 1, 0.26, 19)} fill="#8c5427" />
          <path d={blob(8, 2, 50, 54, seed + 7, 0.22, 17)} fill="#b0712f" />
          <path d="M-44 -22Q-30 -52 4 -56M-50 14Q-46 40 -22 52M-6 56Q14 62 32 52" stroke="#d99a4c" strokeWidth="4" fill="none" opacity=".55" strokeLinecap="round" />
        </g>
        {[-8, 34].map((ex, i) => (
          <g key={ex} transform={`rotate(${n(i ? twitch : -twitch * 0.6)} ${ex} -32)`}>
            <circle cx={ex} cy="-34" r="12" fill={a.coat} />
            <circle cx={ex} cy="-33" r="6" fill="#9c6a3c" />
          </g>
        ))}
        <path d="M-12 -8C-12 -30 12 -38 32 -28C48 -20 48 2 46 14C42 32 24 36 10 32C-8 28 -14 10 -12 -8Z" fill={a.coat} />
        <path d="M14 8C20 -2 40 -2 50 8C54 20 44 28 32 26C20 28 10 20 14 8Z" fill={a.belly} />
        <path d="M27 3Q34 0 43 3Q40 11 35 12Q29 11 27 3Z" fill="#6c4030" />
        <path d="M35 12v6M35 18Q28 24 22 19M35 18Q42 24 48 18" stroke="#6c4030" strokeWidth="2" fill="none" strokeLinecap="round" />
        <Eye x={13} y={-10} r={4.4} blink={blink} line="#6c4030" />
        <Eye x={37} y={-10} r={4} blink={blink} line="#6c4030" />
      </g>
    );
  }
  if (species === 'fox')
    return (
      <g data-part="head">
        <path d="M-10 -12L-12 -46Q6 -36 8 -16Z" fill={a.shade} />
        <path d="M-8 -9C-4 -24 20 -24 30 -9L56 7Q56 14 46 13L22 17C4 20 -14 6 -8 -9Z" fill={a.coat} stroke={a.line} strokeWidth="1.3" />
        <path d="M-6 4Q12 6 26 2L55 10Q44 16 22 16C6 18 -4 12 -6 4Z" fill={a.belly} />
        <circle cx="55" cy="9" r="3.8" fill="#2d211d" />
        <g transform={`rotate(${n(twitch)} 12 -16)`}>
          <path d="M3 -15L12 -50Q26 -34 24 -12Z" fill={a.coat} />
          <path d="M9 -20L13 -40Q21 -30 20 -17Z" fill="#f4d9ba" />
        </g>
        <Eye x={19} y={-3} r={3.8} blink={blink} line="#5a2f1c" />
      </g>
    );
  // elephant: the trunk is a living ribbon that curls and swings
  const swing = Math.sin(frame * 0.045 + seed) * 12;
  const curl = Math.sin(frame * 0.031 + seed * 2) * 16;
  const trunk: Pt[] = [[40, -4], [78, 28], [82 + swing * 0.3, 76], [76 + swing * 0.7, 120], [94 + swing + curl, 142 - Math.abs(curl) * 0.5]];
  const flap = 1 - 0.13 * Math.max(0, Math.sin(frame * 0.052 + seed * 1.7));
  return (
    <g data-part="head">
      <path d={ribbon(trunk, [58, 38, 27, 19, 13], 30)} fill={a.coat} stroke={a.line} strokeWidth="1.6" />
      <path d={spline(trunk.map(([px, py]) => [px - 6, py] as Pt))} fill="none" stroke={a.light} strokeWidth="4" opacity=".35" strokeLinecap="round" />
      <path d="M-34 -30C-30 -76 30 -86 56 -52C76 -26 70 14 44 28C16 40 -34 22 -34 -30Z" fill={a.coat} stroke={a.line} strokeWidth="1.6" />
      <path d="M52 22Q60 44 82 46Q68 56 50 42Q42 32 42 24Z" fill="#efe6cf" />
      <path d="M-20 -54Q8 -76 36 -60" stroke={a.light} strokeWidth="6" fill="none" opacity=".55" strokeLinecap="round" />
      <Eye x={36} y={-22} r={5.2} blink={blink} line={a.line} />
      <g transform={`translate(-16 -26) scale(${n(flap)} 1)`}>
        <path d="M8 -34C-34 -58 -86 -30 -82 14C-80 58 -48 84 -22 66C-6 54 -10 38 6 26C20 12 24 -22 8 -34Z" fill={a.shade} stroke={a.line} strokeWidth="2" />
        <path d="M0 -24C-30 -42 -68 -22 -66 12C-64 44 -44 64 -26 52C-14 42 -16 30 -2 18C10 6 12 -16 0 -24Z" fill="#8c8790" opacity=".6" />
      </g>
    </g>
  );
}

interface LegSpec {
  /** Segment lengths as fractions of the distance from the leg root to the ground. */
  len: [number, number, number];
  /** Cannon tilt at rest (radians, + puts the joint ahead of the hoof). */
  tilt: number;
  /** IK side: + elbow back (front legs), − stifle forward (hind legs). */
  bend: number;
  /** Width at root, middle joint, carpus/hock and hoof. */
  width: [number, number, number, number];
  foot: number;
}
const LEG_BUILD: Record<Species, {front: LegSpec; hind: LegSpec; foot: 'hoof' | 'paw' | 'pad'}> = {
  deer: {foot: 'hoof', front: {len: [0.34, 0.36, 0.34], tilt: 0.05, bend: 1, width: [20, 12, 8, 8], foot: 2}, hind: {len: [0.36, 0.42, 0.38], tilt: -0.24, bend: -1, width: [24, 13, 8, 8], foot: -2}},
  sheep: {foot: 'hoof', front: {len: [0.32, 0.38, 0.34], tilt: 0.04, bend: 1, width: [16, 11, 9, 9], foot: 2}, hind: {len: [0.34, 0.42, 0.36], tilt: -0.2, bend: -1, width: [18, 12, 9, 9], foot: -2}},
  lion: {foot: 'paw', front: {len: [0.38, 0.4, 0.26], tilt: 0.12, bend: 1, width: [30, 21, 16, 15], foot: 3}, hind: {len: [0.4, 0.44, 0.32], tilt: -0.3, bend: -1, width: [34, 20, 14, 14], foot: -4}},
  fox: {foot: 'paw', front: {len: [0.36, 0.4, 0.28], tilt: 0.1, bend: 1, width: [18, 11, 8, 8], foot: 2}, hind: {len: [0.38, 0.44, 0.34], tilt: -0.3, bend: -1, width: [22, 12, 8, 8], foot: -2}},
  elephant: {foot: 'pad', front: {len: [0.48, 0.48, 0.1], tilt: 0, bend: 0.22, width: [58, 46, 42, 48], foot: 2}, hind: {len: [0.5, 0.48, 0.1], tilt: -0.02, bend: -0.2, width: [64, 46, 42, 48], foot: -2}},
};

export const Quadruped: React.FC<QuadrupedProps> = ({species, x, y, scale, frame, seed, facing = 1, walk, graze = 0, look = 0, tint, opacity = 1}) => {
  if (opacity <= 0.001) return null;
  const a = ANATOMY[species];
  const phase = walk ? walkProgress(walk, frame) * walk.strides : 0;
  const moving = walk ? walkAmount(walk, frame) : 0;
  const bob = moving * Math.sin(phase * TAU * 2) * a.hip * 0.025;
  const breath = Math.sin(frame * 0.07 + seed * 1.3);
  const half = a.length / 2;
  const hipY = -a.hip + bob;

  /*
   * Three-segment legs with real quadruped anatomy, facing +x:
   *   front  shoulder → elbow (points BACK) → carpus → hoof, cannon nearly vertical
   *   hind   hip → stifle (points FORWARD) → hock (sits BEHIND the hoof) → hoof
   * The cannon is placed from the hoof upwards, then a two-bone IK reaches the body.
   * During the swing the carpus folds forward and the hock flexes, as in a real stride.
   */
  const build = LEG_BUILD[species];
  const g0 = a.girth;
  const leg = (id: Leg) => {
    const hind = id.startsWith('hind');
    const far = id.endsWith('Far');
    const spec = hind ? build.hind : build.front;
    const baseX = (hind ? -half * 0.7 : half * 0.66) + (far ? 13 : -4);
    const step = footAt(phase + LEG_OFFSET[id]);
    const root: V = [baseX, hipY - g0 * 0.16 + g0 * 0.12 + (far ? -3 : 0)];
    const ground = -(far ? 6 : 0) - 1;
    const reachDown = ground - root[1];
    const [L1, L2, L3] = spec.len.map((k) => k * reachDown);
    const lift = step.lift * moving;
    const foot: V = [baseX + spec.foot + step.x * a.stride * moving, ground - lift * a.hip * 0.16];
    const tilt = spec.tilt + (hind ? -0.32 : 1.05) * lift;
    const joint: V = [foot[0] + Math.sin(tilt) * L3, foot[1] - Math.cos(tilt) * L3];
    const limb = solve(root, joint, L1, L2, spec.bend);
    const [w0, w1, w2, w3] = spec.width;
    const points: Pt[] = [root, limb.mid, joint, foot];
    const color = far ? a.far : species === 'sheep' ? '#5a5047' : a.coat;
    const outline = ribbon(points, [w0 + 3, w1 + 3, w2 + 3, w3 + 3], 26);
    const shape = ribbon(points, [w0, w1, w2, w3], 26);
    const along1 = (u: number): V => [root[0] + (limb.mid[0] - root[0]) * u, root[1] + (limb.mid[1] - root[1]) * u];
    const highlight = ribbon([along1(0.4), limb.mid, joint], [w1 * 0.22, w2 * 0.2, w3 * 0.16], 14);
    return (
      <g key={id} data-part={id}>
        <path d={outline} fill={a.line} />
        <path d={shape} fill={color} />
        {species === 'fox' && <path d={ribbon([[joint[0] * 0.6 + limb.mid[0] * 0.4, joint[1] * 0.6 + limb.mid[1] * 0.4], joint, foot], [w2, w2, w3], 12)} fill={far ? '#2a201d' : '#3a2c27'} />}
        {!far && species !== 'sheep' && <path d={highlight} fill={a.light} opacity=".35" transform={`translate(${hind ? 2 : 3} 0)`} />}
        {/* joint knob: carpus or hock */}
        <ellipse cx={n(joint[0] + (hind ? -1.5 : 1))} cy={n(joint[1])} rx={n(w2 * 0.6)} ry={n(w2 * 0.66)} fill={species === 'fox' ? (far ? '#2a201d' : '#3a2c27') : color} />
        {/* upper mass blends into the body: no outline */}
        {/* thigh / shoulder muscle follows the first bone and tapers into it */}
        <path d={ribbon([[root[0], root[1] - w0 * 0.45], root, along1(0.5)], [w0 * (hind ? 1.5 : 1.25), w0 * (hind ? 1.32 : 1.1), w1 * 1.05], 16)} fill={species === 'sheep' ? a.coat : color} />
        <circle cx={n(root[0])} cy={n(root[1] - w0 * 0.45)} r={n(w0 * (hind ? 0.75 : 0.62))} fill={species === 'sheep' ? a.coat : color} />
        {build.foot === 'hoof' && (
          <path d={`M${n(foot[0] - w3 * 0.62)} ${n(foot[1] - w3 * 0.75)}L${n(foot[0] + w3 * 0.55)} ${n(foot[1] - w3 * 0.75)}L${n(foot[0] + w3 * 0.95)} ${n(foot[1] + 1.5)}L${n(foot[0] - w3 * 0.7)} ${n(foot[1] + 1.5)}Z`} fill={a.hoof} />
        )}
        {build.foot === 'paw' && (
          <>
            <ellipse cx={n(foot[0] + w3 * 0.32)} cy={n(foot[1] - w3 * 0.32)} rx={n(w3 * 0.95)} ry={n(w3 * 0.52)} fill={species === 'fox' ? (far ? '#2a201d' : '#3a2c27') : color} stroke={a.line} strokeWidth="1.6" />
            <path d={`M${n(foot[0] + w3 * 0.1)} ${n(foot[1] - w3 * 0.1)}v${n(-w3 * 0.3)}M${n(foot[0] + w3 * 0.6)} ${n(foot[1] - w3 * 0.1)}v${n(-w3 * 0.3)}`} stroke={a.line} strokeWidth="1.3" opacity=".6" />
          </>
        )}
        {build.foot === 'pad' && (
          <>
            <ellipse cx={n(foot[0])} cy={n(foot[1] - 3)} rx={n(w3 * 0.56)} ry={n(w3 * 0.16)} fill={a.shade} />
            <path d={`M${n(foot[0] - w3 * 0.38)} ${n(foot[1] - 2)}q${n(w3 * 0.1)} -6 ${n(w3 * 0.2)} 0m${n(w3 * 0.08)} 0q${n(w3 * 0.1)} -6 ${n(w3 * 0.2)} 0m${n(w3 * 0.08)} 0q${n(w3 * 0.1)} -6 ${n(w3 * 0.2)} 0`} stroke={a.hoof} strokeWidth="2.4" fill="none" opacity={far ? 0.45 : 0.9} />
          </>
        )}
      </g>
    );
  };

  const g = a.girth;
  const mid = hipY - g * 0.16 + breath * 0.7;
  const body: Pt[] = [
    [-half - g * 0.3, mid - g * 0.12], [-half * 0.74, mid - g * 0.9], [-half * 0.2, mid - g * (0.74 + breath * 0.012)], [half * 0.52, mid - g * 0.98],
    [half + g * 0.28, mid - g * 0.52], [half + g * 0.42, mid + g * 0.16], [half * 0.66, mid + g * 0.6], [half * 0.05, mid + g * (0.66 + breath * 0.03)], [-half * 0.58, mid + g * 0.5], [-half - g * 0.18, mid + g * 0.42],
  ];
  const nod = moving * Math.sin(phase * TAU * 2 + 0.9) * 3 + fbm(frame * 0.02, seed) * 4 * (1 - graze);
  const angle = ((a.neck.angle * (1 - graze) - 46 * graze + nod * 0.5) * Math.PI) / 180;
  const neckStart: Pt = [half * 0.72, mid - g * 0.34];
  const reach = a.neck.length * (1 + graze * 0.16);
  const neckEnd: Pt = [neckStart[0] + Math.cos(angle) * reach, neckStart[1] - Math.sin(angle) * reach];
  const headTilt = graze * 38 - look + nod;
  const tail = Math.sin(frame * 0.06 + seed * 3) * 12 + moving * Math.sin(phase * TAU) * 8;
  const headScale = species === 'elephant' ? 1 : species === 'sheep' ? 1.02 : 1;

  return (
    <g data-organic="animal" data-character-design={species} opacity={n(opacity)} transform={`translate(${n(x)} ${n(y)}) scale(${n(scale * facing * 1000) / 1000} ${n(scale * 1000) / 1000})`}>
      <ellipse cy="3" rx={n(half + g * 0.7)} ry={n(g * 0.22 + 6)} fill="#06221f" opacity=".28" />
      {leg('hindFar')}
      {leg('frontFar')}
      <g data-part="tail" transform={`rotate(${n(tail)} ${n(-half - g * 0.18)} ${n(mid - g * 0.3)})`}>
        {species === 'lion' || species === 'elephant' ? (
          <>
            <path d={`M${n(-half - g * 0.16)} ${n(mid - g * 0.3)}Q${n(-half - g * 0.9)} ${n(mid - g * 0.1)} ${n(-half - g * 0.78)} ${n(mid + g * (species === 'lion' ? 1.15 : 0.85))}`} stroke={a.shade} strokeWidth={species === 'lion' ? 9 : 8} fill="none" strokeLinecap="round" />
            <path d={leafPath(-half - g * 0.78, mid + g * (species === 'lion' ? 1.12 : 0.82), g * 0.55, 1.75, 0.5)} fill={species === 'lion' ? '#8c5427' : '#444d58'} />
          </>
        ) : species === 'fox' ? (
          <>
            <path d={ribbon([[-half, mid - 8], [-half - 34, mid - 6], [-half - 70, mid + 6], [-half - 94, mid - 8]], [16, 38, 34, 3], 20)} fill={a.coat} />
            <path d={ribbon([[-half - 70, mid + 6], [-half - 83, mid + 1], [-half - 94, mid - 8]], [30, 17, 3], 12)} fill={a.belly} />
          </>
        ) : (
          <path d={blob(-half - g * 0.34, mid - g * 0.32, g * 0.3, g * 0.22, seed + 2, 0.25)} fill={species === 'sheep' ? a.coat : a.belly} />
        )}
      </g>
      {species !== 'elephant' && <path d={ribbon([neckStart, [(neckStart[0] + neckEnd[0]) / 2 + 3, (neckStart[1] + neckEnd[1]) / 2], neckEnd], [a.neck.from * 1.18, (a.neck.from + a.neck.to) / 2, a.neck.to], 16)} fill={species === 'sheep' ? a.coat : a.coat} stroke={a.line} strokeWidth="1.5" />}
      <g data-part="body">
        {species === 'sheep' ? (
          <>
            <path d={blob(0, mid - g * 0.14, half + g * 0.45, g * 0.98 + breath * 0.8, seed, 0.22, 21)} fill={a.shade} />
            <path d={blob(-3, mid - g * 0.22, half + g * 0.37, g * 0.9, seed + 4, 0.2, 21)} fill={a.coat} />
            {Array.from({length: 16}, (_, i) => {
              const px = (hash(seed + i * 3) - 0.5) * a.length * 1.05;
              const py = mid - g * 0.25 + (hash(seed + i * 7) - 0.5) * g * 1.2;
              return <path key={i} d={`M${n(px - 11)} ${n(py)}q5 -11 12 -3q8 -9 13 2`} stroke={a.light} strokeWidth="3" fill="none" opacity=".75" strokeLinecap="round" />;
            })}
          </>
        ) : (
          <>
            <path d={spline(body, true)} fill={a.coat} stroke={a.line} strokeWidth="1.6" />
            <path d={spline([[-half * 0.8, mid + g * 0.34], [0, mid + g * 0.56], [half * 0.8, mid + g * 0.3], [half * 0.3, mid + g * 0.3], [-half * 0.4, mid + g * 0.24]], true)} fill={a.belly} opacity=".75" />
            <path d={spline([[-half * 0.92, mid - g * 0.5], [-half * 0.45, mid - g * 0.74], [0, mid - g * 0.58], [half * 0.55, mid - g * 0.8], [half * 0.94, mid - g * 0.56]])} fill="none" stroke={a.light} strokeWidth={n(g * 0.15)} opacity=".6" strokeLinecap="round" />
            <path d={spline([[-half * 0.52, mid - g * 0.4], [-half * 0.3, mid], [-half * 0.5, mid + g * 0.4]])} fill="none" stroke={a.shade} strokeWidth={n(g * 0.12)} opacity=".35" strokeLinecap="round" />
            <path d={spline([[half * 0.56, mid - g * 0.5], [half * 0.38, mid], [half * 0.54, mid + g * 0.36]])} fill="none" stroke={a.shade} strokeWidth={n(g * 0.1)} opacity=".3" strokeLinecap="round" />
            {species === 'deer' && Array.from({length: 12}, (_, i) => <ellipse key={i} cx={n(-half * 0.7 + hash(i * 3) * half * 1.3)} cy={n(mid - g * 0.6 + hash(i * 7) * g * 0.45)} rx="3.2" ry="2.4" fill={a.belly} opacity=".65" />)}
          </>
        )}
      </g>
      <g data-part="neck-pivot" transform={`translate(${n(neckEnd[0])} ${n(neckEnd[1])}) rotate(${n(headTilt)}) scale(${headScale})`}>
        <Head species={species} a={a} frame={frame} seed={seed} />
      </g>
      {leg('hindNear')}
      {leg('frontNear')}
      {tint && tint.amount > 0 && <path d={spline(body, true)} fill={tint.color} opacity={n(tint.amount)} />}
    </g>
  );
};

/** Rabbit that hops along arcs and twitches its ears between hops. */
export const Rabbit: React.FC<{x: number; y: number; scale: number; frame: number; seed: number; facing?: 1 | -1; hops?: {from: number; length: number; distance: number}[]}> = ({x, y, scale, frame, seed, facing = 1, hops = []}) => {
  let travelled = 0, height = 0, stretch = 0;
  for (const hop of hops) {
    const u = clamp((frame - hop.from) / hop.length);
    travelled += hop.distance * u * u * (3 - 2 * u);
    if (u > 0 && u < 1) {
      height = Math.sin(Math.PI * u) * 38;
      stretch = Math.sin(Math.PI * u);
    }
  }
  const ear = bump((frame + seed * 31) % 87, 10, 13) * 15;
  const blink = blinkAt(frame, seed + 3);
  const nose = Math.sin(frame * 0.55 + seed) * 0.8;
  return (
    <g data-organic="animal" data-character-design="rabbit" transform={`translate(${n(x + travelled * facing)} ${n(y)}) scale(${n(scale * facing)} ${n(scale)})`}>
      <ellipse cy="2" rx={n(34 - height * 0.3)} ry="6" fill="#06221f" opacity=".28" />
      <g transform={`translate(0 ${n(-height)}) rotate(${n(-stretch * 12)})`}>
        <circle cx="-31" cy="-22" r="9" fill="#f6f0e2" />
        <path d={blob(-8, -26, 29 + stretch * 5, 22 - stretch * 3, seed, 0.1)} fill="#c3a585" />
        <ellipse cx={-14 - stretch * 8} cy={-12 + stretch * 7} rx="18" ry="12" fill="#b29273" />
        <path d={capsule([-12, -7], 5, [8 - stretch * 22, -3 + stretch * 5], 4)} fill="#a6876a" />
        <path d={capsule([14, -18], 6, [20 + stretch * 12, -3 - stretch * 4], 4)} fill="#c3a585" />
        <g transform={`rotate(${n(-ear - stretch * 22)} 18 -52)`}>
          <path d={leafPath(16, -48, 44, -1.9, 0.24)} fill="#a98a6d" />
          <path d={leafPath(23, -50, 45, -1.45, 0.24)} fill="#c3a585" />
          <path d={leafPath(24, -55, 32, -1.45, 0.12)} fill="#e6b7a8" />
        </g>
        <circle cx="22" cy="-42" r="17" fill="#c9ab8b" />
        <path d="M10 -33Q24 -22 38 -37Q34 -28 24 -26Z" fill="#efe2cc" />
        <circle cx={38 + nose * 0.4} cy={-40 + nose} r="2.8" fill="#b9786c" />
        <Eye x={27} y={-46} r={3.6} blink={blink} line="#6d5139" />
      </g>
    </g>
  );
};

export interface BirdColors {
  body: string;
  wing: string;
  belly: string;
  beak: string;
}
export const BIRDS: Record<'dove' | 'blue' | 'gold' | 'rose', BirdColors> = {
  dove: {body: '#e7e5da', wing: '#c5c9c4', belly: '#f8f4e8', beak: '#d99a5b'},
  blue: {body: '#4d86a3', wing: '#2f5f7e', belly: '#e9d9ae', beak: '#3b4651'},
  gold: {body: '#dca94e', wing: '#9d7234', belly: '#f6e2ab', beak: '#7a5330'},
  rose: {body: '#b8726a', wing: '#84504f', belly: '#efc9ae', beak: '#4c3a37'},
};

/** Flying bird with a two-segment wing beat that alternates with short glides. */
export const FlyingBird: React.FC<{x: number; y: number; scale: number; frame: number; seed: number; colors?: BirdColors; facing?: 1 | -1; bank?: number}> = ({x, y, scale, frame, seed, colors = BIRDS.dove, facing = 1, bank = 0}) => {
  const glide = clamp((fbm(frame * 0.025, seed) + 0.2) * 3);
  const beat = Math.sin(frame * (0.42 + hash(seed) * 0.1) + seed * 2.3) * glide + (1 - glide) * 0.28;
  const lagged = Math.sin(frame * (0.42 + hash(seed) * 0.1) + seed * 2.3 - 0.9) * glide + (1 - glide) * 0.2;
  const wing = (far: boolean) => {
    const elbowY = -beat * 30;
    const tipY = elbowY - lagged * 30;
    return (
      <path
        d={`M${far ? 9 : 5} -3Q${far ? 2 : -2} ${n(elbowY * 0.9 - 8)} ${far ? -8 : -14} ${n(elbowY - 4)}Q${far ? -24 : -32} ${n(tipY - 5)} ${far ? -44 : -54} ${n(tipY + 2)}Q${far ? -30 : -36} ${n(tipY + 10)} -24 ${n(elbowY * 0.7 + 8)}Q-16 8 -10 4Z`}
        fill={colors.wing} opacity={far ? 0.75 : 1}
      />
    );
  };
  return (
    <g data-set="bird" transform={`translate(${n(x)} ${n(y + beat * 3)}) rotate(${n(bank)}) scale(${n(scale * facing)} ${n(scale)})`}>
      {wing(true)}
      <path d="M-20 2L-44 -3L-40 6L-46 13L-18 9Z" fill={colors.wing} />
      <path d="M-24 4C-14 -9 10 -10 22 -4C32 -3 30 8 20 9C6 17 -16 14 -24 4Z" fill={colors.body} />
      <path d="M-12 8C0 14 16 11 22 5C10 8 -2 7 -12 8Z" fill={colors.belly} />
      <circle cx="23" cy="-4" r="8.5" fill={colors.body} />
      <path d="M30 -6L41 -2L30 0Z" fill={colors.beak} />
      <circle cx="25.5" cy="-6" r="1.8" fill="#1d1a1b" />
      {wing(false)}
    </g>
  );
};

/** Perched bird: looks around in short saccades, flicks its tail and hops. */
export const PerchedBird: React.FC<{x: number; y: number; scale: number; frame: number; seed: number; colors?: BirdColors; facing?: 1 | -1}> = ({x, y, scale, frame, seed, colors = BIRDS.gold, facing = 1}) => {
  const cycle = 62 + Math.floor(hash(seed) * 30);
  const step = Math.floor((frame + seed * 19) / cycle);
  const into = ((frame + seed * 19) % cycle) / 5;
  const pose = (k: number) => (hash(seed * 7 + k) - 0.5) * 34;
  const turn = pose(step - 1) + (pose(step) - pose(step - 1)) * clamp(into);
  const flick = bump((frame + seed * 47) % 73, 8, 10) * 18;
  const hop = bump((frame + seed * 11) % 143, 30, 12) * 7;
  const blink = blinkAt(frame, seed);
  return (
    <g data-set="perched-bird" transform={`translate(${n(x)} ${n(y - hop)}) scale(${n(scale * facing)} ${n(scale)})`}>
      <path d="M-5 -2v8M5 -2v8M-9 6h8M1 6h8" stroke="#7c5a3a" strokeWidth="2" strokeLinecap="round" />
      <path d="M-14 -12L-40 -2L-34 3L-12 -5Z" fill={colors.wing} transform={`rotate(${n(-flick)} -13 -9)`} />
      <path d="M-18 -13C-14 -30 8 -34 17 -22C23 -8 8 2 -4 0C-12 -1 -18 -6 -18 -13Z" fill={colors.body} />
      <path d="M2 -1C14 -4 19 -14 16 -22C10 -14 4 -8 -6 -5Z" fill={colors.belly} />
      <path d="M-16 -15C-6 -24 8 -20 8 -10C-2 -3 -14 -6 -24 -3Z" fill={colors.wing} />
      <g transform={`translate(11 -27) rotate(${n(turn)})`}>
        <circle r="10" fill={colors.body} />
        <path d="M8 -2L19 2L8 5Z" fill={colors.beak} />
        <Eye x={3} y={-2} r={2.4} blink={blink} line="#4a3b34" />
      </g>
    </g>
  );
};

export const Butterfly: React.FC<{x: number; y: number; frame: number; seed: number; color?: string; scale?: number; range?: number}> = ({x, y, frame, seed, color = '#f2c46c', scale = 1, range = 90}) => {
  const px = x + fbm(frame * 0.013, seed) * range;
  const py = y + fbm(frame * 0.017, seed + 9) * range * 0.55 + Math.sin(frame * 0.21 + seed) * 4;
  const flap = 0.2 + 0.8 * Math.abs(Math.sin(frame * 0.38 + seed * 2));
  return (
    <g data-set="butterfly" transform={`translate(${n(px)} ${n(py)}) rotate(${n(fbm(frame * 0.02, seed + 3) * 24)}) scale(${scale})`}>
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${n(side * flap)} 1)`}>
          <path d="M0 -1C8 -17 22 -13 17 -3C14 2 6 2 0 1Z" fill={color} />
          <path d="M0 1C10 2 17 8 11 14C6 17 2 9 0 4Z" fill={color} opacity=".8" />
          <circle cx="13" cy="-8" r="2.2" fill="#fff3d0" />
        </g>
      ))}
      <path d="M0 -5v13" stroke="#42332d" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
};

import React from 'react';
import {n, wind} from '../animation/curves';
import {CharacterHead, type FaceState} from './CharacterHeads';
import {skeleton, type HumanKind, type HumanPose, type Skeleton, type V} from './humanRig';
import {ribbon, spline, type Pt} from '../scenery/geometry';

/**
 * Articulated adults for the pre-fall garden. The bodies are smooth, featureless forms:
 * nothing anatomical is drawn, and every composition adds foliage, framing or backlight.
 * Heads and faces are the recycled SHALÓM CharacterHead with acting controls.
 */
export const SKIN = {base: '#eac49f', shade: '#b9876b', deep: '#9c6e58', light: '#f8e3c2', line: '#a97a61'};
const HAIR = {shadow: '#202b34', base: '#35404a', lit: '#58626a'};

export interface HumanProps {
  uid: string;
  kind: HumanKind;
  x: number;
  y: number;
  scale: number;
  frame: number;
  seed?: number;
  pose: HumanPose;
  face?: FaceState;
  /** Flat backlit figure (distance shots, formation). */
  silhouette?: {fill: string; rim: string; rimWidth?: number};
  /** Warm or cool edge light. */
  rim?: {color: string; from: 1 | -1; strength?: number};
  /** Colour grade laid over the whole figure. */
  tint?: {color: string; amount: number};
  breathing?: number;
  hair?: boolean;
  opacity?: number;
}

/** Outline of two circles joined by their tangents. */
export function capsule(a: V, ra: number, b: V, rb: number): string {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const length = Math.hypot(dx, dy) || 0.001;
  const direction = Math.atan2(dy, dx);
  const spread = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / length)));
  const points: string[] = [];
  const arc = (c: V, r: number, from: number, to: number, steps: number) => {
    for (let i = 0; i <= steps; i++) {
      const angle = from + ((to - from) * i) / steps;
      points.push(`${n(c[0] + Math.cos(angle) * r)} ${n(c[1] + Math.sin(angle) * r)}`);
    }
  };
  arc(a, ra, direction + spread, direction + Math.PI * 2 - spread, 9);
  arc(b, rb, direction - spread, direction + spread, 9);
  return 'M' + points.join('L') + 'Z';
}

const lerpV = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** A limb with a muscle swell: root → belly → joint → belly → extremity. */
function limbPaths(root: V, mid: V, end: V, r: readonly number[], swell: [number, number]): string[] {
  const m1 = lerpV(root, mid, 0.42), m2 = lerpV(mid, end, 0.34);
  return [capsule(root, r[0], m1, r[0] * swell[0]), capsule(m1, r[0] * swell[0], mid, r[1]), capsule(mid, r[1], m2, r[1] * swell[1]), capsule(m2, r[1] * swell[1], end, r[2])];
}

function handPaths(wrist: V, angle: number, grip: number, thumbSide: number, size: number): string[] {
  const a = (angle * Math.PI) / 180;
  const f: V = [Math.cos(a), Math.sin(a)];
  const s: V = [-f[1], f[0]];
  const point = (along: number, across: number): V => [wrist[0] + (f[0] * along + s[0] * across) * size, wrist[1] + (f[1] * along + s[1] * across) * size];
  const out = [capsule(point(0, 0), 7.4 * size, point(13, 0), 9 * size)];
  const lengths = [12.5, 15.5, 14.5, 11];
  for (let i = 0; i < 4; i++) {
    const across = (i - 1.5) * 4.5 * -thumbSide;
    const base = point(14, across);
    const curl = grip * 1.35 * thumbSide;
    const c = a + curl + (i - 1.5) * -0.07 * thumbSide * (1 - grip);
    const reach = lengths[i] * (1 - grip * 0.45) * size;
    out.push(capsule(base, 2.9 * size, [base[0] + Math.cos(c) * reach, base[1] + Math.sin(c) * reach], 2.25 * size));
  }
  const thumb = point(6, 7 * thumbSide);
  const t = a + thumbSide * (0.78 - grip * 0.5);
  out.push(capsule(thumb, 4 * size, [thumb[0] + Math.cos(t) * 14 * size, thumb[1] + Math.sin(t) * 14 * size], 2.7 * size));
  return out;
}

function footPaths(ankle: V, toe: number, size: number): string[] {
  const direction = toe === 0 ? 0.4 : toe;
  const tip: V = [ankle[0] + direction * 34 * size, ankle[1] + 6.5 * size];
  return [capsule(ankle, 9 * size, [ankle[0] + direction * 6 * size, ankle[1] + 5 * size], 9.5 * size), capsule([ankle[0], ankle[1] + 4 * size], 8.5 * size, tip, 5.6 * size)];
}

/** Draws a group of overlapping pieces with a single unified outline and soft modelling. */
const Flesh: React.FC<{paths: string[]; fill: string; line: string; width?: number; children?: React.ReactNode}> = ({paths, fill, line, width = 2.6, children}) => (
  <g>
    {paths.map((d, i) => (
      <path key={'l' + i} d={d} fill={line} stroke={line} strokeWidth={width} strokeLinejoin="round" />
    ))}
    {paths.map((d, i) => (
      <path key={'f' + i} d={d} fill={fill} />
    ))}
    {children}
  </g>
);

/** Soft form shadow and light stroke along a bone, offset towards the shadow / key side. */
const Model: React.FC<{a: V; b: V; ra: number; rb: number; light: number; shade: string; lit: string}> = ({a, b, ra, rb, light, shade, lit}) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy) || 1;
  let nx = -dy / length, ny = dx / length;
  if (nx * light < 0) {
    nx = -nx;
    ny = -ny;
  }
  const from = lerpV(a, b, 0.12), to = lerpV(a, b, 0.86);
  const line = (k: number) => `M${n(from[0] + nx * ra * k)} ${n(from[1] + ny * ra * k)}L${n(to[0] + nx * rb * k)} ${n(to[1] + ny * rb * k)}`;
  return (
    <g fill="none" strokeLinecap="round">
      <path d={line(-0.52)} stroke={shade} strokeWidth={n((ra + rb) * 0.34)} opacity=".2" />
      <path d={line(0.5)} stroke={lit} strokeWidth={n((ra + rb) * 0.15)} opacity=".36" />
    </g>
  );
};

function torsoPath(s: Skeleton): string {
  const {body, at, narrow, lift} = s;
  const half: [number, number][] = [
    [145 + lift, 10], [133 + lift, 21], [130 + lift, body.shoulder * 0.78], [117 + lift, body.shoulder + 5],
    [100, body.shoulder * 0.84], [86, body.chest], [50, body.waist], [24, body.hip * 0.94], [2, body.hip + 3], [-16, body.hip * 0.62], [-24, 6],
  ];
  const right: Pt[] = half.map(([u, v]) => at(u, v * narrow));
  const left: Pt[] = [...half].reverse().map(([u, v]) => at(u, -v * narrow));
  return spline([...right, ...left], true);
}

function skinPieces(s: Skeleton, p: HumanPose) {
  const {body} = s;
  const size = body === undefined ? 1 : body.shoulder > 50 ? 1.05 : 0.9;
  const arm = (side: 'L' | 'R') => {
    const root = side === 'L' ? s.shoulderL : s.shoulderR;
    const limb = side === 'L' ? s.armL : s.armR;
    const wrist = side === 'L' ? p.wristL : p.wristR;
    const grip = side === 'L' ? p.gripL : p.gripR;
    return {root, limb, paths: [...limbPaths(root, limb.mid, limb.end, body.armR, [1.01, 1.08]), ...handPaths(limb.end, wrist, grip, side === 'L' ? -1 : 1, size)]};
  };
  const leg = (side: 'L' | 'R') => {
    const root = side === 'L' ? s.hipL : s.hipR;
    const limb = side === 'L' ? s.legL : s.legR;
    return {root, limb, paths: [...limbPaths(root, limb.mid, limb.end, body.legR, [0.94, 1.1]), ...footPaths(limb.end, side === 'L' ? p.toeL : p.toeR, size)]};
  };
  return {armL: arm('L'), armR: arm('R'), legL: leg('L'), legR: leg('R'), torso: torsoPath(s)};
}

/** Eve's long hair: a rear curtain and two front locks that fall over her chest. */
const LongHair: React.FC<{s: Skeleton; frame: number; layer: 'back' | 'front'; fill?: string}> = ({s, frame, layer, fill}) => {
  const sway = wind(frame, s.head[0]) * 3;
  const h = s.head;
  const turn = s.headAngle * 0.4;
  if (layer === 'back') {
    const points: Pt[] = [[h[0], h[1] - 30], [h[0] - turn * 0.3, h[1] + 24], s.at(78, sway * 0.5), s.at(28, sway)];
    return <path data-part="hair-mantle" d={ribbon(points, [60, 84, 86, 40], 28)} fill={fill ?? HAIR.shadow} />;
  }
  return (
    <g data-part="hair-front-locks">
      {[-1, 1].map((side) => {
        const points: Pt[] = [[h[0] + side * 21, h[1] - 18], [h[0] + side * 29, h[1] + 22], s.at(100, side * 24 + sway * 0.6), s.at(66, side * 20 + sway), s.at(24, side * 26 + sway * 1.5)];
        return (
          <g key={side}>
            <path d={ribbon(points, [14, 24, 31, 23, 2], 30)} fill={fill ?? HAIR.shadow} />
            {!fill && <path d={spline([[points[1][0] + side * 2, points[1][1]], [points[2][0] + side * 3, points[2][1]], [points[3][0] - side * 2, points[3][1]], points[4]])} fill="none" stroke={HAIR.lit} strokeWidth="2.2" opacity=".5" strokeLinecap="round" />}
          </g>
        );
      })}
    </g>
  );
};

const SilhouetteHead: React.FC<{kind: HumanKind; fill: string}> = ({kind, fill}) => (
  <g fill={fill}>
    <path d="M-22 -21C-23 -37 -14 -47 0 -47C14 -47 23 -37 22 -21C22 -8 25 3 19 15C13 23 7 28 0 28C-7 28 -13 23 -19 15C-25 3 -22 -8 -22 -21Z" />
    {kind === 'adam' ? (
      <path d="M-27 -14C-34 -42 -16 -55 2 -54C22 -55 33 -41 27 -14L22 -26C8 -33 -9 -30 -22 -22Z" />
    ) : (
      <path d="M-31 -12C-40 -44 -22 -58 0 -57C23 -58 40 -44 31 -12C33 8 36 30 32 46L19 36L18 -22C6 -30 -8 -30 -18 -22L-19 36L-32 46C-36 30 -33 8 -31 -12Z" />
    )}
  </g>
);

export const Human: React.FC<HumanProps> = ({uid, kind, x, y, scale, frame, seed = 1, pose, face, silhouette, rim, tint, breathing = 1, hair = true, opacity = 1}) => {
  if (opacity <= 0.001) return null;
  const breath = Math.sin(frame * 0.085 + seed * 2.1) * breathing;
  const s = skeleton(kind, pose, breath);
  const pieces = skinPieces(s, pose);
  const light = rim?.from ?? -1;
  const nod = Math.sin(frame * 0.021 + seed) * 0.8 * breathing;
  const headTransform = `translate(${n(s.head[0])} ${n(s.head[1])}) rotate(${n(s.headAngle * 0.86 + nod)}) scale(1.07)`;
  const far = pose.turn > 0.3 ? 'R' : pose.turn < -0.3 ? 'L' : null;

  if (silhouette) {
    const all = [...pieces.legL.paths, ...pieces.legR.paths, pieces.torso, ...pieces.armL.paths, ...pieces.armR.paths, capsule(s.neck, 11, s.head, 11)];
    return (
      <g data-character-design={kind} data-look="silhouette" opacity={n(opacity)} transform={`translate(${n(x)} ${n(y)}) scale(${n(scale * 1000) / 1000})`}>
        {kind === 'eve' && hair && <LongHair s={s} frame={frame} layer="back" fill={silhouette.fill} />}
        {all.map((d, i) => (
          <path key={'r' + i} d={d} fill={silhouette.rim} stroke={silhouette.rim} strokeWidth={silhouette.rimWidth ?? 4} strokeLinejoin="round" />
        ))}
        {all.map((d, i) => (
          <path key={'s' + i} d={d} fill={silhouette.fill} />
        ))}
        {kind === 'eve' && hair && <LongHair s={s} frame={frame} layer="front" fill={silhouette.fill} />}
        <g transform={headTransform}>
          <g stroke={silhouette.rim} strokeWidth={(silhouette.rimWidth ?? 4) * 0.7} fill={silhouette.rim}>
            <SilhouetteHead kind={kind} fill={silhouette.rim} />
          </g>
          <SilhouetteHead kind={kind} fill={silhouette.fill} />
        </g>
      </g>
    );
  }

  const skinFill = `url(#${uid}-skin)`;
  const arm = (key: 'L' | 'R') => {
    const a = key === 'L' ? pieces.armL : pieces.armR;
    const r = s.body.armR;
    return (
      <g data-part={'arm-' + (key === 'L' ? 'left' : 'right')} key={'arm' + key}>
        <Flesh paths={a.paths.slice(1)} fill={far === key ? '#d9ac8a' : skinFill} line={SKIN.line}>
          {/* Filled but not outlined: the shoulder blends into the torso. */}
          <path d={a.paths[0]} fill={far === key ? '#d9ac8a' : skinFill} />
          <Model a={a.root} b={a.limb.mid} ra={r[0]} rb={r[1]} light={light} shade={SKIN.deep} lit={rim?.color ?? SKIN.light} />
          <Model a={a.limb.mid} b={a.limb.end} ra={r[1]} rb={r[2]} light={light} shade={SKIN.deep} lit={rim?.color ?? SKIN.light} />
        </Flesh>
      </g>
    );
  };
  const leg = (key: 'L' | 'R') => {
    const a = key === 'L' ? pieces.legL : pieces.legR;
    const r = s.body.legR;
    return (
      <g data-part={'leg-' + (key === 'L' ? 'left' : 'right')} key={'leg' + key}>
        <Flesh paths={a.paths} fill={far === key ? '#d3a685' : skinFill} line={SKIN.line}>
          <Model a={a.root} b={a.limb.mid} ra={r[0]} rb={r[1]} light={light} shade={SKIN.deep} lit={rim?.color ?? SKIN.light} />
          <Model a={a.limb.mid} b={a.limb.end} ra={r[1]} rb={r[2]} light={light} shade={SKIN.deep} lit={rim?.color ?? SKIN.light} />
        </Flesh>
      </g>
    );
  };
  const order: ('L' | 'R')[] = far === 'R' ? ['R', 'L'] : ['L', 'R'];
  const trunk = (
    <g data-part="torso" key="torso">
      <Flesh paths={[capsule(s.at(128, 0), 15, s.head, 10.5), pieces.torso]} fill={skinFill} line={SKIN.line}>
        <Model a={s.at(112, 0)} b={s.at(20, 0)} ra={s.body.chest * s.narrow} rb={s.body.waist * s.narrow} light={light} shade={SKIN.deep} lit={rim?.color ?? SKIN.light} />
        <path d={spline([s.at(124, -24 * s.narrow), s.at(120, -8), s.at(123, 2)])} fill="none" stroke={SKIN.shade} strokeWidth="1.7" opacity=".36" strokeLinecap="round" />
        <path d={spline([s.at(124, 24 * s.narrow), s.at(120, 8), s.at(123, -2)])} fill="none" stroke={SKIN.shade} strokeWidth="1.7" opacity=".36" strokeLinecap="round" />
      </Flesh>
    </g>
  );
  return (
    <g data-organic="human" data-character-design={kind} opacity={n(opacity)} transform={`translate(${n(x)} ${n(y)}) scale(${n(scale * 1000) / 1000})`}>
      <defs>
        <linearGradient id={`${uid}-skin`} gradientUnits="userSpaceOnUse" x1={n(s.neck[0] - 90 * -light)} y1={n(s.neck[1])} x2={n(s.neck[0] + 90 * -light)} y2={n(s.neck[1] + 260)}>
          <stop offset="0" stopColor="#f3d3ae" />
          <stop offset=".45" stopColor={SKIN.base} />
          <stop offset="1" stopColor="#cf9f7e" />
        </linearGradient>
      </defs>
      {kind === 'eve' && hair && <LongHair s={s} frame={frame} layer="back" />}
      {far && arm(far)}
      {order.map(leg)}
      {trunk}
      <g data-part="hip-blend">
        {order.map((k) => (
          <path key={k} d={(k === 'L' ? pieces.legL : pieces.legR).paths[0]} fill={skinFill} />
        ))}
      </g>
      {kind === 'eve' && hair && <LongHair s={s} frame={frame} layer="front" />}
      <g data-part="head-pivot" transform={headTransform}>
        <CharacterHead kind={kind} frame={frame} seed={seed} face={{...face, turn: face?.turn ?? pose.turn * 0.75}} />
      </g>
      {order.filter((k) => k !== far).map(arm)}
      {tint && tint.amount > 0 && (
        <g opacity={n(tint.amount)}>
          {[...pieces.legL.paths, ...pieces.legR.paths, pieces.torso, ...pieces.armL.paths, ...pieces.armR.paths].map((d, i) => (
            <path key={i} d={d} fill={tint.color} />
          ))}
          <g transform={headTransform}>
            <SilhouetteHead kind={kind} fill={tint.color} />
          </g>
        </g>
      )}
    </g>
  );
};

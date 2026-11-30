/**
 * Skeleton for the adult cast. Pure geometry: a pose goes in, joint positions come out.
 * Local space: (0,0) is the ground under the figure, y grows downwards.
 * Arms and legs are two-bone IK, so scenes can plant a foot or place a hand on an object.
 */
import {lerp} from '../animation/curves';

export type V = [number, number];
export type HumanKind = 'adam' | 'eve';

export interface HumanPose {
  pelvis: V;
  /** Spine lean in degrees; positive leans towards +x. -90 lies down with the head to the left. */
  torso: number;
  /** Body three-quarter turn, -1 (facing left) … 1 (facing right). */
  turn: number;
  /** Head tilt in degrees, relative to the spine. */
  tilt: number;
  /** Absolute IK targets. L is the arm / leg on the viewer's left. */
  handL: V;
  handR: V;
  footL: V;
  footR: V;
  elbowL: number;
  elbowR: number;
  kneeL: number;
  kneeR: number;
  /** Absolute hand direction in screen degrees (90 = fingers down). */
  wristL: number;
  wristR: number;
  gripL: number;
  gripR: number;
  toeL: number;
  toeR: number;
}

export const BODY = {
  adam: {shoulder: 56, chest: 41, waist: 31, hip: 30, arm: [92, 82] as const, leg: [122, 118] as const, armR: [17, 11.5, 7.5] as const, legR: [23, 14.5, 8.5] as const},
  eve: {shoulder: 44, chest: 32, waist: 24, hip: 33, arm: [86, 78] as const, leg: [117, 113] as const, armR: [12.8, 9.4, 6.4] as const, legR: [22, 13, 7.4] as const},
} as const;
export const SPINE = 138;

export const STAND: HumanPose = {
  pelvis: [0, -246], torso: 0, turn: 0, tilt: 0,
  handL: [-76, -204], handR: [76, -204], footL: [-25, -11], footR: [25, -11],
  elbowL: 0.8, elbowR: -0.8, kneeL: 0.22, kneeR: -0.22, wristL: 94, wristR: 86, gripL: 0.28, gripR: 0.28, toeL: -0.55, toeR: 0.55,
};

export const pose = (patch: Partial<HumanPose> = {}, base: HumanPose = STAND): HumanPose => ({...base, ...patch});

export function mixPose(a: HumanPose, b: HumanPose, t: number): HumanPose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const out = {} as Record<string, unknown>;
  for (const key of Object.keys(a) as (keyof HumanPose)[]) {
    const x = a[key], y = b[key];
    out[key] = Array.isArray(x) ? [lerp(x[0], (y as V)[0], t), lerp(x[1], (y as V)[1], t)] : lerp(x as number, y as number, t);
  }
  return out as unknown as HumanPose;
}

const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const rad = (d: number) => (d * Math.PI) / 180;

/** Two-bone IK. `bend` in [-1,1] picks the side of the middle joint and fades through straight. */
export function solve(root: V, target: V, a: number, b: number, bend: number): {mid: V; end: V} {
  const dx = target[0] - root[0], dy = target[1] - root[1];
  const reach = Math.max(Math.abs(a - b) + 1, Math.min(a + b - 0.4, Math.hypot(dx, dy) || 1));
  const direction = Math.atan2(dy, dx);
  const open = Math.acos(Math.max(-1, Math.min(1, (a * a + reach * reach - b * b) / (2 * a * reach))));
  const angle = direction + bend * open;
  const mid: V = [root[0] + Math.cos(angle) * a, root[1] + Math.sin(angle) * a];
  const goal: V = [root[0] + Math.cos(direction) * reach, root[1] + Math.sin(direction) * reach];
  const length = Math.hypot(goal[0] - mid[0], goal[1] - mid[1]) || 1;
  return {mid, end: [mid[0] + ((goal[0] - mid[0]) / length) * b, mid[1] + ((goal[1] - mid[1]) / length) * b]};
}

export function skeleton(kind: HumanKind, p: HumanPose, breath = 0) {
  const body = BODY[kind];
  const up: V = [Math.sin(rad(p.torso)), -Math.cos(rad(p.torso))];
  const side: V = [Math.cos(rad(p.torso)), Math.sin(rad(p.torso))];
  /** Torso frame: u along the spine from the pelvis, v towards the viewer's right. */
  const at = (u: number, v: number): V => [p.pelvis[0] + up[0] * u + side[0] * v, p.pelvis[1] + up[1] * u + side[1] * v];
  const narrow = 1 - 0.46 * Math.abs(p.turn);
  const lift = breath * 1.7;
  const neck = at(SPINE + lift, p.turn * 5);
  const shoulderL = at(SPINE - 15 + lift, -(body.shoulder - 3) * narrow + p.turn * 4);
  const shoulderR = at(SPINE - 15 + lift, (body.shoulder - 3) * narrow + p.turn * 4);
  const hipL = at(2, -(body.hip - 9) * narrow);
  const hipR = at(2, (body.hip - 9) * narrow);
  const armL = solve(shoulderL, p.handL, body.arm[0], body.arm[1], p.elbowL);
  const armR = solve(shoulderR, p.handR, body.arm[0], body.arm[1], p.elbowR);
  const legL = solve(hipL, p.footL, body.leg[0], body.leg[1], p.kneeL);
  const legR = solve(hipR, p.footR, body.leg[0], body.leg[1], p.kneeR);
  const headAngle = p.torso + p.tilt;
  const headUp: V = [Math.sin(rad(headAngle * 0.8)), -Math.cos(rad(headAngle * 0.8))];
  const head = add(neck, [headUp[0] * 43 + p.turn * 3, headUp[1] * 43]);
  return {body, at, narrow, lift, neck, head, headAngle, shoulderL, shoulderR, hipL, hipR, armL, armR, legL, legR};
}

export type Skeleton = ReturnType<typeof skeleton>;

/** Tapered capsules approximating the whole figure; used for dust and light that build a body. */
export function bodyCapsules(kind: HumanKind, p: HumanPose): {a: V; b: V; ra: number; rb: number}[] {
  const s = skeleton(kind, p);
  const {body} = s;
  return [
    {a: s.at(4, 0), b: s.at(64, 0), ra: body.hip * s.narrow, rb: body.waist * s.narrow},
    {a: s.at(64, 0), b: s.at(112, 0), ra: body.waist * s.narrow, rb: body.chest * s.narrow},
    {a: s.at(112, -body.shoulder * 0.55 * s.narrow), b: s.at(112, body.shoulder * 0.55 * s.narrow), ra: 22, rb: 22},
    {a: s.neck, b: s.head, ra: 12, rb: 12},
    {a: [s.head[0], s.head[1] - 12], b: [s.head[0], s.head[1] + 2], ra: 27, rb: 24},
    {a: s.shoulderL, b: s.armL.mid, ra: body.armR[0], rb: body.armR[1]},
    {a: s.armL.mid, b: s.armL.end, ra: body.armR[1], rb: body.armR[2]},
    {a: s.shoulderR, b: s.armR.mid, ra: body.armR[0], rb: body.armR[1]},
    {a: s.armR.mid, b: s.armR.end, ra: body.armR[1], rb: body.armR[2]},
    {a: s.hipL, b: s.legL.mid, ra: body.legR[0], rb: body.legR[1]},
    {a: s.legL.mid, b: s.legL.end, ra: body.legR[1], rb: body.legR[2]},
    {a: s.hipR, b: s.legR.mid, ra: body.legR[0], rb: body.legR[1]},
    {a: s.legR.mid, b: s.legR.end, ra: body.legR[1], rb: body.legR[2]},
  ];
}

import React from 'react';
import {n, track, ramp, easeInOut, window01, hash, bump, clamp, lerp} from '../../shared/animation/curves';
import {Tree, TreeOfKnowledge, Cover, Grass, Flowers, GREENS} from '../../shared/scenery/Plants';
import {FallingLeaf} from '../../shared/scenery/Particles';
import {blob, leafPath} from '../../shared/scenery/geometry';
import {Human} from '../../shared/characters/Human';
import {pose, mixPose, type HumanPose} from '../../shared/characters/humanRig';
import {PerchedBird, BIRDS} from '../../shared/characters/Animals';
import {Garden, Focus, Grade} from './GardenSet';
import {digStrokes} from '../blocking';
import {M, scene as sceneById} from '../timing';
import type {SceneProps} from './types';

/** Enjoying the garden: sitting back, face to the sky. */
const RESTING = pose({
  pelvis: [44, -52], torso: -14, turn: 0.55, tilt: 6,
  footL: [222, -16], footR: [168, -14], kneeL: -1, kneeR: -1,
  handL: [-46, -10], handR: [128, -112], elbowL: -0.7, elbowR: 0.9, wristL: 150, wristR: 28, gripL: 0.05, gripR: 0.3, toeL: 0.85, toeR: 0.85,
});
/** One knee on the ground, hands working the soil. */
const KNEELING = pose({
  pelvis: [-18, -130], torso: 38, turn: 0.72, tilt: 4,
  footL: [-128, -16], footR: [58, -12], kneeL: -1, kneeR: -1,
  handL: [132, -52], handR: [160, -48], elbowL: -0.6, elbowR: -0.5, wristL: 78, wristR: 70, gripL: 0.34, gripR: 0.34, toeL: -0.9, toeR: 0.9,
});

const SOIL = ['#6d4a31', '#8a6241', '#4f3524', '#a97d52'];

/** Scenes 7–8 · one continuous set: tending the garden, then the freedom and the single limit. */
export const WorkAndWord: React.FC<SceneProps> = ({uid, f, W, H, vertical}) => {
  const start = sceneById('labrar').start;
  const end = sceneById('instruccion').end;
  const ground = vertical ? H * 0.69 : H * 0.89;
  const horizon = vertical ? H * 0.45 : H * 0.545;
  const S = vertical ? 1.2 : 1.24;
  const ax = W * (vertical ? 0.39 : 0.42);
  const bed = {x: ax + 146 * S, y: ground - 78 * S};
  const standX = ax - (vertical ? 150 : 226) * S;

  const getUp = ramp(f, M.responsabilidad - 22, M.responsabilidad + 22, easeInOut);
  const rise = ramp(f, M.instruccion - 20, M.instruccion + 18, easeInOut);
  const strokes = digStrokes(M);
  const dig = strokes.reduce((sum, at) => sum + bump(f, at - 9, 15), 0);
  const protect = ramp(f, M.guardar - 6, M.guardar + 12, easeInOut);
  const working: HumanPose = {
    ...KNEELING,
    handL: [lerp(KNEELING.handL[0] - dig * 18, 120, protect), lerp(KNEELING.handL[1] - 30 + dig * 34, -78, protect)],
    handR: [lerp(KNEELING.handR[0] - dig * 12, 176, protect), lerp(KNEELING.handR[1] - 28 + dig * 32, -80, protect)],
    torso: KNEELING.torso + dig * 4 - protect * 2,
    wristL: lerp(KNEELING.wristL, 12, protect),
    wristR: lerp(KNEELING.wristR, 150, protect),
    gripL: lerp(0.34 + dig * 0.4, 0.12, protect),
    gripR: lerp(0.34 + dig * 0.4, 0.12, protect),
  };

  /*
   * Standing, acted in four clear beats. He faces the fruit tree (left) the whole time, so his
   * arms never swap layers; the hand always stays on the tree's side of the body and the elbow
   * hangs below the shoulder. Only the head turns towards the other tree.
   *   1 «Podía comer»  reach up and pick   2 «de todos»  look at the fruit in front of the chest
   *   3 «excepto»      lower it to the side, look over the shoulder   4 «moriría»  head lowers
   */
  const reach = ramp(f, M.comer - 22, M.comer + 4, easeInOut);
  const take = ramp(f, M.comer + 9, M.todos + 6, easeInOut);
  const lower = ramp(f, M.excepto - 10, M.excepto + 22, easeInOut);
  const glance = ramp(f, M.excepto - 4, M.excepto + 26, easeInOut);
  const settle = ramp(f, M.advirtio - 6, M.moriria, easeInOut);
  const pick: [number, number] = [-150, -368];
  const keep: [number, number] = [-113, -318];
  const down: [number, number] = [-74, -214];
  const between = (a: [number, number], b: [number, number], t: number): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  // the hand travels on an arc (up and out, never straight through the body)
  const arc = Math.sin(Math.PI * take) * 10 - Math.sin(Math.PI * lower) * 8;
  const path = between(between(between([-70, -210], pick, reach), keep, take), down, lower);
  const holding: [number, number] = [path[0] - Math.abs(arc), path[1] - arc * 0.4];
  const standing = pose({
    turn: lerp(-0.55, -0.36, glance), tilt: -5 * reach * (1 - take) + 4 * settle, torso: -2.5 * reach * (1 - take) + 1.5 * settle,
    handL: holding, elbowL: -1, wristL: lerp(lerp(lerp(96, -150, reach), -140, take), 104, lower), gripL: lerp(0.15, 0.7, ramp(f, M.comer + 1, M.comer + 8)),
    handR: [70, -206], wristR: 88,
  });
  const body = rise > 0 ? mixPose(working, standing, rise) : mixPose(RESTING, working, getUp);
  const x = lerp(ax, standX, rise);
  // two small steps back, hidden below the waist by the vegetation
  const step = Math.abs(Math.sin(rise * Math.PI * 3)) * 9 * S * (rise > 0 && rise < 1 ? 1 : 0);
  const handLocal = body.handL;
  const held = {x: x + (handLocal[0] - 8) * S, y: ground + (handLocal[1] - 10) * S};
  const branchFruit = {x: standX + (pick[0] - 10) * S, y: ground + (pick[1] - 10) * S};
  const picked = f >= M.comer + 7;

  const shot = {
    x: track(f, [[start, ax - W / 2 + 40], [M.disfrutar, ax - W / 2 + 70], [M.responsabilidad + 20, ax - W / 2 + 120], [M.guardar + 30, ax - W / 2 + 150], [M.instruccion + 34, 0], [M.excepto - 10, -W * 0.012], [M.excepto + 52, vertical ? W * 0.015 : W * 0.045], [M.advirtio + 40, vertical ? W * 0.02 : W * 0.05], [end + 20, vertical ? W * 0.02 : W * 0.05]]),
    y: track(f, [[start, 18], [M.responsabilidad + 20, 38], [M.guardar + 30, 46], [M.instruccion + 34, 0], [M.excepto + 52, -H * 0.016], [end + 20, -H * 0.026]]),
    zoom: track(f, [[start, 1.1], [M.disfrutar + 20, 1.16], [M.responsabilidad + 26, 1.32], [M.guardar + 34, 1.42], [M.instruccion + 40, 1.04], [M.excepto - 10, 1.06], [M.excepto + 56, vertical ? 1.04 : 1.15], [end + 20, vertical ? 1.07 : 1.27]]),
  };

  const cool = ramp(f, M.excepto - 4, M.excepto + 60);
  const grave = ramp(f, M.advirtio - 10, M.moriria);
  const glint = window01(f, M.todos - 4, M.excepto + 6, 10, 22);
  const sprout = ramp(f, M.labrar - 2, M.labrar + 16);
  const bloom = ramp(f, M.guardar - 2, M.guardar + 40, easeInOut);
  const know = vertical ? {x: W * 0.815, y: H * 0.582, s: 0.8} : {x: W * 0.79, y: H * 0.82, s: 1.12};
  const ordinary = vertical ? {x: W * 0.07, y: H * 0.64, s: 1.08} : {x: W * 0.17, y: H * 0.83, s: 1.34};

  const face = rise > 0.5
    ? {
        turn: lerp(-0.45, 0.5, glance),
        smile: track(f, [[M.comer - 14, 0.75], [M.todos + 10, 1], [M.excepto + 20, 0.2], [M.advirtio + 20, -0.15]]),
        gazeX: track(f, [[M.comer - 24, -0.2], [M.comer - 8, -1], [M.todos - 4, -0.8], [M.excepto - 4, -0.6], [M.excepto + 18, 1]]),
        gazeY: track(f, [[M.comer - 8, -0.8], [M.comer + 12, 0.5], [M.todos + 10, 0.5], [M.excepto + 24, -0.3], [M.moriria - 14, -0.3], [M.moriria + 20, 0.9]]),
        brow: track(f, [[M.comer - 14, 0.4], [M.todos, 0.5], [M.excepto + 20, 0.2], [M.advirtio + 20, -0.15]]),
        browTilt: track(f, [[M.excepto, 0], [M.advirtio + 24, 0.55]]),
      }
    : {
        smile: track(f, [[start, 1], [M.responsabilidad - 6, 0.95], [M.responsabilidad + 14, 0.45], [M.guardar + 10, 0.95]]),
        gazeX: track(f, [[start, 0.5], [M.disfrutar, 0.9], [M.disfrutar + 34, -0.1], [M.responsabilidad + 10, 0.7]]),
        gazeY: track(f, [[start, -0.9], [M.disfrutar + 20, -0.7], [M.responsabilidad + 12, 0.9]]),
        brow: track(f, [[start, 0.4], [M.responsabilidad, 0.6], [M.responsabilidad + 24, 0], [M.guardar + 10, 0.3]]),
        browTilt: protect * 0.45,
        closed: window01(f, M.disfrutar + 2, M.disfrutar + 40, 14, 12),
      };

  return (
    <Garden uid={uid} f={f} W={W} H={H} shot={shot} light="day" horizon={horizon} sunAt={{x: W * 0.3, y: horizon - H * 0.2}} rays={0.45 * (1 - cool)} birds={0.5 * (1 - cool)} butterflies={1 - cool} calm={grave} woods
      middle={
        <>
          <Tree x={ordinary.x} y={ordinary.y} size={ordinary.s} frame={f} seed={91} shape="wide" tones={GREENS.meadow} fruit="#efb04c" fruitGlow={glint} calm={grave} />
          <Tree x={W * (vertical ? 0.22 : 0.3)} y={horizon + H * 0.11} size={vertical ? 0.55 : 0.66} frame={f} seed={95} tones={GREENS.forest} fruit="#f2d36e" fruitGlow={glint} calm={grave} />
          <Tree x={W * (vertical ? 0.4 : 0.47)} y={horizon + H * 0.075} size={vertical ? 0.45 : 0.52} frame={f} seed={97} shape="tall" tones={GREENS.meadow} fruit="#e08a6c" fruitGlow={glint} calm={grave} />
          <Grade W={W} H={H} color="#0a1c3c" amount={cool * 0.3 + grave * 0.12} />
          <TreeOfKnowledge uid={uid} x={know.x} y={know.y} size={know.s} frame={f} light={0.28 + 0.72 * cool} calm={grave} />
        </>
      }
    >
      {/* low branch of an ordinary tree, within reach */}
      <g data-element="reachable-branch">
        <path d={`M${n(ordinary.x + 26)} ${n(ordinary.y - 238 * ordinary.s)}Q${n((ordinary.x + branchFruit.x) / 2)} ${n(branchFruit.y - 92)} ${n(branchFruit.x + 30)} ${n(branchFruit.y - 30)}`} stroke="#6c5438" strokeWidth="13" fill="none" strokeLinecap="round" />
        {Array.from({length: 22}, (_, i) => {
          const u = 0.3 + (i / 22) * 0.74;
          const bx = ordinary.x + 26 + (branchFruit.x + 30 - ordinary.x - 26) * u;
          const by = ordinary.y - 238 * ordinary.s + (branchFruit.y - 30 - ordinary.y + 238 * ordinary.s) * u - Math.sin(Math.PI * u) * 34;
          return <path key={i} d={leafPath(bx, by, 40 + hash(i) * 20, -Math.PI / 2 + (i % 2 ? 1.35 : -1.1) + Math.sin(f * 0.05 + i) * 0.06 * (1 - grave), 0.36)} fill={GREENS.meadow[1 + (i % 3)]} />;
        })}
        {[[-34, -6], [38, -22], [0, 0]].map(([dx, dy], i) =>
          i === 2 && picked ? null : (
            <g key={i} transform={`translate(${n(branchFruit.x + dx)} ${n(branchFruit.y + dy)})`}>
              <circle r="24" fill="#ffe39a" opacity={n(glint * 0.35)} />
              <path d="M0 -26V-13" stroke="#59612f" strokeWidth="3" />
              <ellipse rx="12" ry="15" fill="#efb04c" />
              <path d="M-6 -6Q-4 -11 2 -11" stroke="#fff0bd" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          )
        )}
      </g>
      {/* soil bed */}
      <g data-element="soil-bed">
        <path d={blob(bed.x, bed.y + 46 * S, 124 * S, 40 * S, 8, 0.16, 15)} fill="#4a3123" />
        <path d={blob(bed.x, bed.y + 34 * S, 108 * S, 30 * S, 9, 0.2, 15)} fill="#755036" />
      </g>
      <Human uid={`${uid}-adam`} kind="adam" x={x} y={ground - step} scale={S} frame={f} seed={3} pose={body} face={face} rim={{color: cool > 0.5 ? '#b9ccff' : '#ffe7b0', from: -1}} tint={{color: '#0c2146', amount: cool * 0.14 + grave * 0.07}} />
      {picked && (
        <g data-element="picked-fruit" transform={`translate(${n(held.x)} ${n(held.y)})`}>
          <ellipse rx="12" ry="15" fill="#efb04c" />
          <path d="M-6 -6Q-4 -11 2 -11" stroke="#fff0bd" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      )}
      {/* turned earth in front of the fingers, flying crumbs and the new seedling */}
      <path d={blob(bed.x + 4, bed.y + 40 * S, 96 * S, 22 * S, 14, 0.34, 17)} fill="#684530" />
      {Array.from({length: 46}, (_, i) => (
        <circle key={i} cx={n(bed.x + (hash(i * 3) - 0.5) * 190 * S)} cy={n(bed.y + (30 + (hash(i * 7) - 0.3) * 30) * S)} r={n(2 + hash(i) * 4)} fill={SOIL[i % 4]} />
      ))}
      {strokes.map((at, s) =>
        Array.from({length: 14}, (_, i) => {
          const u = (f - at) / 20;
          if (u <= 0 || u >= 1) return null;
          const vx = (hash(s * 20 + i) - 0.6) * 150;
          const vy = -(60 + hash(s * 20 + i + 7) * 120);
          return <circle key={`${s}-${i}`} cx={n(bed.x - 20 + vx * u)} cy={n(bed.y + 20 * S + vy * u + 190 * u * u)} r={n(2.2 + hash(i + s) * 3.6)} fill={SOIL[i % 4]} opacity={n(1 - u * u)} />;
        })
      )}
      {sprout > 0 && (
        <g data-element="seedling" transform={`translate(${n(bed.x + 8)} ${n(bed.y + 26 * S)}) scale(${n(S * (0.35 + 0.65 * sprout) * (1 + bloom * 0.55))})`}>
          <circle cy="-30" r={n(52 * bloom)} fill="#fff1a8" opacity={n(0.2 * window01(f, M.guardar - 2, M.instruccion + 20, 16, 30))} />
          <path d="M0 2Q-3 -18 1 -38" stroke="#4d8a46" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <path d={leafPath(0, -26, 27, -2.55 + (1 - sprout) * 0.9, 0.42)} fill="#78b455" />
          <path d={leafPath(1, -30, 29, -0.55 - (1 - sprout) * 0.9, 0.42)} fill="#93c968" />
          {bloom > 0.15 && <path d={leafPath(1, -38, 22 * clamp((bloom - 0.15) * 1.4), -1.95, 0.42)} fill="#b2db7c" />}
          {bloom > 0.4 && <path d={leafPath(1, -38, 20 * clamp((bloom - 0.4) * 1.8), -1.15, 0.42)} fill="#a6d474" />}
        </g>
      )}
      {/* natural coverage that also hides him while he stands */}
      <Cover x={standX - 4 * S} y={ground + 36} width={212 * S} height={266 * S + 36} frame={f} seed={44} tones={GREENS.meadow} flower="#fff0c8" calm={grave} />
      <Cover x={ax - 18 * S} y={ground + 36} width={150 * S} height={120 * S + 36} frame={f} seed={52} tones={GREENS.forest} flower="#ffe2b4" calm={grave} />
      <Grass x={ax + 26 * S} y={ground + 36} height={72 * S} spread={112 * S} blades={26} frame={f} seed={46} color="#356a40" light="#9cc46a" calm={grave} />
      <Flowers x={bed.x + 80} y={ground - 16} width={W * 0.14} depth={52} count={15} frame={f} seed={48} />
      <PerchedBird x={bed.x + 128 * S} y={bed.y + 52 * S} scale={1.05 * S} frame={f} seed={5} colors={BIRDS.blue} facing={-1} />
      <FallingLeaf frame={f} from={M.moriria - 18} length={52} x={know.x - 130 * know.s} y={know.y - 250 * know.s} drop={235 * know.s} size={34 * know.s} sway={44} wither color="#5f9a80" />
      <Focus uid={uid} W={W} H={H} x={know.x - 60} y={know.y - 220 * know.s} radius={W * (vertical ? 0.95 : 0.62)} amount={cool * 0.34 + grave * 0.3} />
    </Garden>
  );
};

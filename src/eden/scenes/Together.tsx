import React from 'react';
import {layer, n, track, ramp, easeInOut, window01, hash, lerp, TAU} from '../../shared/animation/curves';
import {Sky, Ridge, Mist} from '../../shared/scenery/Sky';
import {Tree, Palm, Cover, Grass, BroadLeaves, Flowers, GREENS} from '../../shared/scenery/Plants';
import {Lake} from '../../shared/scenery/Water';
import {Motes} from '../../shared/scenery/Particles';
import {along, ribbon, spline, type Pt} from '../../shared/scenery/geometry';
import {Human} from '../../shared/characters/Human';
import {pose, mixPose, type HumanPose} from '../../shared/characters/humanRig';
import {footAt, walkAmount, walkProgress} from '../../shared/characters/gait';
import {FlyingBird, Butterfly, BIRDS} from '../../shared/characters/Animals';
import {Garden, Focus} from './GardenSet';
import {coupleWalk} from '../blocking';
import {M, STORY} from '../timing';
import type {SceneProps} from './types';

const level = (frame: number) => STORY.envelope[Math.max(0, Math.floor((frame / STORY.fps) * STORY.envelopeHz))] ?? 0;

/** Scene 12 · the first meeting, framed from the chest up among tall leaves. */
export const Encounter: React.FC<SceneProps> = ({uid, f, W, H, scene, vertical}) => {
  const start = scene.start;
  const S = vertical ? 1.74 : 2.04;
  const feet = vertical ? H * 0.655 + 246 * S : H * 0.852 + 246 * S;
  const ax = W * (vertical ? 0.295 : 0.37);
  const ex = W * (vertical ? 0.71 : 0.64);
  const shot = {
    x: track(f, [[start, -W * 0.018], [M.hueso, -W * 0.01], [M.carne + 30, 0], [scene.end + 20, 0]]),
    y: track(f, [[start, 14], [scene.end + 20, -10]]),
    zoom: track(f, [[start, 1.0], [M.declaro + 20, 1.035], [M.carne + 30, 1.075], [scene.end + 20, 1.085]]),
  };
  const toward = ramp(f, M.declaro - 8, M.declaro + 16, easeInOut);
  const heart = ramp(f, M.hueso - 16, M.hueso + 8, easeInOut);
  const offer = ramp(f, M.carne - 18, M.carne + 6, easeInOut);
  const between = (a: [number, number], b: [number, number], t: number): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const hand = between(between(between([66, -208], [150, -346], toward), [0, -352], heart), [146, -356], offer);
  const adamPose = pose({
    turn: 0.28, tilt: 2 + toward * 2 - heart * 3 + offer * 4, torso: 2 * offer,
    handR: hand, elbowR: lerp(lerp(lerp(-0.8, 1, toward), -1, heart), 1, offer), wristR: lerp(lerp(lerp(86, -18, toward), -128, heart), -12, offer), gripR: 0.08 + 0.2 * heart * (1 - offer),
    handL: between([-66, -206], [-8, -350], offer), elbowL: lerp(0.8, 1, offer), wristL: lerp(94, -50, offer),
  });
  const answer = ramp(f, M.carne + 2, M.carne + 28, easeInOut);
  const evePose = pose({
    turn: -0.28, tilt: -3 - 5 * ramp(f, M.hueso, M.hueso + 30),
    handL: between([-52, -208], [2, -352], answer), elbowL: lerp(0.8, 1, answer), wristL: lerp(94, -52, answer), gripL: 0.12,
  });
  // while the narrator quotes him, his lips follow the energy of the recording
  const quoting = window01(f, M.declaro + 15, scene.end - 8, 4, 6);
  return (
    <Garden uid={uid} f={f} W={W} H={H} shot={shot} light="golden" horizon={vertical ? H * 0.47 : H * 0.62} sunAt={{x: W * 0.5, y: H * (vertical ? 0.4 : 0.45), r: Math.min(W, H) * 0.62}} rays={0.55} birds={0.5} river={false} butterflies={0} foreground={false}>
      <Focus uid={`${uid}-soft`} W={W} H={H} x={W / 2} y={H * 0.55} radius={W * (vertical ? 1.15 : 0.7)} amount={0.28} color="#1a2638" />
      <Human uid={`${uid}-adam`} kind="adam" x={ax} y={feet} scale={S} frame={f} seed={3} pose={adamPose} rim={{color: '#ffd58c', from: 1}}
        face={{turn: 0.42, gazeX: 0.9, gazeY: track(f, [[start, 0.1], [M.hueso - 10, 0.1], [M.hueso + 8, 0.55], [M.carne - 12, 0.1]]), smile: track(f, [[start, 0.25], [M.alVerla + 8, 0.2], [M.declaro, 0.85], [M.carne + 30, 1.1]]), wide: window01(f, M.alVerla - 2, M.declaro + 6, 8, 16), brow: track(f, [[start, 0.2], [M.alVerla + 8, 1], [M.declaro + 12, 0.45], [M.carne, 0.6]]), browTilt: 0.35 * heart, open: Math.max(window01(f, M.alVerla + 2, M.alVerla + 22, 6, 8) * 0.3, quoting * Math.min(0.62, level(f) * 0.78))}} />
      <Human uid={`${uid}-eve`} kind="eve" x={ex} y={feet + 8 * S} scale={S} frame={f} seed={7} pose={evePose} rim={{color: '#ffd58c', from: -1}}
        face={{turn: -0.42, gazeX: -0.85, gazeY: track(f, [[start, -0.1], [M.hueso + 10, 0.35], [M.carne + 4, -0.25]]), smile: track(f, [[start, 0.6], [M.declaro + 10, 0.75], [M.carne + 24, 1.15]]), brow: 0.4, browTilt: 0.3 * answer, closed: window01(f, M.carne + 26, M.carne + 44, 7, 7) * 0.92}} />
      {/* tall vegetation in front: the frame stays chest-high throughout */}
      <Cover x={ax - 40 * S} y={feet - 190 * S + 190} width={300 * S} height={vertical ? 150 * S + 190 : 140 * S + 190} frame={f} seed={121} tones={GREENS.dawn} flower="#ffe9c4" />
      <Cover x={ex + 22 * S} y={feet - 190 * S + 194} width={290 * S} height={vertical ? 162 * S + 194 : 154 * S + 194} frame={f} seed={123} tones={GREENS.meadow} flower="#ffd9cc" />
      <BroadLeaves x={(ax + ex) / 2 - 70} y={H * 1.07} size={(H * 1.07 - feet + 305 * S) / 190} frame={f} seed={125} tones={GREENS.forest} count={7} spread={1.15} />
      <BroadLeaves x={(ax + ex) / 2 + 90} y={H * 1.09} size={(H * 1.09 - feet + 262 * S) / 190} frame={f} seed={126} tones={GREENS.meadow} count={7} spread={1.4} />
      <BroadLeaves x={-W * 0.01} y={H * 1.08} size={vertical ? 2.7 : 3.1} frame={f} seed={127} tones={GREENS.forest} count={10} spread={1.9} />
      <BroadLeaves x={W * 1.01} y={H * 1.08} size={vertical ? 2.7 : 3.1} frame={f} seed={129} tones={GREENS.forest} count={10} spread={1.9} />
      <BroadLeaves x={W * 0.5} y={H * 1.12} size={vertical ? 1.8 : 1.9} frame={f} seed={131} tones={GREENS.deep} count={11} spread={3} />
      <Butterfly x={W * 0.52} y={H * (vertical ? 0.43 : 0.36)} frame={f} seed={21} scale={1.3} range={150} />
      <Motes width={W} height={H} frame={f} count={26} color="#ffe6ae" opacity={0.7} glow seed={31} />
    </Garden>
  );
};

const SIL = {fill: '#1b1b30', rim: '#ffc988'};

/** Scene 13 · two backlit silhouettes walking at sunset; two threads of light become one. */
export const OneFlesh: React.FC<SceneProps> = ({uid, f, W, H, scene, vertical}) => {
  const start = scene.start;
  const horizon = vertical ? H * 0.48 : H * 0.58;
  const crest = vertical ? H * 0.668 : H * 0.815;
  const S = vertical ? 0.98 : 0.84;
  const plan = coupleWalk(M);
  const progress = walkProgress(plan, f);
  const moving = walkAmount(plan, f);
  const stride = 94;
  const travel = plan.strides * stride * S;
  const centre = W * (vertical ? 0.54 : 0.54) - travel * (1 - progress);
  const gap = 62 * S;
  const together = ramp(f, M.desnudos + 10, M.avergonzaban + 4, easeInOut);
  const lean = ramp(f, M.avergonzaban - 4, M.avergonzaban + 26, easeInOut);
  const walker = (side: -1 | 1, offset: number): HumanPose => {
    const phase = progress * plan.strides + offset;
    const a = footAt(phase), b = footAt(phase + 0.5);
    const bob = Math.abs(Math.sin(phase * TAU)) * 5 * moving;
    const rest = side < 0 ? [-22, 22] : [-20, 20];
    const walking = pose({
      pelvis: [0, -244 + bob], turn: 0.78, torso: 2 * moving, tilt: -1,
      footL: [lerp(rest[0], a.x * stride, moving), -11 - a.lift * 26 * moving], footR: [lerp(rest[1], b.x * stride, moving), -11 - b.lift * 26 * moving],
      kneeL: -0.85 * Math.max(0.2, moving), kneeR: -0.85 * Math.max(0.2, moving), toeL: 0.9, toeR: 0.9,
    });
    const swing = Math.sin(phase * TAU) * 22 * moving;
    // the hands between them stay joined; the free arm swings
    const joined: [number, number] = [(-side * gap) / S, -214];
    const free: [number, number] = [side * 50 + swing, -202];
    if (side < 0) Object.assign(walking, {handR: joined, elbowR: -0.45, wristR: 55, gripR: 0.5, handL: free, elbowL: 0.3});
    else Object.assign(walking, {handL: joined, elbowL: 0.45, wristL: 125, gripL: 0.5, handR: free, elbowR: -0.3});
    const facing = pose({turn: -side * 0.6, tilt: -side * 7 * lean, torso: -side * 2.5 * lean}, walking);
    return mixPose(walking, facing, together);
  };
  const shot = {
    x: track(f, [[start, -W * 0.04], [M.unaSola, -W * 0.012], [M.desnudos + 30, 0], [scene.end + 20, 0]]),
    y: track(f, [[start, 22], [M.unaSola + 20, -18], [M.desnudos + 20, -6], [scene.end + 20, -14]]),
    zoom: track(f, [[start, 1.2], [M.unaSola, 1.12], [M.desnudos + 24, 1.0], [scene.end + 20, 1.035]]),
  };
  const T = (depth: number) => layer(shot, depth, W, H, horizon + H * 0.14);
  const sunX = W * 0.54;
  const thread = ramp(f, M.unaSola - 30, M.unaSola + 26, easeInOut);
  const merge = ramp(f, M.unaSola + 12, M.unaSola + 38, easeInOut);
  const threadFade = 1 - ramp(f, M.desnudos - 8, M.desnudos + 24);
  const meet: Pt = [centre, crest - (vertical ? 640 : 590) * S];
  return (
    <g data-set="sunset-hill">
      <defs>
        <radialGradient id={`${uid}-one`}>
          <stop offset="0" stopColor="#fffbe8" stopOpacity="1" />
          <stop offset=".3" stopColor="#ffdd8c" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffdd8c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={T(0.08)}>
        <Sky uid={uid} width={W} height={H} frame={f} stops={['#1d2a55', '#8b5877', '#ffb26b']} sun={{x: sunX, y: horizon - H * 0.07, r: Math.min(W, H) * 0.64, color: '#ffd187', disc: true}} rays={0.5} stars={0.22} clouds={{y: horizon - H * 0.2, opacity: 0.26, color: '#ffc0a0'}} />
      </g>
      <g transform={T(0.2)}>
        <Ridge uid={uid} width={W} height={H} base={horizon + H * 0.004} amplitude={H * 0.16} seed={19} top="#51416a" bottom="#c4767a" rim="#ffd09a" />
      </g>
      <g transform={T(0.38)}>
        <Ridge uid={uid} width={W} height={H} base={horizon + H * 0.035} amplitude={H * 0.07} seed={27} top="#34365a" bottom="#6b4d63" steps={17} />
        <Lake uid={uid} width={W} top={horizon + H * 0.05} bottom={H * 1.1} frame={f} colors={['#ee9d76', '#2a2a4e']} reflection={{x: sunX, color: '#ffe0a4', strength: 0.7}} ripple={0.6} />
        {[0, 1].map((i) => (
          <FlyingBird key={i} x={((f - start) * (3.2 + i * 0.2) + W * 0.14 - i * 62) % (W * 1.25)} y={horizon - H * 0.2 + i * 26} scale={0.4} frame={f + i * 5} seed={i + 2} colors={BIRDS.rose} />
        ))}
        <Mist uid={uid} width={W} y={horizon + H * 0.07} thickness={H * 0.055} color="#ffcba6" opacity={0.34} frame={f} seed={12} />
      </g>
      <g transform={T(1)}>
        <path d={`M${-W * 0.4} ${crest + H * 0.03}C${W * 0.18} ${crest + H * 0.012} ${W * 0.36} ${crest - H * 0.004} ${W * 0.54} ${crest - H * 0.004}S${W * 0.98} ${crest + H * 0.016} ${W * 1.4} ${crest - H * 0.008}V${H * 1.5}H${-W * 0.4}Z`} fill="#1d2336" />
        <path d={`M${W * 0.2} ${crest + H * 0.012}C${W * 0.4} ${crest - H * 0.006} ${W * 0.66} ${crest - H * 0.007} ${W * 0.86} ${crest + H * 0.01}`} stroke="#ffbd85" strokeWidth="3" fill="none" opacity=".55" />
        <Tree x={W * (vertical ? 0.07 : 0.13)} y={crest + H * 0.026} size={vertical ? 0.86 : 1.12} frame={f} seed={33} shape="wide" tones={['#161a2e', '#1d2338', '#283048', '#55475c']} bark={['#171a2c', '#10121f']} />
        <Palm x={W * (vertical ? 0.93 : 0.89)} y={crest + H * 0.02} size={vertical ? 0.88 : 1.02} frame={f} seed={21} tones={['#161a2e', '#20273c', '#2b344b', '#5c4a5e']} />
        {[-1, 1].map((side) => (
          <Human key={side} uid={`${uid}-${side}`} kind={side < 0 ? 'adam' : 'eve'} x={centre + side * gap} y={crest + 2} scale={S} frame={f} seed={side < 0 ? 3 : 7} pose={walker(side as -1 | 1, side < 0 ? 0 : 0.12)} silhouette={{...SIL, rimWidth: 4.5}} />
        ))}
        <Grass x={centre} y={crest + 30} height={74} spread={520 * S} blades={64} frame={f} seed={141} color="#161c2c" light="#343049" />
        {thread > 0 && threadFade > 0 && (
          <g data-element="one-thread" opacity={n(threadFade)} fill="none" strokeLinecap="round">
            {[-1, 1].map((side) => {
              const base: Pt = [centre + side * gap, crest - 300 * S];
              const path: Pt[] = [base, [base[0] + side * 92 * S, crest - 480 * S], [meet[0] + side * 72 * S, meet[1] + 18], [meet[0] - side * 34 * S, meet[1] + 6], meet];
              return (
                <g key={side}>
                  <path d={ribbon(path, [2, 13, 12, 8, 3], 44, Math.max(0.03, thread))} fill="#ffe3a4" opacity=".4" />
                  <path d={spline(path)} pathLength={1} strokeDasharray={`${n(thread)} 2`} stroke="#fff3cd" strokeWidth="3.2" />
                  <circle cx={n(along(path, thread).x)} cy={n(along(path, thread).y)} r="6" fill="#fffbe8" />
                </g>
              );
            })}
            <circle cx={n(meet[0])} cy={n(meet[1])} r={n(24 + merge * 76 + Math.sin(f * 0.12) * 5)} fill={`url(#${uid}-one)`} opacity={n(merge)} />
            {merge > 0 && merge < 1 && <circle cx={n(meet[0])} cy={n(meet[1])} r={n(30 + merge * 170)} stroke="#ffedbe" strokeWidth={n(4 * (1 - merge))} />}
          </g>
        )}
      </g>
      <g transform={T(1.3)}>
        <Flowers x={-W * 0.04} y={H * 0.93} width={W * 0.34} depth={H * 0.07} count={26} frame={f} seed={143} colors={['#c47b78', '#b88aa0', '#d9a066']} />
        <Flowers x={W * 0.72} y={H * 0.93} width={W * 0.32} depth={H * 0.07} count={24} frame={f} seed={147} colors={['#c47b78', '#b88aa0', '#d9a066']} />
        <BroadLeaves x={-W * 0.01} y={H * 1.07} size={vertical ? 1.35 : 1.75} frame={f} seed={149} tones={GREENS.night} />
        <BroadLeaves x={W * 1.01} y={H * 1.07} size={vertical ? 1.35 : 1.75} frame={f} seed={151} tones={GREENS.night} />
        <Grass x={W * 0.5} y={H * 1.015} height={H * 0.055} spread={W * 1.05} blades={90} frame={f} seed={153} color="#10182a" light="#2c2b43" />
      </g>
      <Motes width={W} height={H} frame={f} count={30} color="#ffdb9a" opacity={0.65} glow seed={41} top={H * 0.35} />
    </g>
  );
};

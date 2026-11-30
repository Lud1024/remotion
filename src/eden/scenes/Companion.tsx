import React from 'react';
import {layer, n, track, ramp, easeInOut, window01, hash, lerp} from '../../shared/animation/curves';
import {Sky, Ridge, Mist} from '../../shared/scenery/Sky';
import {Tree, Palm, Cover, Grass, Rock, BroadLeaves, Flowers, GREENS} from '../../shared/scenery/Plants';
import {Lake} from '../../shared/scenery/Water';
import {Motes} from '../../shared/scenery/Particles';
import {along, blob, ribbon, type Pt} from '../../shared/scenery/geometry';
import {Human} from '../../shared/characters/Human';
import {pose, mixPose} from '../../shared/characters/humanRig';
import {Quadruped, Rabbit, FlyingBird, PerchedBird, BIRDS} from '../../shared/characters/Animals';
import {walkProgress} from '../../shared/characters/gait';
import {ANATOMY} from '../../shared/characters/Animals';
import {LlamaLikeAnimal} from '../../creation/SceneCast';
import {Garden, Focus} from './GardenSet';
import {namingWalks, namingHops, birdLandings, namingRings} from '../blocking';
import {M} from '../timing';
import type {SceneProps} from './types';

const SITTING = pose({
  pelvis: [20, -92], torso: 13, turn: -0.62, tilt: -9,
  footL: [-118, -12], footR: [-54, -10], kneeL: 1, kneeR: 1,
  handL: [-86, -126], handR: [76, -78], elbowL: -0.8, elbowR: -0.7, wristL: 118, wristR: 82, gripL: 0.3, gripR: 0.15, toeL: -0.9, toeR: -0.9,
});

/** Scene 9 · a vast, quiet evening: the whole creation around one man on his own. */
export const Alone: React.FC<SceneProps> = ({uid, f, W, H, scene, vertical}) => {
  const start = scene.start;
  const horizon = vertical ? H * 0.43 : H * 0.55;
  const shore = vertical ? H * 0.645 : H * 0.82;
  const adam = vertical ? {x: W * 0.64, y: H * 0.662, s: 1.12} : {x: W * 0.66, y: H * 0.855, s: 1.04};
  // medium shot → survey of the good creation → long pull-back that leaves him small
  const shot = {
    x: track(f, [[start, adam.x - W / 2 - 40], [M.algoInteresante + 20, adam.x - W / 2 - 70], [M.buenaCreacion + 20, -W * 0.05], [M.noBueno - 18, W * 0.02], [M.solo + 20, 0]]),
    y: track(f, [[start, 20], [M.buenaCreacion + 20, -12], [M.noBueno - 18, 0], [M.solo + 20, -H * 0.014]]),
    zoom: track(f, [[start, 1.38], [M.algoInteresante + 24, 1.42], [M.buenaCreacion + 24, 1.14], [M.noBueno - 18, 1.18], [M.solo + 26, 0.93]]),
  };
  const T = (depth: number) => layer(shot, depth, W, H, horizon + H * 0.12);
  const lonely = ramp(f, M.noBueno - 8, M.solo + 10);
  const look = track(f, [[start, 0.15], [M.buenaCreacion - 10, 0.15], [M.buenaCreacion + 18, -0.9], [M.noBueno - 14, -0.9], [M.noBueno + 20, -0.2], [M.solo + 6, 0.1]]);
  const sigh = window01(f, M.noBueno + 20, M.solo + 40, 26, 30);
  const sunX = W * (vertical ? 0.28 : 0.31);
  const pair = (at: number, y: number, speed: number, seed: number, size: number) => {
    const x = -W * 0.1 + (f - at) * speed;
    return f > at && x < W * 1.2 ? (
      <>
        <FlyingBird x={x} y={y + Math.sin(f * 0.045 + seed) * 14} scale={size} frame={f} seed={seed} colors={BIRDS.dove} />
        <FlyingBird x={x - 62 * size * 1.6} y={y + 30 * size + Math.sin(f * 0.045 + seed - 0.8) * 14} scale={size * 0.92} frame={f + 4} seed={seed + 1} colors={BIRDS.dove} />
      </>
    ) : null;
  };
  return (
    <g data-set="evening-shore">
      <g transform={T(0.08)}>
        <Sky uid={uid} width={W} height={H} frame={f} stops={['#1c2c52', '#7a5f7c', '#f3ae74']} sun={{x: sunX, y: horizon - H * 0.05, r: Math.min(W, H) * 0.55, color: '#ffcf8f', disc: true}} rays={0.35 * (1 - lonely)} stars={0.55 * lonely} clouds={{y: horizon - H * 0.23, opacity: 0.2, color: '#f6b998'}} />
      </g>
      <g transform={T(0.18)}>
        <Ridge uid={uid} width={W} height={H} base={horizon - H * 0.012} amplitude={H * 0.17} seed={5} top="#4d4a74" bottom="#b4808a" rim="#ffc794" />
        <Ridge uid={uid} width={W} height={H} base={horizon + H * 0.008} amplitude={H * 0.08} seed={12} top="#2f3d58" bottom="#5c5a66" steps={16} />
      </g>
      <g transform={T(0.34)}>
        {Array.from({length: 30}, (_, i) => {
          const x = -W * 0.15 + (W * 1.3 * i) / 29;
          const clear = Math.abs(x - sunX) < W * 0.1 ? 0.35 : 1;
          const r = H * (0.014 + hash(i + 3) * 0.024) * clear;
          return <path key={i} d={blob(x, horizon + H * 0.014 - r * 0.6, r * 1.1, r * 1.25, i + 2, 0.3, 11)} fill={i % 2 ? '#1c343e' : '#27414a'} />;
        })}
      </g>
      <g transform={T(0.6)}>
        <Lake uid={uid} width={W} top={horizon + H * 0.022} bottom={H * 1.2} frame={f} colors={['#c98f80', '#152a47']} reflection={{x: sunX, color: '#ffd59a', strength: 0.55}} ripple={0.65} />
        {/* creation in pairs on the far bank, while he sits alone */}
        <path d={`M${-W * 0.3} ${horizon + H * 0.088}Q${W * 0.12} ${horizon + H * 0.05} ${W * 0.36} ${horizon + H * 0.088}Q${W * 0.12} ${horizon + H * 0.118} ${-W * 0.3} ${horizon + H * 0.115}Z`} fill="#17323a" />
        <Quadruped species="deer" x={W * (vertical ? 0.2 : 0.14)} y={horizon + H * 0.082} scale={vertical ? 0.42 : 0.44} frame={f} seed={3} graze={0.55 + 0.4 * Math.sin(f * 0.028)} tint={{color: '#17222f', amount: 0.45}} />
        <Quadruped species="deer" x={W * (vertical ? 0.37 : 0.235)} y={horizon + H * 0.087} scale={vertical ? 0.36 : 0.38} frame={f} seed={8} facing={-1} graze={0.55 - 0.4 * Math.sin(f * 0.028)} tint={{color: '#17222f', amount: 0.45}} />
        <Mist uid={uid} width={W} y={horizon + H * 0.05} thickness={H * 0.06} color="#f0c3b0" opacity={0.34} frame={f} seed={8} />
        {pair(M.buenaCreacion - 46, horizon - H * 0.17, W / 190, 3, 0.62)}
        {pair(M.noBueno - 52, horizon - H * 0.25, W / 230, 9, 0.46)}
      </g>
      <g transform={T(1)}>
        <path d={`M${-W * 0.4} ${shore + H * 0.075}C${W * 0.2} ${shore + H * 0.07} ${W * 0.38} ${shore - H * 0.012} ${W * 0.62} ${shore - H * 0.018}S${W * 1.02} ${shore + H * 0.004} ${W * 1.4} ${shore - H * 0.03}V${H * 1.5}H${-W * 0.4}Z`} fill="#1d3a38" />
        <path d={`M${W * 0.18} ${shore + H * 0.06}C${W * 0.34} ${shore + H * 0.01} ${W * 0.46} ${shore - H * 0.008} ${W * 0.62} ${shore - H * 0.012}`} stroke="#f0b088" strokeWidth="3" fill="none" opacity=".4" />
        <Tree x={W * (vertical ? 0.99 : 0.9)} y={shore + H * 0.004} size={vertical ? 0.95 : 1.28} frame={f} seed={27} shape="wide" tones={GREENS.dusk} />
        <Palm x={W * (vertical ? 0.06 : 0.955)} y={shore + H * 0.06} size={vertical ? 0.8 : 0.9} frame={f} seed={14} tones={GREENS.dusk} />
        <ellipse cx={n(adam.x)} cy={n(adam.y + 8)} rx={n(150 * adam.s)} ry={n(20 * adam.s)} fill="#06171d" opacity=".4" />
        <Rock x={adam.x + 24 * adam.s} y={adam.y - 40 * adam.s} rx={76 * adam.s} ry={44 * adam.s} seed={19} color="#4a4a58" light="#f0b48c" />
        <Human uid={`${uid}-adam`} kind="adam" x={adam.x} y={adam.y} scale={adam.s} frame={f} seed={3} breathing={1.2 + sigh * 1.8} pose={mixPose(SITTING, pose({tilt: 5, torso: 17, handL: [-80, -112]}, SITTING), lonely)} rim={{color: '#ffbd8a', from: -1}} tint={{color: '#2a2a52', amount: 0.16 + lonely * 0.1}}
          face={{gazeX: look, gazeY: track(f, [[start, 0.5], [M.buenaCreacion + 18, -0.75], [M.noBueno - 12, -0.6], [M.noBueno + 24, 0.85]]), smile: track(f, [[start, 0.5], [M.buenaCreacion + 20, 0.75], [M.noBueno + 20, 0.05], [M.solo + 10, -0.08]]), browTilt: lonely * 0.75, brow: 0.2, turn: lerp(-0.35, -0.55, window01(f, M.buenaCreacion, M.noBueno + 10, 24, 30)), closed: window01(f, M.solo + 8, M.solo + 30, 8, 10) * 0.9}} />
        <Cover x={adam.x + 28 * adam.s} y={adam.y + 36} width={180 * adam.s} height={108 * adam.s + 36} frame={f} seed={63} tones={GREENS.dusk} calm={lonely * 0.6} />
        <Grass x={adam.x + 120 * adam.s} y={adam.y + 24} height={86} spread={150} blades={30} frame={f} seed={65} color="#14312f" light="#66704c" />
        <Grass x={adam.x - 190 * adam.s} y={adam.y + 38} height={64} spread={170} blades={24} frame={f} seed={69} color="#14312f" light="#66704c" />
      </g>
      <g transform={T(1.3)}>
        <BroadLeaves x={-W * 0.02} y={H * 1.07} size={vertical ? 1.3 : 1.6} frame={f} seed={5} tones={GREENS.night} />
        <Grass x={W * 0.18} y={H * 1.02} height={H * 0.1} spread={W * 0.18} blades={34} frame={f} seed={77} color="#0a1f24" light="#233f3c" />
        <Grass x={W * 0.95} y={H * 1.02} height={H * 0.09} spread={W * 0.16} blades={28} frame={f} seed={79} color="#0a1f24" light="#233f3c" />
      </g>
      <Motes width={W} height={H} frame={f} count={22} color="#ffdca6" opacity={0.5} glow seed={17} top={H * 0.3} />
      <Focus uid={uid} W={W} H={H} x={adam.x - (adam.x - W / 2) * (1 - shot.zoom)} y={adam.y - 170} radius={W * (vertical ? 1 : 0.68)} amount={0.2 + lonely * 0.35} />
    </g>
  );
};

/** Scene 10 · animals walk, hop and fly in; he names them, and still stands apart. */
export const Naming: React.FC<SceneProps> = ({uid, f, W, H, scene, vertical}) => {
  const start = scene.start;
  const horizon = vertical ? H * 0.435 : H * 0.55;
  const walks = namingWalks(M);
  const unit = vertical ? 0.78 : 1;
  const adam = vertical ? {x: W * 0.215, y: H * 0.685, s: 1.0} : {x: W * 0.22, y: H * 0.9, s: 1.08};
  const place = vertical
    ? {sheep: {x: 0.5, y: 0.697, s: 0.98}, deer: {x: 0.7, y: 0.648, s: 0.78}, lion: {x: 0.59, y: 0.582, s: 0.64}, fox: {x: 0.8, y: 0.706, s: 0.82}, elephant: {x: 0.76, y: 0.538, s: 0.46}, llama: {x: 0.43, y: 0.548}}
    : {sheep: {x: 0.43, y: 0.895, s: 1.18}, deer: {x: 0.575, y: 0.815, s: 1.02}, lion: {x: 0.76, y: 0.84, s: 1.02}, fox: {x: 0.625, y: 0.915, s: 1.0}, elephant: {x: 0.75, y: 0.7, s: 0.68}, llama: {x: 0.46, y: 0.7}};
  const apart = ramp(f, M.peroEntre - 6, M.adecuada + 6, easeInOut);
  const shot = {
    x: track(f, [[start, -W * 0.14], [M.llevo + 6, -W * 0.11], [M.animalesCampo + 34, W * 0.025], [M.nombre + 6, -W * 0.008], [M.peroEntre, -W * 0.01], [M.adecuada + 24, adam.x - W / 2 + W * 0.08]]),
    y: track(f, [[start, 12], [M.animalesCampo + 34, -8], [M.peroEntre, 0], [M.adecuada + 24, -H * 0.012]]),
    zoom: track(f, [[start, 1.3], [M.llevo + 6, 1.25], [M.animalesCampo + 40, 1.03], [M.peroEntre, 1.06], [M.adecuada + 28, 1.3]]),
  };
  const walker = (species: 'sheep' | 'deer' | 'lion' | 'fox' | 'elephant', seed: number, graze = 0, look = 0) => {
    const spot = place[species];
    const plan = walks[species];
    const size = spot.s * (vertical ? 0.92 : 1);
    const distance = plan.strides * ANATOMY[species].stride * size;
    const x = W * spot.x + distance * (1 - walkProgress(plan, f));
    return <Quadruped species={species} x={x} y={H * spot.y} scale={size} frame={f} seed={seed} facing={-1} walk={plan} graze={graze} look={look} opacity={ramp(f, plan.from - 4, plan.from + 12)} />;
  };
  const attention = (at: number) => window01(f, at, at + 36, 10, 14) * 14;
  const rings = namingRings(M);
  const ringSpots = [place.sheep, place.deer, place.lion];
  const branch = vertical ? {x: W * 0.99, y: H * 0.43, len: W * 0.46} : {x: W * 1.0, y: H * 0.415, len: W * 0.27};
  const landings = birdLandings(M);
  const hop = namingHops(M).map((h) => ({...h, distance: -52 * unit}));
  const greet = ramp(f, M.nombre - 18, M.nombre + 4, easeInOut) * (1 - apart);
  const search = track(f, [[start, 0.85], [M.peroEntre - 4, 0.9], [M.peroEntre + 18, -0.9], [M.peroEntre + 46, 0.7], [M.adecuada + 4, 0.15]]);
  const down = ramp(f, M.adecuada - 6, M.adecuada + 22, easeInOut);
  const standing = pose({
    turn: 0.55, tilt: -3 + down * 9, torso: down * 3,
    handR: [lerp(78, 152, greet), lerp(-208, -318, greet) + Math.sin(f * 0.09) * 4 * greet], elbowR: lerp(-0.8, 0.9, greet), wristR: lerp(86, -22, greet), gripR: lerp(0.3, 0.02, greet),
    handL: [-68, -206],
  });
  return (
    <Garden uid={uid} f={f} W={W} H={H} shot={shot} light="morning" horizon={horizon} sunAt={{x: W * 0.56, y: horizon - H * 0.16}} rays={0.5} birds={0.7 * (1 - apart * 0.5)} butterflies={1}
      middle={
        <g transform={`translate(${n(W * place.llama.x)} ${n(H * place.llama.y)}) scale(-1 1)`}>
          <LlamaLikeAnimal x={0} y={0} scale={0.62 * unit} frame={f} seed={12} />
          <LlamaLikeAnimal x={-118 * unit} y={8} scale={0.42 * unit} frame={f} seed={21} juvenile />
        </g>
      }
    >
      {walker('elephant', 2, apart * 0.35)}
      {walker('lion', 5, apart * 0.4, attention(rings[2]) - apart * 4)}
      {walker('deer', 3, apart * 0.95, attention(rings[1]))}
      {rings.map((at, i) => {
        const u = (f - at) / 34;
        const hold = window01(f, at, M.peroEntre + 6, 10, 14);
        const spot = ringSpots[i];
        return hold > 0 ? (
          <g key={i} data-element="naming-ring">
            <ellipse cx={n(W * spot.x)} cy={n(H * spot.y + 4)} rx={n(112 * spot.s)} ry={n(20 * spot.s)} fill="none" stroke="#ffe39a" strokeWidth="3.5" opacity={n(hold * 0.75)} />
            {u > 0 && u < 1 && <ellipse cx={n(W * spot.x)} cy={n(H * spot.y + 4)} rx={n((112 + u * 90) * spot.s)} ry={n((20 + u * 20) * spot.s)} fill="none" stroke="#fff3c4" strokeWidth={n(4 * (1 - u))} opacity={n(1 - u)} />}
          </g>
        ) : null;
      })}
      {walker('sheep', 4, apart * 0.9, attention(rings[0]))}
      {walker('fox', 11, 0, -4 + apart * 10)}
      <Rabbit x={W * (vertical ? 0.94 : 0.9)} y={H * (vertical ? 0.738 : 0.958)} scale={vertical ? 0.9 : 1.05} frame={f} seed={6} facing={-1} hops={hop.map((h) => ({...h, distance: 52 * unit}))} />
      {/* a branch where the birds of the air arrive */}
      <path d={ribbon([[branch.x + 40, branch.y - 12], [branch.x - branch.len * 0.36, branch.y + 8], [branch.x - branch.len * 0.72, branch.y - 6], [branch.x - branch.len, branch.y + 12]], [34, 22, 14, 5], 24)} fill="#6c533a" />
      <BroadLeaves x={branch.x - 20} y={branch.y} size={0.7 * unit} frame={f} seed={81} tones={GREENS.meadow} count={7} spread={3.4} />
      <BroadLeaves x={branch.x - branch.len} y={branch.y + 14} size={0.3} frame={f} seed={83} tones={GREENS.meadow} count={5} spread={2.8} />
      {landings.map((at, i) => {
        const target: Pt = [branch.x - branch.len * [0.82, 0.58, 0.34][i], branch.y - [2, 4, 0][i]];
        const colors = [BIRDS.gold, BIRDS.blue, BIRDS.rose][i];
        const u = ramp(f, at - 44, at, easeInOut);
        if (f < at - 44) return null;
        if (f < at) {
          const path: Pt[] = [[W * (1.12 - i * 0.2), -H * 0.04], [target[0] + 220 - i * 150, target[1] - H * 0.2], [target[0] + 60, target[1] - 70], [target[0], target[1] - 24]];
          const p = along(path, u);
          return <FlyingBird key={i} x={p.x} y={p.y} scale={0.72 * unit} frame={f} seed={i + 5} colors={colors} facing={p.tx < 0 ? -1 : 1} bank={-18 * (1 - u)} />;
        }
        return <PerchedBird key={i} x={target[0]} y={target[1] - 8} scale={1.15 * unit} frame={f} seed={i + 12} colors={colors} facing={-1} />;
      })}
      <Human uid={`${uid}-adam`} kind="adam" x={adam.x} y={adam.y} scale={adam.s} frame={f} seed={3} pose={standing} rim={{color: '#fff0c4', from: 1}}
        face={{gazeX: search, gazeY: lerp(0.45, 0.95, down), smile: track(f, [[start, 0.6], [M.nombre, 1], [M.peroEntre + 20, 0.4], [M.adecuada + 18, -0.05]]), brow: track(f, [[start, 0.3], [M.nombre, 0.6], [M.adecuada + 10, 0.1]]), browTilt: down * 0.6, open: window01(f, M.nombre - 2, M.nombre + 30, 5, 8) * (0.18 + 0.14 * Math.sin(f * 0.7))}} />
      <Cover x={adam.x - 4 * adam.s} y={adam.y + 36} width={214 * adam.s} height={268 * adam.s + 36} frame={f} seed={87} tones={GREENS.meadow} flower="#fff0c8" />
      <Flowers x={adam.x + 110} y={adam.y - 6} width={W * 0.14} depth={46} count={14} frame={f} seed={89} />
      <Focus uid={uid} W={W} H={H} x={adam.x} y={adam.y - 320 * adam.s} radius={W * (vertical ? 0.95 : 0.6)} amount={0.44 * ramp(f, M.adecuada - 6, M.adecuada + 26)} />
    </Garden>
  );
};

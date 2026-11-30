import React from 'react';
import {n, track, ramp, easeInOut, window01} from '../../shared/animation/curves';
import {Tree, TreeOfLife, TreeOfKnowledge, BroadLeaves, Cover, GREENS} from '../../shared/scenery/Plants';
import {Quadruped, Rabbit, PerchedBird, BIRDS} from '../../shared/characters/Animals';
import {Human} from '../../shared/characters/Human';
import {pose, mixPose} from '../../shared/characters/humanRig';
import {LlamaLikeAnimal} from '../../creation/SceneCast';
import {FONT, BRAND} from '../../shared/tokens';
import {Garden, Focus} from './GardenSet';
import {layout} from '../layout';
import {M} from '../timing';
import type {SceneProps} from './types';

/** Scene 4 · the garden is revealed: the leaves part, the east brightens and life appears. */
export const EdenReveal: React.FC<SceneProps> = ({uid, f, W, H, scene, vertical}) => {
  const start = scene.start;
  const horizon = vertical ? H * 0.445 : H * 0.575;
  const open = ramp(f, start + 2, start + 52, easeInOut);
  const shot = {
    x: track(f, [[start, 0], [M.puso - 30, 0], [M.puso + 30, vertical ? -W * 0.05 : -W * 0.035], [M.crecer + 20, 0], [scene.end + 20, vertical ? 0 : W * 0.012]]),
    y: track(f, [[start, H * 0.07], [M.planto + 80, 0], [scene.end + 20, -H * 0.006]]),
    zoom: track(f, [[start, 1.42], [M.planto + 24, 1.24], [M.puso - 6, 1.08], [M.puso + 44, 1.13], [M.crecer + 34, 1.02], [scene.end + 20, 1.06]]),
  };
  const grove = track(f, [[start, 0.35], [M.planto - 4, 0.45], [M.planto + 72, 1]]);
  const unit = vertical ? 0.8 : 1;
  const adam = vertical ? {x: W * 0.4, y: H * 0.672, s: 1.02} : {x: W * 0.355, y: H * 0.915, s: 1.02};
  const arrive = ramp(f, M.puso - 16, M.puso + 14, easeInOut);
  const wonder = ramp(f, M.crecer - 8, M.crecer + 20, easeInOut);
  const looking = pose({turn: -0.35, tilt: -4, handL: [-74, -206], handR: [80, -214]});
  const watching = pose({turn: 0.62, tilt: -6, handR: [124, -290], elbowR: 1, wristR: -25, gripR: 0.05, handL: [-52, -212]});
  const featured = vertical
    ? [{x: 0.1, y: 0.64, s: 0.9, seed: 41}, {x: 0.89, y: 0.668, s: 0.98, seed: 47}, {x: 0.7, y: 0.565, s: 0.6, seed: 53}]
    : [{x: 0.095, y: 0.865, s: 1.16, seed: 41}, {x: 0.455, y: 0.735, s: 0.72, seed: 53}, {x: 0.79, y: 0.885, s: 1.22, seed: 47}, {x: 0.94, y: 0.77, s: 0.82, seed: 59}];
  const fruit = ramp(f, M.comerArboles - 22, M.comerArboles + 22);
  const column = window01(f, M.puso - 24, M.puso + 60, 20, 30);
  return (
    <Garden uid={uid} f={f} W={W} H={H} shot={shot} light="day" horizon={horizon}
      sunAt={{x: W * (vertical ? 0.78 : 0.82), y: track(f, [[start, horizon - H * 0.01], [M.oriente + 40, horizon - H * 0.15], [scene.end + 30, horizon - H * 0.17]]), disc: true}}
      rays={0.35 + 0.65 * ramp(f, M.oriente - 24, M.oriente + 20)} grove={grove} groveFruit={fruit} birds={ramp(f, start + 24, start + 70)} butterflies={ramp(f, M.planto, M.planto + 40)}
      middle={
        <>
          <Quadruped species="deer" x={W * (vertical ? 0.8 : 0.7)} y={horizon + H * 0.082} scale={0.52 * unit} frame={f} seed={6} facing={-1} graze={track(f, [[start, 1], [M.puso, 1], [M.puso + 22, 0.05], [M.puso + 74, 0.05], [M.puso + 100, 1]])} />
          <Quadruped species="sheep" x={W * (vertical ? 0.17 : 0.215)} y={horizon + H * 0.1} scale={0.48 * unit} frame={f} seed={9} graze={0.5 + 0.5 * Math.sin(f * 0.024)} />
          <Quadruped species="elephant" x={W * (vertical ? 0.31 : 0.46)} y={horizon + H * 0.044} scale={0.25 * unit} frame={f} seed={2} />
          <g transform={`translate(${n(W * (vertical ? 0.9 : 0.87))} ${n(horizon + H * 0.11)}) scale(-1 1)`}>
            <LlamaLikeAnimal x={0} y={0} scale={0.45 * unit} frame={f} seed={4} />
          </g>
        </>
      }
      front={
        <g transform={`translate(0 ${n((1 - open) * 8)})`}>
          {open < 1 && (
            <>
              <g transform={`translate(${n(-open * W * 0.62)} 0) rotate(${n(-open * 16)} ${W * 0.2} ${H})`}>
                <BroadLeaves x={W * 0.22} y={H * 1.04} size={vertical ? 3.5 : 3.7} frame={f} seed={31} tones={GREENS.deep} count={10} spread={2.2} />
                <BroadLeaves x={W * 0.42} y={H * 1.08} size={vertical ? 3 : 3.2} frame={f} seed={33} tones={GREENS.forest} count={8} spread={1.8} />
              </g>
              <g transform={`translate(${n(open * W * 0.62)} 0) rotate(${n(open * 16)} ${W * 0.8} ${H})`}>
                <BroadLeaves x={W * 0.79} y={H * 1.04} size={vertical ? 3.5 : 3.7} frame={f} seed={35} tones={GREENS.deep} count={10} spread={2.2} />
                <BroadLeaves x={W * 0.59} y={H * 1.09} size={vertical ? 2.9 : 3.1} frame={f} seed={37} tones={GREENS.forest} count={8} spread={1.8} />
              </g>
            </>
          )}
        </g>
      }
    >
      {featured.map((t, i) => (
        <Tree key={t.seed} x={W * t.x} y={H * t.y} size={t.s} frame={f} seed={t.seed} shape={i % 2 ? 'wide' : 'round'} tones={i % 2 ? GREENS.forest : GREENS.meadow} growth={ramp(f, M.crecer - 6 + i * 9, M.crecer + 50 + i * 9, easeInOut)} fruit={['#e9a94e', '#f1cf6a', '#c9707e', '#e6b45c'][i % 4]} fruitGrowth={ramp(f, M.comerArboles - 18 + i * 5, M.comerArboles + 20 + i * 5)} fruitGlow={window01(f, M.comerArboles - 4, M.comerArboles + 60, 10, 30)} />
      ))}
      {column > 0 && (
        <g opacity={n(column)}>
          <defs>
            <linearGradient id={`${uid}-column`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff0bd" stopOpacity="0" />
              <stop offset=".5" stopColor="#fff0bd" stopOpacity=".42" />
              <stop offset="1" stopColor="#fff0bd" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`M${adam.x - 90} 0H${adam.x + 90}L${adam.x + 170} ${adam.y}H${adam.x - 170}Z`} fill={`url(#${uid}-column)`} />
        </g>
      )}
      {arrive > 0 && (
        <>
          <Human uid={`${uid}-adam`} kind="adam" x={adam.x} y={adam.y + (1 - arrive) * 14} scale={adam.s} frame={f} seed={3} opacity={arrive} pose={mixPose(looking, watching, wonder)} rim={{color: '#ffe7b0', from: 1}}
            face={{smile: 0.75 + 0.25 * wonder, gazeX: track(f, [[M.puso - 16, -0.7], [M.puso + 20, -0.7], [M.puso + 34, 0.7], [M.crecer - 12, 0.2], [M.crecer + 14, 0.9]]), gazeY: -0.35 * wonder, brow: 0.35 + 0.5 * wonder, wide: wonder * 0.5}} />
          <g opacity={n(arrive)}>
            <Cover x={adam.x} y={adam.y + 40} width={226 * adam.s} height={274 * adam.s + 40} frame={f} seed={71} tones={GREENS.meadow} flower="#ffe3ad" />
          </g>
        </>
      )}
      <Rabbit x={W * (vertical ? 0.62 : 0.5)} y={horizon + H * (vertical ? 0.215 : 0.31)} scale={vertical ? 0.95 : 1.05} frame={f} seed={4} hops={[{from: M.crecer + 12, length: 17, distance: W * 0.045}, {from: M.crecer + 38, length: 17, distance: W * 0.045}]} />
      <PerchedBird x={W * (vertical ? 0.22 : 0.19)} y={horizon + H * (vertical ? 0.19 : 0.245)} scale={1.15} frame={f} seed={8} colors={BIRDS.rose} />
    </Garden>
  );
};

const TreeLabel: React.FC<{x: number; y: number; lines: string[]; appear: number; accent: string; size: number}> = ({x, y, lines, appear, accent, size}) => {
  if (appear <= 0) return null;
  const width = Math.max(...lines.map((l) => l.length)) * size * 0.66 + 44;
  const height = lines.length * size * 1.28 + 22;
  return (
    <g data-label="tree" transform={`translate(${n(x)} ${n(y + (1 - appear) * 16)})`} opacity={n(appear)}>
      <rect x={n(-width / 2)} y="0" width={n(width)} height={n(height)} rx="12" fill="#06121d" opacity=".76" />
      <rect x={n((-width / 2) * appear)} y="0" width={n(width * appear)} height="3.5" rx="1.75" fill={accent} />
      {lines.map((line, i) => (
        <text key={line} x="0" y={n(14 + size * 0.86 + i * size * 1.28)} textAnchor="middle" fontFamily={FONT} fontSize={size} fontWeight="700" letterSpacing="1.6" fill={BRAND.ivory}>
          {line}
        </text>
      ))}
    </g>
  );
};

/** Scene 5 · the two trees named, each with its own light, shape and treatment. */
export const NamedTrees: React.FC<SceneProps> = ({uid, f, W, H, scene, vertical}) => {
  const start = scene.start;
  const L = layout(W, H);
  const {life, knowledge, horizon} = L.trees;
  const a = ramp(f, M.arbolVida - 10, M.arbolVida + 14, easeInOut);
  const b = ramp(f, M.arbolConocimiento - 8, M.arbolConocimiento + 16, easeInOut);
  const both = ramp(f, M.arbolConocimiento + 44, M.arbolConocimiento + 70);
  const shot = {
    x: track(f, [[start, 0], [M.arbolVida - 20, 0], [M.arbolVida + 18, -W * 0.022], [M.arbolConocimiento - 8, -W * 0.018], [M.arbolConocimiento + 28, W * 0.026], [scene.end + 20, W * 0.006]]),
    y: track(f, [[start, 14], [M.arbolVida, 0], [scene.end + 20, -4]]),
    zoom: track(f, [[start, 1.14], [M.detalle + 40, 1.04], [M.arbolVida + 20, 1.07], [M.arbolConocimiento + 28, 1.07], [scene.end + 20, 1.015]]),
  };
  const labelY = (t: {y: number; s: number}) => t.y - 468 * t.s - (vertical ? 90 : 100);
  return (
    <Garden uid={uid} f={f} W={W} H={H} shot={shot} light="day" horizon={horizon} sunAt={{x: W * 0.64, y: horizon - H * 0.15}} rays={0.4} birds={0.55} butterflies={1}
      middle={
        <>
          <TreeOfLife uid={uid} x={life.x} y={life.y} size={life.s} frame={f} light={0.34 + 0.66 * a - 0.22 * b * (1 - both)} />
          <TreeOfKnowledge uid={uid} x={knowledge.x} y={knowledge.y} size={knowledge.s} frame={f} light={0.2 + 0.8 * b} />
        </>
      }
    >
      <Focus uid={`${uid}-a`} W={W} H={H} x={life.x} y={life.y - 220 * life.s} radius={W * (vertical ? 0.85 : 0.62)} amount={0.5 * a * (1 - b)} />
      <Focus uid={`${uid}-b`} W={W} H={H} x={knowledge.x} y={knowledge.y - 220 * knowledge.s} radius={W * (vertical ? 0.85 : 0.62)} amount={0.55 * b * (1 - both)} />
      <TreeLabel x={life.x} y={labelY(life) + 34} lines={['ÁRBOL DE LA VIDA']} appear={a} accent={BRAND.gold} size={vertical ? 30 : 31} />
      <TreeLabel x={knowledge.x} y={labelY(knowledge)} lines={['ÁRBOL DEL CONOCIMIENTO', 'DEL BIEN Y DEL MAL']} appear={b} accent="#c9aef5" size={vertical ? 28 : 31} />
    </Garden>
  );
};

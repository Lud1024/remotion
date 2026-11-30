import React from 'react';
import {layer, n, track, ramp, easeInOut, clamp} from '../../shared/animation/curves';
import {Mist} from '../../shared/scenery/Sky';
import {TreeOfLife, TreeOfKnowledge, BroadLeaves, GREENS} from '../../shared/scenery/Plants';
import {Motes} from '../../shared/scenery/Particles';
import {Garden, Focus} from './GardenSet';
import {layout} from '../layout';
import {M} from '../timing';
import type {SceneProps} from './types';

/** Scene 1 · two special trees emerge from the dark, one after the other. */
export const TwoTrees: React.FC<SceneProps> = ({uid, f, W, H, vertical}) => {
  const L = layout(W, H);
  const first = ramp(f, M.primerArbol - 26, M.primerArbol + 18);
  const second = ramp(f, M.dosArboles - 10, M.dosArboles + 22);
  const shot = {
    x: track(f, [[0, vertical ? -W * 0.1 : W * 0.05], [M.primerArbol, vertical ? -W * 0.1 : W * 0.03], [M.dosArboles + 40, 0], [300, 0]]),
    y: track(f, [[0, 26], [M.dosArboles + 40, 0], [300, -6]]),
    zoom: track(f, [[0, 1.2], [M.primerArbol, 1.15], [M.dosArboles + 42, 1.02], [300, 1.0]]),
  };
  const ring = (at: number, x: number, y: number, color: string) => {
    const u = (f - at) / 40;
    return u > 0 && u < 1 ? <ellipse cx={n(x)} cy={n(y)} rx={n(40 + u * 230)} ry={n(8 + u * 40)} fill="none" stroke={color} strokeWidth={n(4 * (1 - u))} opacity={n(1 - u)} /> : null;
  };
  const veil = (key: string, x: number, y: number, s: number, amount: number) => (
    <ellipse cx={n(x)} cy={n(y - 205 * s)} rx={n(330 * s)} ry={n(300 * s)} fill={`url(#${uid}-veil)`} opacity={n(amount)} key={key} />
  );
  const {life, knowledge, horizon} = L.hook;
  return (
    <Garden uid={uid} f={f} W={W} H={H} shot={shot} light="mystery" horizon={horizon} sunAt={{x: W * (vertical ? 0.5 : 0.69), y: horizon - H * 0.06, r: Math.min(W, H) * 0.5, opacity: 0.2 + 0.5 * second}} stars={0.8} woods river
      middle={
        <>
          <defs>
            <radialGradient id={`${uid}-veil`}>
              <stop offset=".35" stopColor="#06111c" stopOpacity=".93" />
              <stop offset=".72" stopColor="#06111c" stopOpacity=".62" />
              <stop offset="1" stopColor="#06111c" stopOpacity="0" />
            </radialGradient>
          </defs>
          <TreeOfLife uid={uid} x={life.x} y={life.y} size={life.s} frame={f} light={0.08 + 0.92 * first} />
          {veil('a', life.x, life.y, life.s, 1 - first * 0.97)}
          <TreeOfKnowledge uid={uid} x={knowledge.x} y={knowledge.y} size={knowledge.s} frame={f} light={0.06 + 0.94 * second} />
          {veil('b', knowledge.x, knowledge.y, knowledge.s, 1 - second * 0.97)}
          {ring(M.primerArbol - 4, life.x, life.y + 6, '#ffe0a0')}
          {ring(M.dosArboles, knowledge.x, knowledge.y + 6, '#cbb2ff')}
          <Mist uid={uid} width={W} y={life.y + 12} thickness={H * 0.12} color="#8fb4b6" opacity={0.55 - second * 0.25} frame={f * 1.5} seed={9} />
        </>
      }
    />
  );
};


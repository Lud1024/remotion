import React from 'react';
import {n, track, ramp, easeInOut, window01, hash, lerp} from '../../shared/animation/curves';
import {TreeOfKnowledge, TreeOfLife, Cover, Shrub, Grass, Flowers, GREENS} from '../../shared/scenery/Plants';
import {FallingLeaf} from '../../shared/scenery/Particles';
import {leafPath} from '../../shared/scenery/geometry';
import {Human} from '../../shared/characters/Human';
import {pose, mixPose} from '../../shared/characters/humanRig';
import {Quadruped} from '../../shared/characters/Animals';
import {FONT, BRAND} from '../../shared/tokens';
import {Garden, Focus, Grade} from './GardenSet';
import {layout} from '../layout';
import {M} from '../timing';
import type {SceneProps} from './types';

type Icon = 'garden' | 'care' | 'word';
const RecapIcon: React.FC<{kind: Icon}> = ({kind}) => (
  <g fill="none" stroke={BRAND.gold} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
    {kind === 'garden' && <path d="M0 18V2M0 6C-16 8 -22 -6 -13 -13C-14 -24 4 -28 9 -18C22 -18 22 4 0 6M-14 18H14" />}
    {kind === 'care' && <path d="M0 4V-8M0 -5C-12 -5 -15 -14 -14 -19C-4 -19 0 -13 0 -5M0 -9C10 -9 15 -16 14 -22C5 -22 0 -17 0 -9M-21 5Q-17 20 0 20Q17 20 21 5" />}
    {kind === 'word' && <path d="M0 -14C-8 -21 -17 -19 -21 -17V15C-14 12 -7 13 0 19C7 13 14 12 21 15V-17C17 -19 8 -21 0 -14V19" />}
  </g>
);

/** Scene 14 · the chapter in three points, each arriving with its own words. */
export const Recap: React.FC<SceneProps> = ({uid, f, W, H, scene, vertical}) => {
  const start = scene.start;
  const L = layout(W, H);
  const horizon = vertical ? H * 0.47 : H * 0.57;
  const spot = vertical ? {x: W * 0.6, y: H * 0.668, s: 0.76} : {x: W * 0.44, y: H * 0.885, s: 0.82};
  const shot = {
    x: track(f, [[start, W * 0.022], [scene.end + 20, -W * 0.012]]),
    y: track(f, [[start, -6], [scene.end + 20, 4]]),
    zoom: track(f, [[start, 1.0], [scene.end + 20, 1.07]]),
  };
  const tend = ramp(f, M.teniaResponsabilidad - 26, M.teniaResponsabilidad + 8, easeInOut);
  const heed = ramp(f, M.recibioInstruccion - 22, M.recibioInstruccion + 10, easeInOut);
  const kneel = pose({pelvis: [-10, -134], torso: 24, turn: 0.72, tilt: -2, footL: [-124, -16], footR: [66, -12], kneeL: -1, kneeR: -1, handL: [108, -88], handR: [140, -84], elbowL: 0.75, elbowR: 0.7, wristL: 62, wristR: 52, toeL: -0.9, toeR: 0.9});
  const stand = pose({turn: 0.3, handR: [76, -208], handL: [-70, -206]});
  const adamPose = mixPose(mixPose(stand, {...kneel, handL: [108 + Math.sin(f * 0.19) * 10, -88 + Math.cos(f * 0.19) * 8]}, tend), pose({turn: 0.65, tilt: 4}, stand), heed);
  const items: {at: number; kind: Icon; lines: [string, string]}[] = [
    {at: M.vivia, kind: 'garden', lines: ['VIVÍA EN', 'EL HUERTO']},
    {at: M.teniaResponsabilidad, kind: 'care', lines: ['TENÍA UNA', 'RESPONSABILIDAD']},
    {at: M.recibioInstruccion, kind: 'word', lines: ['HABÍA RECIBIDO', 'UNA INSTRUCCIÓN']},
  ];
  const know = vertical ? {x: W * 0.86, y: H * 0.575, s: 0.62} : {x: W * 0.69, y: H * 0.76, s: 0.78};
  return (
    <g>
    <Garden uid={uid} f={f} W={W} H={H} shot={shot} light="golden" horizon={horizon} sunAt={{x: W * (vertical ? 0.1 : 0.47), y: horizon - H * 0.12, disc: true}} rays={0.65} birds={0.75} butterflies={1}
      middle={
        <>
          <TreeOfLife uid={uid} x={W * (vertical ? 0.33 : 0.305)} y={horizon + H * 0.085} size={vertical ? 0.44 : 0.52} frame={f} light={0.75} />
          <TreeOfKnowledge uid={uid} x={know.x} y={know.y} size={know.s} frame={f} light={0.3 + 0.7 * heed} />
          <Quadruped species="deer" x={W * (vertical ? 0.16 : 0.585)} y={horizon + H * (vertical ? 0.085 : 0.1)} scale={vertical ? 0.36 : 0.44} frame={f} seed={14} graze={0.5 + 0.5 * Math.sin(f * 0.03)} />
        </>
      }
    >
      <Human uid={`${uid}-adam`} kind="adam" x={spot.x - 76 * spot.s} y={spot.y} scale={spot.s} frame={f} seed={3} pose={adamPose} rim={{color: '#ffd58c', from: -1}}
        face={{smile: lerp(0.95, 0.45, heed), gazeX: lerp(0.7, 0.95, heed), gazeY: lerp(0.1, 0.8, tend) - heed * 1.1}} />
      <Human uid={`${uid}-eve`} kind="eve" x={spot.x + 156 * spot.s} y={spot.y - 8} scale={spot.s} frame={f} seed={7} pose={pose({turn: lerp(-0.45, 0.4, heed), tilt: -3, handL: [-56, -208], handR: [54, -206]})} rim={{color: '#ffd58c', from: -1}}
        face={{smile: lerp(1, 0.55, heed), gazeX: lerp(-0.8, 0.85, heed), gazeY: lerp(0.6, -0.3, heed)}} />
      <g transform={`translate(${n(spot.x + 50 * spot.s)} ${n(spot.y - 52 * spot.s)}) scale(${n(spot.s * (0.6 + 0.5 * tend))})`}>
        <path d="M0 4Q-3 -18 1 -38" stroke="#4d8a46" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d={leafPath(0, -26, 28, -2.55, 0.42)} fill="#78b455" />
        <path d={leafPath(1, -32, 30, -0.55, 0.42)} fill="#93c968" />
      </g>
      <Cover x={spot.x - 92 * spot.s} y={spot.y + 32} width={214 * spot.s} height={270 * spot.s + 32} frame={f} seed={161} tones={GREENS.meadow} flower="#fff0c8" />
      <Cover x={spot.x + 158 * spot.s} y={spot.y + 30} width={208 * spot.s} height={288 * spot.s + 30} frame={f} seed={163} tones={GREENS.forest} flower="#ffd9cc" />
      <Grass x={spot.x + 40} y={spot.y + 36} height={70} spread={420 * spot.s} blades={50} frame={f} seed={165} />
    </Garden>
      <g data-element="recap">
        {items.map((item, i) => {
          const appear = ramp(f, item.at - 6, item.at + 12, easeInOut);
          if (appear <= 0) return null;
          const y = L.recap.y + i * L.recap.gap;
          const height = vertical ? 106 : 102;
          const lit = window01(f, item.at - 2, item.at + 40, 6, 20);
          return (
            <g key={item.kind} transform={`translate(${n(L.recap.x + (1 - appear) * 46)} ${n(y)})`} opacity={n(appear)}>
              <rect width={n(L.recap.w)} height={height} rx="18" fill="#06131d" opacity=".8" />
              <rect width={n(L.recap.w)} height={height} rx="18" fill="none" stroke={BRAND.gold} strokeWidth={n(1.5 + lit * 2)} opacity={n(0.42 + lit * 0.5)} />
              <g transform={`translate(62 ${height / 2}) scale(${n(1 + lit * 0.12)})`}>
                <circle r="34" fill={BRAND.leaf} />
                <RecapIcon kind={item.kind} />
              </g>
              {item.lines.map((line, k) => (
                <text key={line} x="118" y={height / 2 - 8 + k * (vertical ? 36 : 34)} fontFamily={FONT} fontWeight="700" fontSize={vertical ? 32 : 30} letterSpacing="1.2" fill={BRAND.ivory}>
                  {line}
                </text>
              ))}
            </g>
          );
        })}
      </g>
    </g>
  );
};

/** Scene 15 · the question that opens the next chapter. No serpent, no disobedience yet. */
export const NextChapter: React.FC<SceneProps> = ({uid, f, W, H, scene, vertical}) => {
  const start = scene.start;
  const L = layout(W, H);
  const tree = L.teaserTree;
  const horizon = vertical ? H * 0.47 : H * 0.6;
  const tense = ramp(f, M.queSucederia + 10, M.prueba + 20);
  const gust = window01(f, M.prueba - 16, M.esaParte + 40, 20, 40);
  const card = ramp(f, M.esaParte + 2, M.esaParte + 24, easeInOut);
  const firm = ramp(f, M.siguienteCapitulo - 4, M.siguienteCapitulo + 14);
  const shot = {
    x: track(f, [[start, 0], [M.prueba, vertical ? 0 : W * 0.035], [M.esaParte + 30, 0], [M.close + 30, 0]]),
    y: track(f, [[start, 0], [M.prueba + 10, -H * 0.02], [M.close + 30, -H * 0.012]]),
    zoom: track(f, [[start, 1.02], [M.queSucederia + 40, 1.08], [M.prueba + 22, 1.2], [M.esaParte + 40, 1.1], [M.close + 30, 1.16]]),
  };
  const sway = Math.sin(f * 0.21) * 0.9 * gust;
  return (
    <g>
    <Garden uid={uid} f={f} W={W} H={H} shot={shot} light="dusk" horizon={horizon} sunAt={{x: W * (vertical ? 0.82 : 0.9), y: horizon - H * lerp(0.09, 0.02, tense), disc: true}} rays={0.4 * (1 - tense)} stars={0.55 * tense} calm={0.4 - gust * 0.4}
      middle={
        <>
          <TreeOfLife uid={uid} x={W * (vertical ? 0.13 : 0.31)} y={horizon + H * (vertical ? 0.062 : 0.075)} size={vertical ? 0.36 : 0.46} frame={f} light={0.55 - 0.3 * tense} />
          <Grade W={W} H={H} color="#08142e" amount={tense * 0.34} />
          {/* the shadow lengthens towards the viewer */}
          <path d={`M${tree.x - 130 * tree.s} ${tree.y}Q${tree.x - 90} ${tree.y + H * 0.1 * tense} ${tree.x - W * 0.24 * tense} ${tree.y + H * 0.2 * tense}H${tree.x + W * 0.02}Q${tree.x + 100 * tree.s} ${tree.y + 40} ${tree.x + 140 * tree.s} ${tree.y}Z`} fill="#030a17" opacity={n(0.34 * tense)} />
          <g transform={`rotate(${n(sway)} ${tree.x} ${tree.y})`}>
            <TreeOfKnowledge uid={uid} x={tree.x} y={tree.y} size={tree.s} frame={f * (1 + gust * 0.35)} light={0.55 + 0.45 * tense} calm={0.25 * (1 - gust)} />
          </g>
        </>
      }
    >
      {Array.from({length: 7}, (_, i) => (
        <FallingLeaf key={i} frame={f} from={M.prueba - 24 + i * 13} length={70 + hash(i) * 40} x={tree.x + (hash(i + 3) - 0.5) * 300 * tree.s} y={tree.y - (250 + hash(i + 9) * 80) * tree.s} drop={(260 + hash(i + 5) * 90) * tree.s} sway={70 + hash(i + 2) * 70} size={24 + hash(i + 4) * 14} color={i % 2 ? '#4f8a80' : '#7d6a9e'} />
      ))}
      <Grass x={tree.x} y={tree.y + 46} height={60} spread={500} blades={50} frame={f * (1 + gust)} seed={171} color="#123039" light="#4d6458" />
      <Shrub x={W * (vertical ? 0.93 : 0.93)} y={tree.y + 60} width={W * (vertical ? 0.24 : 0.14)} height={H * (vertical ? 0.07 : 0.14)} frame={f} seed={173} tones={GREENS.dusk} />
      <Focus uid={uid} W={W} H={H} x={tree.x} y={tree.y - 250 * tree.s} radius={W * (vertical ? 0.95 : 0.64)} amount={0.2 + tense * 0.52} />
      {gust > 0 && (
        <g data-element="wind" fill="none" stroke="#d9ccf5" strokeLinecap="round">
          {Array.from({length: 5}, (_, i) => {
            const u = ((((f - M.prueba + i * 17) % 58) + 58) % 58) / 58;
            const y = tree.y - (90 + i * 92) * tree.s;
            const x = tree.x + (320 - u * 760) * tree.s;
            return <path key={i} d={`M${n(x + 190 * tree.s)} ${n(y)}C${n(x + 110 * tree.s)} ${n(y - 34)} ${n(x + 70 * tree.s)} ${n(y + 30)} ${n(x)} ${n(y - 4)}`} strokeWidth={n(2 + (i % 2))} opacity={n(gust * Math.sin(Math.PI * u) * 0.26)} />;
          })}
        </g>
      )}
    </Garden>
      {card > 0 && (
        <g data-element="next-episode" transform={`translate(${n(vertical ? W / 2 : W * 0.245)} ${n((vertical ? H * 0.598 : H * 0.42) + (1 - card) * 26)})`} opacity={n(card)}>
          <rect x={vertical ? -330 : -330} y="0" width="660" height={vertical ? 188 : 210} rx="22" fill="#050f1b" opacity=".82" />
          <rect x="-330" y="0" width="660" height={vertical ? 188 : 210} rx="22" fill="none" stroke={BRAND.gold} strokeWidth="2" opacity={n(0.4 + 0.55 * firm)} />
          <text y={vertical ? 54 : 62} textAnchor="middle" fontFamily={FONT} fontWeight="600" fontSize={vertical ? 28 : 28} letterSpacing="7" fill={BRAND.gold}>PRÓXIMO EPISODIO</text>
          <rect x={n(-75 * card)} y={vertical ? 74 : 84} width={n(150 * card)} height="3" rx="1.5" fill={BRAND.gold} opacity=".8" />
          <text y={vertical ? 150 : 166} textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize={vertical ? 74 : 84} letterSpacing="3" fill={BRAND.ivory}>GÉNESIS 3</text>
        </g>
      )}
    </g>
  );
};

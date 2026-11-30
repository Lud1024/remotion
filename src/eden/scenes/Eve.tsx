import React from 'react';
import {n, track, ramp, easeInOut, window01, hash, lerp, clamp, TAU} from '../../shared/animation/curves';
import {Cover, Grass, Flowers, BroadLeaves, GREENS} from '../../shared/scenery/Plants';
import {along, ribbon, spline, type Pt} from '../../shared/scenery/geometry';
import {Human} from '../../shared/characters/Human';
import {pose, mixPose, bodyCapsules, skeleton} from '../../shared/characters/humanRig';
import {Garden, Focus, Grade} from './GardenSet';
import {LYING} from './Formation';
import {M} from '../timing';
import type {SceneProps} from './types';

const DROWSY = pose({
  pelvis: [-10, -104], torso: -12, turn: 0.35, tilt: 14,
  footL: [128, -16], footR: [96, -14], kneeL: -1, kneeR: -1,
  handL: [-104, -22], handR: [60, -150], elbowL: -0.9, elbowR: 0.7, wristL: 120, wristR: 40, gripL: 0.2, gripR: 0.3, toeL: 0.8, toeR: 0.8,
});
const WAKING = pose({
  pelvis: [4, -60], torso: -40, turn: 0.55, tilt: 22,
  footL: [214, -22], footR: [140, -14], kneeL: -0.2, kneeR: -1,
  handL: [-182, -6], handR: [98, -124], elbowL: -1, elbowR: 0.7, wristL: 168, wristR: 25, gripL: 0.05, gripR: 0.25, toeL: 0.9, toeR: 0.9,
});
const PRESENTED = pose({turn: -0.55, tilt: -5, handL: [-62, -208], handR: [58, -206]});

const EVE_POINTS = (() => {
  const capsules = bodyCapsules('eve', PRESENTED);
  return Array.from({length: 420}, (_, i) => {
    const c = capsules[Math.floor(hash(i * 3 + 9) * capsules.length)];
    const u = hash(i * 7 + 1);
    const r = (c.ra + (c.rb - c.ra) * u) * Math.sqrt(hash(i * 11 + 5));
    const a = hash(i * 13 + 2) * TAU;
    return [c.a[0] + (c.b[0] - c.a[0]) * u + Math.cos(a) * r, c.a[1] + (c.b[1] - c.a[1]) * u + Math.sin(a) * r] as Pt;
  });
})();

/** Scene 11 · deep sleep, and the woman formed: told only with light, never anatomy. */
export const DeepSleep: React.FC<SceneProps> = ({uid, f, W, H, scene, vertical}) => {
  const start = scene.start;
  const ground = vertical ? H * 0.716 : H * 0.862;
  const horizon = vertical ? H * 0.44 : H * 0.545;
  const adam = vertical ? {x: W * 0.47, y: ground, s: 1.34} : {x: W * 0.315, y: ground, s: 1.18};
  const eve = vertical ? {x: W * 0.66, y: H * 0.605, s: 1.04} : {x: W * 0.715, y: H * 0.93, s: 1.14};
  const lieDown = ramp(f, M.sueno - 8, M.sueno + 40, easeInOut);
  const wake = ramp(f, M.presento + 12, scene.end + 14, easeInOut);
  const eyesShut = ramp(f, M.sueno + 4, M.sueno + 34) * (1 - ramp(f, M.presento + 14, M.presento + 28));
  const night = ramp(f, start, M.sueno + 30);
  const dawn = ramp(f, M.formoMujer + 14, M.presento + 22, easeInOut);
  const first = mixPose(DROWSY, LYING, lieDown);
  const body = wake > 0 ? mixPose(LYING, WAKING, wake) : first;
  const shot = {
    x: track(f, [[start, vertical ? 0 : -W * 0.12], [M.sueno + 20, vertical ? 0 : -W * 0.13], [M.costillas + 6, vertical ? 0 : -W * 0.05], [M.formoMujer + 20, vertical ? W * 0.03 : W * 0.03], [M.presento + 30, 0]]),
    y: track(f, [[start, 0], [M.sueno + 30, 18], [M.formoMujer, -6], [M.presento + 30, 0]]),
    zoom: track(f, [[start, 1.12], [M.sueno + 40, 1.24], [M.costillas + 10, 1.16], [M.formoMujer + 24, 1.07], [scene.end + 20, 1.04]]),
  };
  // the light leaves his side as an abstract ribbon and gathers where she will stand
  const bones = skeleton('adam', LYING);
  const from: Pt = [adam.x + bones.at(86, 20)[0] * adam.s, adam.y + bones.at(86, 20)[1] * adam.s];
  const to: Pt = [eve.x, eve.y - 300 * eve.s];
  const arc: Pt[] = [from, [from[0] + (to[0] - from[0]) * 0.12, from[1] - H * (vertical ? 0.13 : 0.3)], [from[0] + (to[0] - from[0]) * 0.55, Math.min(from[1], to[1]) - H * (vertical ? 0.11 : 0.24)], [lerp(from[0], to[0], 0.9), to[1] - 110], to];
  const draw = ramp(f, M.costillas - 14, M.formoMujer + 6, easeInOut);
  const ribbonOpacity = ramp(f, M.costillas - 14, M.costillas) * (1 - ramp(f, M.formoMujer + 18, M.presento + 6));
  const weave = ramp(f, M.formoMujer - 6, M.formoMujer + 20, easeInOut);
  const solid = ramp(f, M.presento - 8, M.presento + 16, easeInOut);
  return (
    <Garden uid={uid} f={f} W={W} H={H} shot={shot} light="night" horizon={horizon} stars={0.95 * (1 - dawn * 0.8)} sunAt={{x: W * 0.84, y: horizon - H * lerp(0.27, 0.07, dawn), r: Math.min(W, H) * lerp(0.17, 0.62, dawn), disc: dawn < 0.35, opacity: 0.75}} calm={0.55} groveFruit={0.5}>
      <Grade W={W} H={H} color="#c47b62" amount={0.24 * (1 - night)} />
      <defs>
        <linearGradient id={`${uid}-sunrise`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a4b8e" />
          <stop offset=".5" stopColor="#ff9f6e" />
          <stop offset="1" stopColor="#ffd27d" />
        </linearGradient>
      </defs>
      {dawn > 0 && (
        <>
          <rect x={-W * 0.4} y={-H * 0.1} width={W * 1.8} height={H * 1.2} fill={`url(#${uid}-sunrise)`} opacity={n(dawn * 0.62)} style={{mixBlendMode: 'soft-light'}} />
          <rect x={-W * 0.4} y={-H * 0.1} width={W * 1.8} height={H * 1.2} fill={`url(#${uid}-sunrise)`} opacity={n(dawn * 0.2)} style={{mixBlendMode: 'screen'}} />
        </>
      )}
      <defs>
        <radialGradient id={`${uid}-glow`}>
          <stop offset="0" stopColor="#fff6d2" stopOpacity=".95" />
          <stop offset=".4" stopColor="#ffd98a" stopOpacity=".34" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* bed of grass */}
      <ellipse cx={n(adam.x)} cy={n(adam.y - 14)} rx={n(330 * adam.s)} ry={n(46 * adam.s)} fill="#123238" />
      <Grass x={adam.x} y={adam.y - 56} height={64} spread={600 * adam.s} blades={90} frame={f} seed={101} color="#17403e" light="#3f6e5e" calm={0.7} />
      <Human uid={`${uid}-adam`} kind="adam" x={adam.x} y={adam.y} scale={adam.s} frame={f} seed={3} pose={body} breathing={1.1 + lieDown * 1.5 * (1 - wake)} rim={{color: dawn > 0.4 ? '#ffd9a0' : '#a9ccff', from: 1}} tint={{color: '#102a52', amount: 0.34 * night * (1 - dawn * 0.75)}}
        face={{closed: eyesShut, smile: track(f, [[start, 0.35], [M.sueno + 30, 0.35], [M.presento + 20, 0.4], [scene.end, 1]]), gazeX: wake * 0.95, gazeY: lerp(0.4, -0.4, wake), brow: wake * 0.7, wide: wake * 0.8, turn: wake * 0.4}} />
      <Cover x={adam.x + 22 * adam.s} y={adam.y + 30} width={180 * adam.s} height={120 * adam.s + 30} frame={f} seed={103} tones={dawn > 0.5 ? GREENS.dusk : GREENS.night} flower="#c9dcff" calm={0.7} />
      <Grass x={adam.x - 70 * adam.s} y={adam.y + 24} height={46} spread={500 * adam.s} blades={50} frame={f} seed={107} color="#0e2c30" light="#2c554e" calm={0.7} />
      {ribbonOpacity > 0 && (
        <g data-element="forming-light" opacity={n(ribbonOpacity)} fill="none">
          <circle cx={n(from[0])} cy={n(from[1])} r={n(46 + 22 * Math.sin(f * 0.16))} fill={`url(#${uid}-glow)`} />
          <path d={ribbon(arc, [4, 24, 30, 20, 10], 56, Math.max(0.02, draw))} fill="#ffe3a0" opacity=".28" />
          {[-1, 1].map((k) => (
            <path key={k} d={spline(arc.map(([x, y], i) => [x, y + (i && i < arc.length - 1 ? Math.sin(f * 0.11 + i * 2 + k) * 18 + k * 12 : 0)] as Pt))} pathLength={1} strokeDasharray={`${n(draw)} 2`} stroke="#fff3cb" strokeWidth={k > 0 ? 3.4 : 2} strokeLinecap="round" opacity=".85" />
          ))}
          {Array.from({length: 36}, (_, i) => {
            const u = ((f * (0.012 + hash(i) * 0.01) + hash(i + 5)) % 1) * draw;
            const p = along(arc, u);
            return <circle key={i} cx={n(p.x - p.ty * (hash(i + 2) - 0.5) * 44)} cy={n(p.y + p.tx * (hash(i + 2) - 0.5) * 44)} r={n(1.5 + hash(i + 9) * 2.8)} fill="#fff6d6" stroke="none" />;
          })}
        </g>
      )}
      {weave > 0 && <ellipse cx={n(eve.x)} cy={n(eve.y - 270 * eve.s)} rx={n(210 * eve.s)} ry={n(330 * eve.s)} fill={`url(#${uid}-glow)`} opacity={n(weave * 0.62 * (1 - solid * 0.55))} />}
      <g transform={`translate(${n(eve.x)} ${n(eve.y)}) scale(${eve.s})`}>
        {weave > 0 && solid < 1 && (
          <>
            <Human uid={`${uid}-light`} kind="eve" x={0} y={0} scale={1} frame={f} seed={7} pose={PRESENTED} opacity={weave * (1 - solid)} silhouette={{fill: '#fff0c2', rim: '#ffd27a', rimWidth: 5}} />
            {EVE_POINTS.map(([tx, ty], i) => {
              const at = M.formoMujer - 12 + hash(i + 3) * 20 + (1 - clamp(-ty / 480)) * 8;
              const u = clamp((f - at) / 22);
              if (u <= 0 || (u >= 1 && weave >= 1)) return null;
              const a = hash(i + 21) * TAU + u * 3.2;
              const spread = (1 - easeInOut(u)) * (90 + hash(i + 8) * 190);
              return <circle key={i} cx={n(tx + Math.cos(a) * spread)} cy={n(ty + Math.sin(a) * spread * 0.7)} r={n(1.2 + hash(i + 4) * 2.2)} fill={i % 3 ? '#fff4cc' : '#ffd27a'} opacity={n(0.35 + 0.65 * (1 - u * 0.4))} />;
            })}
          </>
        )}
      </g>
      {solid > 0 && (
        <Human uid={`${uid}-eve`} kind="eve" x={eve.x} y={eve.y} scale={eve.s} frame={f} seed={7} opacity={solid} pose={PRESENTED} rim={{color: '#ffe2ab', from: 1}} tint={{color: '#ffdf9c', amount: (1 - ramp(f, M.presento, scene.end)) * 0.28}}
          face={{closed: 1 - ramp(f, M.presento + 6, M.presento + 16), smile: 0.55 + 0.45 * ramp(f, M.presento + 18, scene.end), gazeX: -0.75, gazeY: 0.45, browTilt: 0.2, brow: 0.35}} />
      )}
      <g opacity={n(ramp(f, M.costillas, M.formoMujer))}>
        <Cover x={eve.x - 4 * eve.s} y={eve.y + 34} width={208 * eve.s} height={288 * eve.s + 34} frame={f} seed={109} tones={dawn > 0.5 ? GREENS.dawn : GREENS.night} flower="#ffe7c2" />
      </g>
      <Flowers x={W * 0.42} y={ground - 10} width={W * 0.18} depth={70} count={18} frame={f} seed={111} colors={['#c9dcff', '#ffe9bd', '#e6d2ff']} open={0.55 + 0.45 * dawn} />
      <Focus uid={uid} W={W} H={H} x={lerp(adam.x, W / 2, dawn)} y={ground - 180} radius={W * (vertical ? 1.05 : 0.72)} amount={0.46 * night * (1 - dawn * 0.6)} />
    </Garden>
  );
};

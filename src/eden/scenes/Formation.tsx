import React from 'react';
import {layer, n, track, ramp, easeInOut, clamp, hash, TAU} from '../../shared/animation/curves';
import {Sky, Ridge, Mist} from '../../shared/scenery/Sky';
import {Rock, Grass} from '../../shared/scenery/Plants';
import {Motes} from '../../shared/scenery/Particles';
import {along, ribbon, spline, type Pt} from '../../shared/scenery/geometry';
import {Human} from '../../shared/characters/Human';
import {bodyCapsules, mixPose, pose, skeleton} from '../../shared/characters/humanRig';
import {M} from '../timing';
import type {SceneProps} from './types';

/** Lying on the earth, head to the left, arms resting at his sides. */
export const LYING = pose({
  pelvis: [0, -64], torso: -90, turn: 0, tilt: 3,
  footL: [231, -42], footR: [233, -88], kneeL: 0.08, kneeR: -0.08,
  handL: [24, -6], handR: [18, -124], elbowL: -0.25, elbowR: 0.25, wristL: 4, wristR: -4, gripL: 0.15, gripR: 0.15, toeL: 0.85, toeR: 0.6,
});
/** Propped on one elbow, looking around for the first time. */
const AWAKE = pose({
  pelvis: [6, -58], torso: -44, turn: 0.45, tilt: 22,
  footL: [212, -22], footR: [138, -14], kneeL: -0.2, kneeR: -1,
  handL: [-186, -6], handR: [96, -128], elbowL: -1, elbowR: 0.7, wristL: 168, wristR: 25, gripL: 0.05, gripR: 0.25, toeL: 0.9, toeR: 0.9,
}, LYING);

const COUNT = 620;
/** Stable sample points inside the lying figure: the destination of every grain of dust. */
const TARGETS = (() => {
  const capsules = bodyCapsules('adam', LYING);
  const areas = capsules.map((c) => Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]) * (c.ra + c.rb) + Math.PI * c.ra * c.ra);
  const total = areas.reduce((s, a) => s + a, 0);
  return Array.from({length: COUNT}, (_, i) => {
    let pick = hash(i * 3 + 1) * total, k = 0;
    while (pick > areas[k] && k < areas.length - 1) pick -= areas[k++];
    const c = capsules[k];
    const u = hash(i * 7 + 2);
    const r = (c.ra + (c.rb - c.ra) * u) * Math.sqrt(hash(i * 11 + 3)) * 0.96;
    const angle = hash(i * 13 + 4) * TAU;
    return [c.a[0] + (c.b[0] - c.a[0]) * u + Math.cos(angle) * r, c.a[1] + (c.b[1] - c.a[1]) * u + Math.sin(angle) * r] as Pt;
  });
})();

const DUST = ['#f2c283', '#d0935c', '#ffdfa6', '#a8744c'];

export const Origins: React.FC<SceneProps> = ({uid, f, W, H, vertical}) => {
  const start = 285;
  const ground = vertical ? H * 0.665 : H * 0.808;
  const fx = W * (vertical ? 0.515 : 0.54);
  const scale = vertical ? 1.42 : 1.34;
  const horizon = vertical ? H * 0.47 : H * 0.56;
  const shot = {
    x: track(f, [[start - 20, 0], [M.formo - 20, 0], [M.polvo + 20, vertical ? 0 : W * 0.012], [M.soplo, vertical ? -W * 0.03 : -W * 0.035], [M.viviente + 30, vertical ? 0 : -W * 0.008]]),
    y: track(f, [[start - 20, -H * 0.07], [M.preguntaAntes + 90, -H * 0.012], [M.polvo + 30, 0], [M.viviente + 30, -H * 0.008]]),
    zoom: track(f, [[start - 20, 1.02], [M.preguntaAntes + 95, 1.03], [M.formo - 8, 1.07], [M.polvo + 40, 1.14], [M.soplo + 20, 1.21], [M.viviente - 20, 1.18], [M.viviente + 36, 1.1]]),
  };
  const T = (depth: number) => layer(shot, depth, W, H, ground - 90);
  const warm = ramp(f, M.aliento, M.viviente + 20);
  const clay = ramp(f, M.polvo - 6, M.soplo - 6, easeInOut);
  const wipe = ramp(f, M.aliento + 6, M.viviente - 14, easeInOut);
  const rise = ramp(f, M.viviente - 1, M.viviente + 30, easeInOut);
  const body = mixPose(LYING, AWAKE, rise);
  const alive = ramp(f, M.viviente - 30, M.viviente - 8);
  const eyes = ramp(f, M.viviente - 11, M.viviente + 1);
  const bones = skeleton('adam', LYING);
  const face: Pt = [fx + bones.head[0] * scale - 3 * scale, ground + bones.head[1] * scale - 8 * scale];
  const breathPath: Pt[] = [
    [fx + W * (vertical ? 0.42 : 0.26), -H * 0.04], [fx + W * (vertical ? 0.12 : 0.07), H * (vertical ? 0.22 : 0.2)],
    [face[0] - W * (vertical ? 0.16 : 0.1), face[1] - H * (vertical ? 0.17 : 0.28)], [face[0] - 60 * scale, face[1] - 80 * scale], [face[0], face[1] - 6],
  ];
  const flow = ramp(f, M.soplo - 8, M.aliento + 4, easeInOut);
  const breathOpacity = ramp(f, M.soplo - 8, M.soplo + 6) * (1 - ramp(f, M.aliento + 34, M.viviente - 8));
  const pulse = ramp(f, M.aliento - 4, M.aliento + 8) * (1 - ramp(f, M.aliento + 18, M.viviente - 10));
  const cracks = Array.from({length: 34}, (_, i) => {
    const y = horizon + 30 + Math.pow(hash(i + 3), 1.4) * (H - horizon);
    const k = 0.35 + (y - horizon) / (H - horizon);
    const x = hash(i * 5 + 1) * W * 1.3 - W * 0.15;
    return `M${n(x)} ${n(y)}l${n(28 * k)} ${n(6 * k * (hash(i) - 0.5) * 3)}l${n(18 * k)} ${n(11 * k)}l${n(34 * k)} ${n(-3 * k)}M${n(x + 28 * k)} ${n(y + 6 * k * (hash(i) - 0.5) * 3)}l${n(8 * k)} ${n(-13 * k)}`;
  }).join('');
  return (
    <g data-set="bare-earth">
      <defs>
        <linearGradient id={`${uid}-soil`} gradientUnits="userSpaceOnUse" x1="0" y1={horizon} x2="0" y2={H}>
          <stop offset="0" stopColor="#b08a6c" />
          <stop offset=".35" stopColor="#7d5c47" />
          <stop offset="1" stopColor="#2a211f" />
        </linearGradient>
        <radialGradient id={`${uid}-vapour`}>
          <stop offset="0" stopColor="#fdf0e0" stopOpacity=".62" />
          <stop offset=".55" stopColor="#fdf0e0" stopOpacity=".22" />
          <stop offset="1" stopColor="#fdf0e0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-warm`}>
          <stop offset="0" stopColor="#ffe7ae" stopOpacity=".85" />
          <stop offset=".45" stopColor="#f4c66f" stopOpacity=".28" />
          <stop offset="1" stopColor="#f4c66f" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${uid}-life`}>
          <rect x={-420} y={-520} width={n(60 + wipe * 800)} height={640} />
        </clipPath>
      </defs>
      <g transform={T(0.08)}>
        <Sky uid={uid} width={W} height={H} frame={f} stops={['#142440', '#6f6477', '#eab98a']} stars={0.45 * (1 - ramp(f, start, M.formo + 40))} sun={{x: W * 0.8, y: horizon - H * 0.035, r: Math.min(W, H) * 0.52, color: '#ffd9a0', opacity: 0.55 + ramp(f, start, M.viviente) * 0.45}} rays={warm * 0.8} clouds={{y: horizon - H * 0.24, opacity: 0.14, color: '#f3d4b8'}} />
      </g>
      <g transform={T(0.2)}>
        <Ridge uid={uid} width={W} height={H} base={horizon - H * 0.012} amplitude={H * 0.12} seed={14} top="#6a5668" bottom="#c49a83" rim="#ffd7a6" />
      </g>
      <g transform={T(0.36)}>
        <Ridge uid={uid} width={W} height={H} base={horizon + H * 0.012} amplitude={H * 0.06} seed={22} top="#6b4f4b" bottom="#a97f66" steps={17} />
        <Mist uid={uid} width={W} y={horizon + H * 0.025} thickness={H * 0.075} color="#f6e0c8" opacity={0.62} frame={f * 1.4} seed={3} />
      </g>
      <g transform={T(0.78)}>
        <path d={`M${-W * 0.4} ${horizon + H * 0.04}Q${W * 0.3} ${horizon + H * 0.015} ${W * 0.62} ${horizon + H * 0.04}T${W * 1.4} ${horizon + H * 0.03}V${H * 1.5}H${-W * 0.4}Z`} fill={`url(#${uid}-soil)`} />
        <path d={cracks} stroke="#3c2a22" strokeWidth="2.4" fill="none" opacity=".4" strokeLinecap="round" />
        {/* «subía de la tierra un vapor» (Génesis 2:6): moisture lifts from the ground */}
        {Array.from({length: 42}, (_, i) => {
          const x = W * (0.03 + (i % 14) / 14) + (hash(i + 4) - 0.5) * 130;
          const y = horizon + H * (0.09 + hash(i + 8) * 0.2);
          const period = 120 + hash(i) * 70;
          const u = ((f + hash(i + 2) * period) % period) / period;
          return (
            <ellipse
              key={i} cx={n(x + Math.sin(u * 5 + i) * 26 * u)} cy={n(y - u * (120 + hash(i + 6) * 120))}
              rx={n(34 + u * 62)} ry={n(24 + u * 54)} fill={`url(#${uid}-vapour)`} opacity={n(Math.sin(Math.PI * u) * 0.5 * (1 - warm * 0.5))}
            />
          );
        })}
        <Mist uid={uid} width={W} y={horizon + H * 0.17} thickness={H * 0.1} color="#f1ddc8" opacity={0.46 - warm * 0.18} frame={f} seed={6} />
      </g>
      <g transform={T(1)}>
        <ellipse cx={n(fx)} cy={n(ground - 20 * scale)} rx={n(330 * scale)} ry={n(52 * scale)} fill="#2b1d17" opacity=".34" />
        <ellipse cx={n(fx)} cy={n(ground - 120)} rx={n(430 * scale)} ry={n(250 * scale)} fill={`url(#${uid}-warm)`} opacity={n(warm * 0.5 + pulse * 0.2)} />
        <g transform={`translate(${n(fx)} ${n(ground)}) scale(${scale})`}>
          {/* dust gathers into a silhouette of clay */}
          {clay > 0 && wipe < 1 && (
            <g opacity={n(clay)}>
              <Human uid={`${uid}-clay`} kind="adam" x={0} y={0} scale={1} frame={f} pose={LYING} breathing={0} silhouette={{fill: '#96694a', rim: '#e8bd8b', rimWidth: 3}} />
              {TARGETS.filter((_, i) => i % 3 === 0).map(([x, y], i) => (
                <circle key={i} cx={n(x)} cy={n(y)} r={n(1 + hash(i + 7) * 2.1)} fill={DUST[(i + 1) % 4]} opacity=".55" />
              ))}
            </g>
          )}
          {wipe > 0 && (
            <g clipPath={wipe < 1 ? `url(#${uid}-life)` : undefined}>
              <Human uid={`${uid}-adam`} kind="adam" x={0} y={0} scale={1} frame={f} seed={3} pose={body} breathing={alive * 2.1} rim={{color: '#ffe3ad', from: 1}}
                face={{closed: 1 - eyes, smile: 0.28 + 0.55 * ramp(f, M.viviente, M.viviente + 24), gazeX: track(f, [[M.viviente - 4, 0], [M.viviente + 10, 0.9], [M.viviente + 28, -0.3]]), gazeY: -0.5 * rise, brow: 0.7 * eyes, wide: eyes * (1 - ramp(f, M.viviente + 18, M.viviente + 38)), turn: rise * 0.35}} />
            </g>
          )}
          {wipe > 0 && wipe < 1 && <ellipse cx={n(-360 + wipe * 800)} cy={-66} rx="24" ry="105" fill={`url(#${uid}-warm)`} />}
          {TARGETS.map(([tx, ty], i) => {
            const order = clamp((250 - tx) / 520);
            const at = M.formo - 14 + (order * 0.62 + hash(i + 31) * 0.38) * Math.max(20, M.soplo - M.formo - 46);
            const u = (f - at) / (30 + hash(i + 5) * 16);
            const appear = ramp(f, M.formo - 34, M.formo - 8);
            if (appear <= 0 || (u >= 1 && clay > 0.96)) return null;
            const sx = tx + (hash(i + 41) - 0.5) * 620;
            const sy = -4 + (hash(i + 43) - 0.35) * 46;
            const k = easeInOut(clamp(u));
            const swirl = Math.sin(Math.PI * k);
            const x = sx + (tx - sx) * k + swirl * Math.sin(hash(i) * TAU + k * 5) * 70;
            const y = sy + (ty - sy) * k - swirl * (40 + hash(i + 9) * 130);
            const fade = u >= 1 ? 1 - clay : 1;
            return <circle key={i} cx={n(x)} cy={n(y)} r={n(1.5 + hash(i + 51) * 2.7)} fill={DUST[i % 4]} opacity={n(appear * fade * (0.55 + 0.45 * swirl))} />;
          })}
          {/* rocks, dry grass and a veil of settling dust frame the hips */}
          <Rock x={26} y={-34} rx={62} ry={50} seed={31} color="#5a4438" light="#c79d79" />
          <Rock x={74} y={-8} rx={54} ry={30} seed={12} color="#4b3930" light="#b88f6e" />
          <Rock x={-8} y={2} rx={48} ry={22} seed={7} color="#6a5042" light="#c9a27e" />
          <Grass x={28} y={10} height={86} spread={110} blades={30} frame={f} seed={21} color="#6d5a3c" light="#c5a86c" />
          <ellipse cx="22" cy="-62" rx="105" ry="68" fill={`url(#${uid}-warm)`} opacity={n(0.22 + 0.12 * Math.sin(f * 0.05))} />
        </g>
        {/* the breath of life: only light, never a figure */}
        {breathOpacity > 0 && (
          <g data-element="breath-of-life" opacity={n(breathOpacity)} fill="none" strokeLinecap="round">
            {[-1, 0, 1].map((strand) => {
              const points: Pt[] = breathPath.map(([x, y], k) => {
                const swing = k === breathPath.length - 1 ? 0 : Math.sin(f * 0.09 + k * 1.7 + strand * 2) * 20 + strand * (30 - k * 5);
                return [x + swing * 0.6, y + swing];
              });
              return (
                <g key={strand}>
                  <path d={ribbon(points, [strand ? 3 : 46, strand ? 11 : 34, strand ? 8 : 22, strand ? 5 : 13, 2], 52, Math.max(0.02, flow))} fill={strand ? '#fff2c4' : '#ffdf93'} opacity={strand ? 0.5 : 0.3} />
                  <path d={spline(points)} pathLength={1} stroke="#fffbe6" strokeWidth={strand ? 2 : 3.4} strokeDasharray={`${n(flow)} 2`} opacity={strand ? 0.55 : 0.85} />
                </g>
              );
            })}
            {Array.from({length: 40}, (_, i) => {
              const u = ((f * (0.014 + hash(i) * 0.012) + hash(i + 3)) % 1) * flow;
              const p = along(breathPath, u);
              const off = (hash(i + 6) - 0.5) * 70 * (1 - u);
              return <circle key={i} cx={n(p.x - p.ty * off)} cy={n(p.y + p.tx * off)} r={n(1.4 + hash(i + 8) * 3)} fill="#fff5cf" stroke="none" opacity={n(0.35 + 0.65 * hash(i + 1))} />;
            })}
          </g>
        )}
        {pulse > 0 && <circle cx={n(face[0])} cy={n(face[1])} r={n(60 + pulse * 90)} fill={`url(#${uid}-warm)`} opacity={n(pulse)} />}
        {warm > 0 && (f - M.viviente) > -4 && (f - M.viviente) < 40 && (
          <ellipse cx={n(fx)} cy={n(ground - 90)} rx={n(120 + (f - M.viviente + 4) * 17)} ry={n(36 + (f - M.viviente + 4) * 5)} fill="none" stroke="#ffe9b4" strokeWidth={n(3.5 * (1 - (f - M.viviente + 4) / 44))} opacity={n(0.7 * (1 - (f - M.viviente + 4) / 44))} />
        )}
      </g>
      <g transform={T(1.32)}>
        <Rock x={W * 0.08} y={H * 0.94} rx={W * 0.075} ry={H * 0.03} seed={51} color="#33261f" light="#8f6d55" />
        <Rock x={W * 0.93} y={H * 0.96} rx={W * 0.095} ry={H * 0.04} seed={57} color="#2d211c" light="#80604b" />
        <Grass x={W * 0.14} y={H * 0.99} height={H * 0.085} spread={170} blades={26} frame={f} seed={61} color="#34291e" light="#7c6440" />
        <Grass x={W * 0.87} y={H * 1.0} height={H * 0.1} spread={190} blades={28} frame={f} seed={67} color="#34291e" light="#7c6440" />
      </g>
      <Motes width={W} height={H} frame={f} count={46} color="#f3cf99" opacity={0.55} seed={11} top={H * 0.2} />
    </g>
  );
};

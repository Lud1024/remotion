import React from 'react';
import {n, track, ramp, easeInOut, hash, TAU} from '../../shared/animation/curves';
import {Tree, TreeOfLife, TreeOfKnowledge, Rock, Grass, GREENS} from '../../shared/scenery/Plants';
import {Motes} from '../../shared/scenery/Particles';
import {blob, spline, along, ribbon, type Pt} from '../../shared/scenery/geometry';
import {Quadruped, FlyingBird, BIRDS, type Species} from '../../shared/characters/Animals';
import {FONT, BRAND} from '../../shared/tokens';
import {M} from '../timing';
import type {SceneProps} from './types';

type Spot = [x: number, y: number, size: number];

/**
 * Art direction of the illustrated map, after the reference supplied for the series: the two
 * trees on top, a stream running down from them into a central pool, and four rivers leaving
 * the pool as an X. All positions are fractions of the frame, authored per format.
 */
const MAP = {
  horizontal: {
    life: [0.472, 0.4, 0.56] as Spot,
    knowledge: [0.655, 0.4, 0.56] as Spot,
    source: [[0.566, 0.262], [0.586, 0.335], [0.548, 0.435], [0.578, 0.52], [0.558, 0.6]] as Pt[],
    // narration order: Pisón, Gihón, Hidekel, Éufrates (clockwise from the lower left)
    rivers: [
      [[0.558, 0.6], [0.485, 0.685], [0.385, 0.715], [0.275, 0.772], [0.165, 0.8], [0.06, 0.865], [-0.05, 0.9]],
      [[0.558, 0.6], [0.485, 0.53], [0.4, 0.452], [0.285, 0.43], [0.175, 0.4], [0.075, 0.33], [-0.05, 0.315]],
      [[0.558, 0.6], [0.632, 0.537], [0.71, 0.435], [0.768, 0.34], [0.784, 0.22], [0.83, 0.1], [0.848, -0.07]],
      [[0.558, 0.6], [0.638, 0.665], [0.732, 0.668], [0.802, 0.722], [0.838, 0.822], [0.857, 0.93], [0.888, 1.08]],
    ] as Pt[][],
    // where each name sits, and the point of its river it belongs to
    labels: [
      {at: [0.215, 0.718] as Pt, u: 0.5, anchor: 'middle' as const},
      {at: [0.218, 0.362] as Pt, u: 0.52, anchor: 'middle' as const},
      {at: [0.86, 0.292] as Pt, u: 0.54, anchor: 'middle' as const},
      {at: [0.86, 0.642] as Pt, u: 0.48, anchor: 'middle' as const},
    ],
    eden: [0.566, 0.128] as Pt,
    garden: {at: [0.7, 0.552] as Pt, centre: [0.565, 0.445] as Pt, rx: 0.172, ry: 0.305},
    pool: [62, 46] as [number, number],
    width: [54, 41, 35, 32, 30],
    camera: {zoom: [1.62, 1.34], x: [0.505, 0.555], y: [0.34, 0.47]},
    label: 31,
    trees: [
      [0.07, 0.215, 0.29], [0.122, 0.25, 0.34], [0.04, 0.27, 0.25], [0.345, 0.285, 0.26], [0.388, 0.27, 0.3],
      [0.2, 0.575, 0.29], [0.258, 0.55, 0.33], [0.318, 0.598, 0.3], [0.237, 0.645, 0.35], [0.357, 0.548, 0.26],
      [0.04, 0.74, 0.33], [0.092, 0.77, 0.29], [0.905, 0.225, 0.3], [0.95, 0.272, 0.25], [0.918, 0.472, 0.31],
      [0.958, 0.525, 0.28], [0.9, 0.555, 0.26], [0.47, 0.835, 0.29], [0.522, 0.86, 0.32], [0.935, 0.87, 0.35],
    ] as Spot[],
    rocks: [[0.505, 0.708, 34], [0.536, 0.722, 22], [0.69, 0.792, 66], [0.725, 0.81, 38]] as Spot[],
    animals: [
      ['lion', 0.108, 0.505, 0.44, 1], ['deer', 0.252, 0.3, 0.34, 1], ['deer', 0.312, 0.31, 0.29, -1],
      ['sheep', 0.372, 0.668, 0.42, 1], ['sheep', 0.414, 0.69, 0.35, -1], ['sheep', 0.632, 0.86, 0.4, 1],
    ] as [Species, number, number, number, 1 | -1][],
  },
  vertical: {
    life: [0.268, 0.398, 0.56] as Spot,
    knowledge: [0.738, 0.398, 0.56] as Spot,
    source: [[0.5, 0.31], [0.545, 0.35], [0.458, 0.415], [0.545, 0.475], [0.5, 0.532]] as Pt[],
    rivers: [
      [[0.5, 0.532], [0.39, 0.574], [0.272, 0.624], [0.15, 0.644], [-0.07, 0.702]],
      [[0.5, 0.532], [0.375, 0.502], [0.25, 0.458], [0.12, 0.456], [-0.07, 0.41]],
      [[0.5, 0.532], [0.625, 0.502], [0.75, 0.458], [0.88, 0.456], [1.07, 0.41]],
      [[0.5, 0.532], [0.61, 0.574], [0.728, 0.624], [0.85, 0.644], [1.07, 0.702]],
    ] as Pt[][],
    labels: [
      {at: [0.236, 0.674] as Pt, u: 0.5, anchor: 'middle' as const},
      {at: [0.2, 0.494] as Pt, u: 0.55, anchor: 'middle' as const},
      {at: [0.8, 0.494] as Pt, u: 0.55, anchor: 'middle' as const},
      {at: [0.764, 0.674] as Pt, u: 0.5, anchor: 'middle' as const},
    ],
    eden: [0.5, 0.262] as Pt,
    garden: {at: [0.5, 0.604] as Pt, centre: [0.5, 0.45] as Pt, rx: 0.43, ry: 0.185},
    pool: [56, 44] as [number, number],
    width: [46, 36, 31, 28, 26],
    camera: {zoom: [1.42, 1.22], x: [0.5, 0.5], y: [0.37, 0.45]},
    label: 27,
    trees: [
      [0.065, 0.31, 0.25], [0.94, 0.315, 0.27], [0.1, 0.556, 0.3], [0.2, 0.578, 0.32], [0.065, 0.6, 0.27],
      [0.885, 0.552, 0.3], [0.8, 0.578, 0.32], [0.94, 0.598, 0.27], [0.43, 0.69, 0.3], [0.557, 0.707, 0.33],
      [0.07, 0.238, 0.25], [0.925, 0.228, 0.28], [0.155, 0.258, 0.2], [0.09, 0.8, 0.36], [0.18, 0.825, 0.3], [0.88, 0.815, 0.38], [0.47, 0.87, 0.34], [0.6, 0.885, 0.28],
    ] as Spot[],
    rocks: [[0.405, 0.584, 28], [0.6, 0.598, 36], [0.648, 0.612, 22], [0.34, 0.805, 46]] as Spot[],
    animals: [
      ['lion', 0.16, 0.728, 0.4, 1], ['sheep', 0.81, 0.724, 0.38, -1], ['sheep', 0.37, 0.662, 0.34, 1],
      ['deer', 0.93, 0.378, 0.27, -1], ['deer', 0.09, 0.378, 0.27, 1],
    ] as [Species, number, number, number, 1 | -1][],
  },
};

const NAMES = ['RÍO PISÓN', 'RÍO GIHÓN', 'RÍO HIDEKEL', 'RÍO ÉUFRATES'];

interface Stream {
  points: Pt[];
  widths: number[];
  reveal: number;
}

/**
 * Several centre lines and the pool painted as ONE body of water: every bank first, then every
 * surface in the same colour, so no outline or colour step can cross a junction.
 */
const JoinedWater: React.FC<{f: number; streams: Stream[]; pool: {at: Pt; rx: number; ry: number; open: number}}> = ({f, streams, pool}) => {
  const open = streams.filter((x) => x.reveal > 0.002);
  const body = (grow: (w: number) => number, poolGrow: number) => (
    <>
      {open.map((x, i) => {
        const tip = along(x.points, x.reveal);
        const w = x.reveal * (x.widths.length - 1), k = Math.min(x.widths.length - 2, Math.floor(w));
        const radius = grow(x.widths[k] + (x.widths[k + 1] - x.widths[k]) * (w - k)) / 2;
        return (
          <React.Fragment key={i}>
            <path d={ribbon(x.points, x.widths.map(grow), 72, x.reveal)} />
            <circle cx={n(tip.x)} cy={n(tip.y)} r={n(radius)} />
          </React.Fragment>
        );
      })}
      {pool.open > 0 && <path d={blob(pool.at[0], pool.at[1], pool.rx * pool.open * poolGrow, pool.ry * pool.open * poolGrow, 4, 0.12, 16)} />}
    </>
  );
  return (
    <g data-set="river">
      <g fill="#14403c">{body((w) => w * 1.18 + 10, 1.13)}</g>
      <g fill="#58b3c0">{body((w) => w, 1)}</g>
      {/* group opacity: where the cores overlap in the pool they do not add up */}
      <g fill="#8ad6d8" opacity=".55">{body((w) => w * 0.52, 0.62)}</g>
      <g fill="none" stroke="#eafff4" strokeLinecap="round" opacity=".6">
        {open.map((x, i) => {
          const line = Array.from({length: 33}, (_, k) => along(x.points, (k / 32) * x.reveal));
          return <path key={i} d={spline(line.map((p) => [p.x, p.y] as Pt))} strokeWidth="2.2" strokeDasharray="22 70" strokeDashoffset={n(-f * 2.2 - i * 31)} />;
        })}
        {/* ripples where the water gathers before parting */}
        {pool.open > 0.4 &&
          [-0.46, 0, 0.44].map((row, i) => {
            const y = pool.at[1] + row * pool.ry;
            const half = pool.rx * (0.62 - Math.abs(row) * 0.4);
            const drift = Math.sin(f * 0.09 + i * 2) * 5;
            return <path key={row} d={`M${n(pool.at[0] - half + drift)} ${n(y)}q${n(half / 4)} -9 ${n(half / 2)} 0t${n(half / 2)} 0t${n(half / 2)} 0t${n(half / 2)} 0`} strokeWidth="3" opacity={n((pool.open - 0.4) * 1.5)} />;
          })}
      </g>
    </g>
  );
};

/** Scene 6 · «De Edén salía un río…»: an illustrated map, deliberately not a modern one. */
export const FourRivers: React.FC<SceneProps> = ({uid, f, W, H, scene, vertical}) => {
  const start = scene.start;
  const art = vertical ? MAP.vertical : MAP.horizontal;
  const px = ([x, y]: Pt): Pt => [x * W, y * H];
  const source = art.source.map(px);
  const rivers = art.rivers.map((r) => r.map(px));
  const fork = rivers[0][0];
  const spoken = [M.pison, M.gihon, M.hidekel, M.eufrates];

  const flow = ramp(f, start + 6, M.regaba + 40, easeInOut);
  const gather = ramp(f, M.regaba + 28, M.brazos - 6, easeInOut);
  const watered = ramp(f, M.regaba - 4, M.regaba + 40);
  // all four open together on «cuatro brazos», then each one reaches the edge on its own name
  const reach = (i: number) => 0.36 * ramp(f, M.brazos - 12, M.pison - 6, easeInOut) + 0.64 * ramp(f, M.pison - 12, spoken[i] + 14, easeInOut);

  // follow camera: the two trees → down the stream to the pool → the whole map
  const keys = (a: number, b: number, c: number) => track(f, [[start, a], [M.rio + 4, a], [M.regaba + 36, b], [M.brazos + 24, c], [scene.end + 20, c]]);
  const zoom = track(f, [[start, art.camera.zoom[0]], [M.rio + 4, art.camera.zoom[0] - 0.08], [M.regaba + 36, art.camera.zoom[1]], [M.brazos + 24, 1], [scene.end + 20, 1.03]]);
  const cx = keys(W * art.camera.x[0], W * art.camera.x[1], W * 0.5);
  const cy = keys(H * art.camera.y[0], H * art.camera.y[1], H * 0.5);
  const camera = `translate(${n(W / 2)} ${n(H / 2)}) scale(${n(zoom * 1000) / 1000}) translate(${n(-cx)} ${n(-cy)})`;
  const project = ([x, y]: Pt): Pt => [W / 2 + (x - cx) * zoom, H / 2 + (y - cy) * zoom];

  const gardenAt = px(art.garden.centre);
  const gardenShape = blob(gardenAt[0], gardenAt[1], art.garden.rx * W, art.garden.ry * H, 21, 0.1, 18);
  const unit = vertical ? 0.94 : 1;

  // everything that stands on the map, painted from the back to the front
  const standing: {y: number; node: React.ReactNode}[] = [
    ...art.trees.map(([x, y, s], i) => ({
      y,
      node: (
        <Tree key={'t' + i} x={x * W} y={y * H} size={s * unit} frame={f} seed={200 + i} shape={(['round', 'wide', 'tall'] as const)[i % 3]}
          tones={i % 4 === 0 ? GREENS.olive : i % 3 === 0 ? GREENS.forest : GREENS.meadow}
          fruit={i % 2 === 0 ? ['#efb04c', '#f2d36e', '#e0896a'][i % 3] : undefined} />
      ),
    })),
    ...art.rocks.map(([x, y, r], i) => ({y, node: <Rock key={'r' + i} x={x * W} y={y * H} rx={r} ry={r * 0.56} seed={40 + i} color="#68705f" light="#cfd0b4" />})),
    ...art.animals.map(([species, x, y, s, facing], i) => ({
      y,
      node: <Quadruped key={'a' + i} species={species} x={x * W} y={y * H} scale={s * unit} facing={facing} frame={f} seed={i * 3 + 2} graze={species === 'lion' ? 0 : Math.max(0, Math.sin(f * 0.03 + i * 2.1))} />,
    })),
  ].sort((a, b) => a.y - b.y);

  const label = (at: Pt, text: string, appear: number, anchor: 'start' | 'middle', accent: string, size: number, key: string) => {
    if (appear <= 0) return null;
    const [x, y] = at;
    const width = text.length * size * 0.66 + 40;
    const left = anchor === 'start' ? x : x - width / 2;
    return (
      <g key={key} data-label={text} opacity={n(appear)} transform={`translate(0 ${n((1 - appear) * 14)})`}>
        <rect x={n(left)} y={n(y - size * 0.9)} width={n(width)} height={n(size * 1.8)} rx={n(size * 0.9)} fill="#06151d" opacity=".84" />
        <rect x={n(left)} y={n(y - size * 0.9)} width={n(width)} height={n(size * 1.8)} rx={n(size * 0.9)} fill="none" stroke={accent} strokeWidth="2" opacity=".8" />
        <text x={n(left + width / 2)} y={n(y + size * 0.36)} textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize={size} letterSpacing="2" fill={BRAND.ivory}>{text}</text>
      </g>
    );
  };

  return (
    <g data-set="rivers-map">
      <defs>
        <radialGradient id={`${uid}-land`} cx=".52" cy=".48" r=".76">
          <stop offset="0" stopColor="#8fae6c" />
          <stop offset=".52" stopColor="#517a55" />
          <stop offset="1" stopColor="#163a33" />
        </radialGradient>
        <radialGradient id={`${uid}-bloom`}>
          <stop offset="0" stopColor="#fff0b0" stopOpacity=".7" />
          <stop offset="1" stopColor="#fff0b0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="#163a33" />
      <g transform={camera}>
        <rect x={-W * 0.4} y={-H * 0.4} width={W * 1.8} height={H * 1.8} fill={`url(#${uid}-land)`} />
        {Array.from({length: 16}, (_, i) => {
          const x = hash(i * 13 + 7) * W * 1.2 - W * 0.1, y = hash(i * 17 + 3) * H * 1.2 - H * 0.1;
          const r = 90 + hash(i + 31) * 180;
          return (
            <g key={i} fill="none" stroke={i % 2 ? '#e2e7b4' : '#123a30'} opacity=".13" strokeWidth="2.4">
              {[1, 0.72, 0.46].map((k) => <path key={k} d={blob(x, y, r * k, r * k * 0.66, i + 3, 0.34, 14)} />)}
            </g>
          );
        })}
        {Array.from({length: 38}, (_, i) => (
          <Grass key={'g' + i} x={hash(i * 3 + 71) * W} y={hash(i * 7 + 13) * H} height={13} spread={34} blades={7} frame={f} seed={i + 300} color="#35623f" light="#b6cd82" />
        ))}
        {/* the garden of Eden holds both trees and the place where the water parts */}
        <ellipse cx={n(gardenAt[0])} cy={n(gardenAt[1])} rx={n(art.garden.rx * W * 1.35)} ry={n(art.garden.ry * H * 1.3)} fill={`url(#${uid}-bloom)`} opacity={n(0.28 + watered * 0.3)} />
        <path d={gardenShape} fill="#a9c472" fillOpacity={n(0.34 + watered * 0.16)} />
        <path d={gardenShape} fill="none" stroke={BRAND.gold} strokeWidth="3" strokeDasharray="3 14" strokeLinecap="round" opacity={n(ramp(f, start + 2, start + 26))} />
        {/* the spring: back rocks, then the water, then the rocks that frame its mouth */}
        <Rock x={source[0][0] - 34} y={source[0][1] - 14} rx={40} ry={25} seed={61} color="#5d6a56" light="#d6d9bb" />
        <Rock x={source[0][0] + 36} y={source[0][1] - 18} rx={46} ry={28} seed={67} color="#667158" light="#d6d9bb" />
        <Rock x={source[0][0] + 2} y={source[0][1] - 28} rx={34} ry={21} seed={73} color="#55624f" light="#c7ccae" />
        <JoinedWater
          f={f}
          pool={{at: fork, rx: art.pool[0], ry: art.pool[1], open: gather}}
          streams={[
            {points: source, widths: [10, 24, 34, 44, art.width[0]], reveal: flow},
            ...rivers.map((points, i) => ({points, widths: art.width, reveal: reach(i)})),
          ]}
        />
        <ellipse cx={n(source[0][0])} cy={n(source[0][1] + 3)} rx={n(23 * ramp(f, start + 4, start + 22))} ry={n(10 * ramp(f, start + 4, start + 22))} fill="#8ad6d8" stroke="#14403c" strokeWidth="4" />
        <Rock x={source[0][0] - 33} y={source[0][1] + 7} rx={21} ry={13} seed={79} color="#6c765d" light="#e0e2c4" />
        <Rock x={source[0][0] + 32} y={source[0][1] + 6} rx={24} ry={14} seed={83} color="#6c765d" light="#e0e2c4" />
        {/* small arrowheads: the water leaves the pool in four directions */}
        {rivers.map((points, i) =>
          reach(i) > 0.3 ? (
            <g key={'arrow' + i} fill="#f4fff6">
              {[0, 0.5].map((offset) => {
                const cycle = ((f - M.brazos) / 46 + offset + i * 0.13) % 1;
                const k = cycle < 0 ? cycle + 1 : cycle;
                const p = along(points, 0.09 + k * 0.17);
                const angle = (Math.atan2(p.ty, p.tx) * 180) / Math.PI;
                return <path key={offset} d="M-7 -7L9 0L-7 7L-3 0Z" transform={`translate(${n(p.x)} ${n(p.y)}) rotate(${n(angle)})`} opacity={n(Math.sin(Math.PI * k) * 0.85 * ramp(f, M.brazos, M.pison))} />;
              })}
            </g>
          ) : null
        )}
        {standing.map((item) => item.node)}
        <TreeOfLife uid={uid} x={art.life[0] * W} y={art.life[1] * H} size={art.life[2] * unit} frame={f} light={0.8} />
        <TreeOfKnowledge uid={uid} x={art.knowledge[0] * W} y={art.knowledge[1] * H} size={art.knowledge[2] * unit} frame={f} light={0.7} />
        {[0, 1].map((i) => {
          const a = (f * 0.018 + i * 2.6) % TAU;
          return <FlyingBird key={i} x={art.knowledge[0] * W + Math.cos(a) * 130 - 30} y={art.knowledge[1] * H - 250 + Math.sin(a) * 36} scale={0.3} frame={f + i * 9} seed={i + 4} colors={i ? BIRDS.blue : BIRDS.dove} facing={Math.sin(a) > 0 ? -1 : 1} />;
        })}
      </g>
      {/* names are drawn in screen space so they stay legible and inside the safe areas */}
      {label(project(px(art.eden)), 'EDÉN', ramp(f, start + 10, start + 28), 'middle', BRAND.gold, art.label + 4, 'eden')}
      {label(project(px(art.garden.at)), 'EL HUERTO', ramp(f, M.regaba - 2, M.regaba + 14), 'middle', '#cfe08a', art.label - 3, 'garden')}
      {rivers.map((points, i) => {
        const spot = art.labels[i];
        const on = along(points, spot.u);
        const dot = project([on.x, on.y]);
        const appear = ramp(f, spoken[i] - 1, spoken[i] + 9);
        const lit = appear * (1 - ramp(f, spoken[i] + 20, spoken[i] + 34));
        return (
          <g key={NAMES[i]}>
            {lit > 0 && <circle cx={n(dot[0])} cy={n(dot[1])} r={n(20 + (1 - lit) * 36)} fill="none" stroke={BRAND.gold} strokeWidth="3.5" opacity={n(lit)} />}
            <circle cx={n(dot[0])} cy={n(dot[1])} r={n(8 * appear)} fill={BRAND.gold} stroke="#06151d" strokeWidth={n(2 * appear)} />
            {label(project(px(spot.at)), NAMES[i], appear, spot.anchor, BRAND.gold, art.label, NAMES[i])}
          </g>
        );
      })}
      <Motes width={W} height={H} frame={f} count={20} opacity={0.35} seed={9} />
    </g>
  );
};

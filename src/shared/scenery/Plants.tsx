import React from 'react';
import {n, TAU, hash, wind, clamp, springStep} from '../animation/curves';
import {blob, leafPath, ribbon, spline, type Pt} from './geometry';

/** Four leaf tones from shade to light. Every plant takes one of these ramps. */
export type Tones = [string, string, string, string];
export const GREENS: Record<'forest' | 'meadow' | 'olive' | 'deep' | 'dawn' | 'dusk' | 'night', Tones> = {
  forest: ['#16382f', '#24503d', '#3c7150', '#79a468'],
  meadow: ['#245041', '#3b7152', '#639060', '#a9c479'],
  olive: ['#3a4a2f', '#586b3c', '#7f8f4e', '#bfc277'],
  deep: ['#0e2a2b', '#17413b', '#26594a', '#4d8264'],
  dawn: ['#3d5c50', '#5c7f62', '#8aa670', '#d9cf8e'],
  dusk: ['#16303a', '#23454a', '#3a5f55', '#8c8a62'],
  night: ['#081a28', '#0f2936', '#193c44', '#37605c'],
};

/**
 * A leaf cluster with volume: a shadow mass, a mid-tone mass and a lit cap (light from the upper
 * left), then leaves concentrated on the rim so the silhouette breaks up like real foliage.
 * Leaf paths are merged per tone: dense and cheap.
 */
interface Cluster {
  masses: [string, string, string];
  leaves: [string, string, string, string];
}
const clusterCache = new Map<string, Cluster>();
function clusterPaths(rx: number, ry: number, seed: number, leaf: number): Cluster {
  const key = `${n(rx)}|${n(ry)}|${seed}|${n(leaf)}`;
  const cached = clusterCache.get(key);
  if (cached) return cached;
  const out: Cluster = {
    masses: [
      blob(rx * 0.03, ry * 0.05, rx * 0.93, ry * 0.9, seed, 0.2),
      blob(-rx * 0.08, -ry * 0.1, rx * 0.8, ry * 0.74, seed + 31, 0.22),
      blob(-rx * 0.24, -ry * 0.32, rx * 0.46, ry * 0.4, seed + 57, 0.26, 11),
    ],
    leaves: ['', '', '', ''],
  };
  const count = Math.round(clamp((rx * ry) / (leaf * leaf * 0.7), 20, 64));
  for (let i = 0; i < count; i++) {
    const a = hash(seed * 11 + i * 3.7) * TAU;
    const r = 0.5 + Math.sqrt(hash(seed * 5 + i * 9.1)) * 0.55;
    const x = Math.cos(a) * rx * r, y = Math.sin(a) * ry * r;
    const light = clamp(0.5 - (y / ry) * 0.6 - (x / rx) * 0.25 + (hash(seed + i * 17) - 0.5) * 0.35);
    // the brightest leaves stay inside the silhouette, so the rim never looks like confetti
    const tone = light > 0.78 && r < 0.88 ? 3 : light > 0.5 ? 2 : light > 0.26 ? 1 : 0;
    const angle = a + (hash(seed * 2 + i) - 0.5) * 1.1;
    out.leaves[tone] += leafPath(x, y, leaf * (0.75 + hash(i * 5 + seed) * 0.5), angle);
  }
  clusterCache.set(key, out);
  return out;
}

export const LeafCluster: React.FC<{x: number; y: number; rx: number; ry: number; seed: number; tones: Tones; frame: number; leaf?: number; calm?: number}> = ({x, y, rx, ry, seed, tones, frame, leaf = 17, calm = 0}) => {
  const c = clusterPaths(rx, ry, seed, leaf);
  const w = wind(frame + seed * 17, x, calm);
  return (
    <g transform={`translate(${n(x + w * 1.9)} ${n(y + Math.sin(frame * 0.05 + seed) * 0.8 * (1 - calm))}) rotate(${n(w * 0.9)})`}>
      {c.masses.map((d, i) => (
        <path key={'m' + i} d={d} fill={tones[i]} />
      ))}
      {c.leaves.map((d, i) => (
        <path key={'l' + i} d={d} fill={tones[i]} />
      ))}
    </g>
  );
};

export interface TreeProps {
  x: number;
  y: number;
  size: number;
  frame: number;
  seed: number;
  tones?: Tones;
  bark?: [string, string];
  /** 0 → sapling not yet visible, 1 → full tree. Trunk rises first, then the crown unfolds. */
  growth?: number;
  fruit?: string;
  fruitGrowth?: number;
  fruitGlow?: number;
  shape?: 'round' | 'wide' | 'tall';
  calm?: number;
}

const CROWNS: Record<'round' | 'wide' | 'tall', [number, number, number, number][]> = {
  round: [[-62, -232, 66, 48], [64, -238, 68, 50], [0, -296, 78, 54], [-34, -196, 62, 40], [48, -188, 58, 38], [4, -238, 74, 52]],
  wide: [[-112, -205, 72, 40], [108, -212, 76, 42], [-55, -252, 76, 46], [58, -262, 80, 48], [0, -214, 86, 48], [6, -296, 66, 38]],
  tall: [[-34, -222, 52, 46], [36, -240, 52, 48], [-18, -292, 56, 50], [14, -352, 46, 46], [0, -246, 60, 56]],
};

/** Broadleaf tree with a modelled trunk, limbs and independent wind per cluster. */
export const Tree: React.FC<TreeProps> = ({x, y, size, frame, seed, tones = GREENS.meadow, bark = ['#7a6248', '#4a3c30'], growth = 1, fruit, fruitGrowth = 1, fruitGlow = 0, shape = 'round', calm = 0}) => {
  if (growth <= 0.001) return null;
  const trunk = springStep(clamp(growth / 0.7), 0.05);
  const crown = springStep(clamp((growth - 0.25) / 0.75), 0.1);
  const clusters = CROWNS[shape];
  return (
    <g data-set="tree" transform={`translate(${n(x)} ${n(y)}) scale(${n(size * 1000) / 1000})`}>
      <ellipse cy="4" rx={n(92 * trunk)} ry={n(13 * trunk)} fill="#06201f" opacity=".3" />
      <g transform={`scale(${n((0.35 + 0.65 * trunk) * 100) / 100} ${n(trunk * 100) / 100})`}>
        <path d={ribbon([[0, 6], [-5, -64], [4, -128], [-3, -196]], [40, 22, 17, 11], 18)} fill={bark[0]} />
        <path d={ribbon([[7, 2], [3, -64], [10, -128], [3, -192]], [13, 8, 6, 3], 18)} fill={bark[1]} opacity=".75" />
        <path d="M-8 -108Q-34 -150 -70 -212M0 -140Q30 -178 66 -222M-2 -172Q-12 -220 -8 -268" fill="none" stroke={bark[0]} strokeWidth="9" strokeLinecap="round" />
        <path d="M-10 -20Q-30 -2 -42 6M9 -16Q28 0 40 6" fill="none" stroke={bark[0]} strokeWidth="9" strokeLinecap="round" />
        <path d="M-10 -34Q-12 -84 -3 -122" fill="none" stroke="#d9bd8f" strokeWidth="2" opacity=".42" strokeLinecap="round" />
      </g>
      {crown > 0 && (
        <g transform={`translate(0 -190) scale(${n(crown * 1000) / 1000}) translate(0 190)`}>
          {clusters.map(([cx, cy, rx, ry], i) => (
            <LeafCluster key={i} x={cx} y={cy} rx={rx} ry={ry} seed={seed * 10 + i} tones={tones} frame={frame} calm={calm} />
          ))}
          {fruit && fruitGrowth > 0 &&
            Array.from({length: 11}, (_, i) => {
              const c = clusters[i % clusters.length];
              const fx = c[0] + (hash(seed * 3 + i * 5) - 0.5) * c[2] * 1.3;
              const fy = c[1] + (hash(seed * 9 + i * 7) - 0.2) * c[3] * 0.9;
              const g = springStep(clamp(fruitGrowth * 1.6 - hash(seed + i) * 0.6), 0.12);
              return (
                <g key={i} transform={`translate(${n(fx + wind(frame + i * 9, fx, calm) * 2)} ${n(fy)}) scale(${n(g * 100) / 100})`}>
                  {fruitGlow > 0 && <circle r="17" fill="#ffe3a0" opacity={n(fruitGlow * 0.3)} />}
                  <path d="M0 -7Q1 -11 4 -13" stroke="#4f5a34" strokeWidth="1.8" fill="none" />
                  <ellipse rx="6.5" ry="8" fill={fruit} />
                  <path d="M-3 -3Q-2 -6 1 -6" stroke="#fff0bd" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity=".8" />
                </g>
              );
            })}
        </g>
      )}
    </g>
  );
};

export const Palm: React.FC<{x: number; y: number; size: number; frame: number; seed: number; tones?: Tones; growth?: number}> = ({x, y, size, frame, seed, tones = GREENS.meadow, growth = 1}) => {
  if (growth <= 0.001) return null;
  const g = springStep(clamp(growth), 0.06);
  const lean = (hash(seed) - 0.5) * 70;
  const w = wind(frame + seed * 31, x);
  const top: Pt = [lean + w * 3, -270];
  return (
    <g data-set="palm" transform={`translate(${n(x)} ${n(y)}) scale(${n(size * g * 1000) / 1000})`}>
      <ellipse cy="4" rx="48" ry="8" fill="#06201f" opacity=".26" />
      <path d={ribbon([[0, 6], [lean * 0.25, -90], [lean * 0.62, -182], top], [27, 18, 14, 11], 18)} fill="#80694a" />
      {Array.from({length: 11}, (_, i) => {
        const t = (i + 1) / 12;
        return <path key={i} d={`M${n(lean * t * t - 9)} ${n(-270 * t)}q9 5 18 0`} stroke="#4f4130" strokeWidth="2.4" fill="none" opacity=".6" />;
      })}
      <g transform={`translate(${n(top[0])} ${n(top[1])})`}>
        {Array.from({length: 8}, (_, i) => {
          const a = -Math.PI * 1.06 + (i / 7) * Math.PI * 1.12 + w * 0.025 * (i % 2 ? 1 : -1);
          const length = 128 + hash(seed + i) * 45;
          const mid: Pt = [Math.cos(a) * length * 0.55, Math.sin(a) * length * 0.55 - 20];
          const end: Pt = [Math.cos(a) * length, Math.sin(a) * length * 0.55 + 28 + w * 5];
          let leaflets = '';
          for (let k = 1; k < 13; k++) {
            const u = k / 13;
            const px = 2 * (1 - u) * u * mid[0] + u * u * end[0];
            const py = 2 * (1 - u) * u * mid[1] + u * u * end[1];
            const direction = Math.atan2(end[1] - py, end[0] - px);
            const size2 = 36 * Math.sin(Math.PI * Math.min(0.93, u + 0.08));
            leaflets += leafPath(px, py, size2, direction + 0.85, 0.2) + leafPath(px, py, size2, direction - 0.85, 0.2);
          }
          return (
            <g key={i}>
              <path d={leaflets} fill={tones[i % 2 ? 2 : 1]} />
              <path d={`M0 0Q${n(mid[0])} ${n(mid[1])} ${n(end[0])} ${n(end[1])}`} stroke={tones[3]} strokeWidth="2.4" fill="none" opacity=".75" />
            </g>
          );
        })}
      </g>
    </g>
  );
};

/**
 * Tree of life: broad and symmetrical, a warm trunk that flares into buttress roots, branches
 * that grow out of the trunk into a lit dome, and golden fruit hanging under the leaves.
 */
export const TreeOfLife: React.FC<{uid: string; x: number; y: number; size: number; frame: number; light?: number; reveal?: number}> = ({uid, x, y, size, frame, light = 1, reveal = 1}) => {
  if (reveal <= 0.001) return null;
  const tones: Tones = ['#1d4631', '#2d6642', '#4f8c4d', '#a9cc72'];
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.04);
  // back row first, then the front: a dome that reads as one crown
  const clusters: [number, number, number, number][] = [
    [-118, -330, 84, 56], [118, -330, 84, 56], [0, -392, 104, 66], [-56, -360, 80, 56], [58, -362, 80, 56],
    [-178, -262, 72, 46], [178, -262, 72, 46], [-102, -270, 90, 56], [104, -270, 90, 56], [0, -300, 112, 66],
    [-44, -238, 80, 44], [48, -236, 80, 44],
  ];
  const fruits: Pt[] = [[-196, -232], [-150, -222], [-98, -226], [-44, -204], [10, -214], [62, -204], [112, -226], [160, -222], [204, -236], [-128, -294], [134, -296], [-4, -262], [-76, -312], [80, -316]];
  const branch = (points: Pt[], widths: number[]) => <path d={ribbon(points, widths, 22)} fill={`url(#${uid}-lifeBark)`} />;
  return (
    <g data-set="tree-of-life" transform={`translate(${n(x)} ${n(y)}) scale(${n(size * 1000) / 1000})`} opacity={n(clamp(reveal * 1.8))}>
      <defs>
        <radialGradient id={`${uid}-lifeHalo`}>
          <stop offset="0" stopColor="#ffe6a3" stopOpacity=".62" />
          <stop offset=".5" stopColor="#f4c66f" stopOpacity=".18" />
          <stop offset="1" stopColor="#f4c66f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-lifeBark`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c9a172" />
          <stop offset=".38" stopColor="#9a7650" />
          <stop offset="1" stopColor="#4d3b2b" />
        </linearGradient>
        <radialGradient id={`${uid}-lifeFruit`} cx=".35" cy=".3" r=".75">
          <stop offset="0" stopColor="#fff3c2" />
          <stop offset=".45" stopColor="#f5c55a" />
          <stop offset="1" stopColor="#c27f2a" />
        </radialGradient>
      </defs>
      <ellipse cy="-300" rx="340" ry="250" fill={`url(#${uid}-lifeHalo)`} opacity={n(light * (0.6 + pulse * 0.12))} />
      <ellipse cy="6" rx="170" ry="20" fill="#07251f" opacity=".32" />
      {/* branches grow from inside the trunk, so no cut end is ever visible */}
      {branch([[-6, -150], [-48, -214], [-112, -252], [-176, -262]], [30, 20, 11, 4])}
      {branch([[6, -150], [50, -214], [114, -252], [178, -262]], [30, 20, 11, 4])}
      {branch([[-4, -190], [-30, -262], [-66, -320], [-112, -340]], [24, 15, 8, 3])}
      {branch([[4, -190], [32, -262], [68, -320], [114, -340]], [24, 15, 8, 3])}
      {branch([[0, -200], [-4, -280], [2, -350], [0, -400]], [26, 16, 9, 3])}
      {/* buttress roots */}
      {[-1, 1].map((s2) => (
        <g key={s2}>
          {branch([[s2 * 10, -70], [s2 * 46, -20], [s2 * 104, 2], [s2 * 168, 10]], [40, 24, 9, 1])}
          {branch([[s2 * 6, -40], [s2 * 26, -6], [s2 * 58, 12], [s2 * 92, 18]], [24, 14, 6, 1])}
        </g>
      ))}
      {branch([[0, 14], [-4, -70], [3, -150], [0, -214]], [104, 64, 50, 34])}
      <g fill="none" stroke="#5e4630" strokeLinecap="round" opacity=".42" strokeWidth="2.4">
        <path d="M-22 -10C-30 -60 -18 -110 -24 -170" />
        <path d="M14 -16C24 -70 12 -120 18 -186" />
        <path d="M-2 -40C2 -90 -6 -130 0 -176" opacity=".6" />
      </g>
      <g transform={`translate(0 -250) scale(${n(springStep(clamp(reveal), 0.07) * 1000) / 1000}) translate(0 250)`}>
        {clusters.map(([cx, cy, rx, ry], i) => (
          <LeafCluster key={i} x={cx} y={cy} rx={rx} ry={ry} seed={700 + i} tones={tones} frame={frame} leaf={17} calm={0.3} />
        ))}
        {fruits.map(([fx, fy], i) => {
          const sway = wind(frame + i * 19, fx, 0.4) * 1.6;
          return (
            <g key={i} transform={`translate(${n(fx + sway)} ${n(fy)})`}>
              <circle r="15" fill="#ffe7a0" opacity={n(light * (0.12 + 0.06 * Math.sin(frame * 0.06 + i * 1.7)))} />
              <path d="M0 -11Q1 -16 4 -19" stroke="#4f5a34" strokeWidth="2" fill="none" />
              <circle r="8" fill={`url(#${uid}-lifeFruit)`} />
              <path d="M-4 -3Q-3 -6 0 -6" stroke="#fffbe6" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            </g>
          );
        })}
      </g>
      {Array.from({length: 14}, (_, i) => {
        const period = 170 + hash(i + 3) * 120;
        const u = ((frame + hash(i + 8) * period) % period) / period;
        return (
          <circle
            key={i} cx={n((hash(i + 19) - 0.5) * 380 + Math.sin(u * TAU + i) * 16)} cy={n(-120 - u * 330)}
            r={n(1.4 + hash(i) * 1.8)} fill="#fff1c0" opacity={n(Math.sin(Math.PI * u) * 0.6 * light * reveal)}
          />
        );
      })}
    </g>
  );
};

/** A slender hanging cluster. Deliberately unlike any known fruit: Genesis names no species. */
export const KnowledgeFruit: React.FC<{glow: number}> = ({glow}) => (
  <g data-fruit="unidentified">
    <circle cy="12" r="14" fill="#d8a6ff" opacity={n(glow * 0.12)} />
    <path d="M0 -9Q-2 0 0 6" stroke="#8f8362" strokeWidth="2" fill="none" />
    {[[-5.5, 6, 18], [5.5, 9, -16], [0, 16, 0]].map(([fx, fy, rot], i) => (
      <g key={i} transform={`translate(${fx} ${fy}) rotate(${rot})`}>
        <path d="M0 -4C4 1 6.5 9 4 15C2 19.5 -2 19.5 -4 15C-6.5 9 -4 1 0 -4Z" fill={i === 2 ? '#e5a85a' : '#a4638e'} />
        <path d="M-2.2 6Q-2.8 11 -1 14" stroke="#ffe7c4" strokeWidth="1.5" fill="none" opacity=".85" strokeLinecap="round" />
      </g>
    ))}
  </g>
);

/** Tree of the knowledge of good and evil: two twisted trunks, deep teal and plum crown. */
export const TreeOfKnowledge: React.FC<{uid: string; x: number; y: number; size: number; frame: number; light?: number; reveal?: number; calm?: number}> = ({uid, x, y, size, frame, light = 1, reveal = 1, calm = 0}) => {
  if (reveal <= 0.001) return null;
  const teal: Tones = ['#0b2a33', '#174a4c', '#2d6a62', '#7fae98'];
  const plum: Tones = ['#1c1d3c', '#33305a', '#57497c', '#b496c2'];
  const clusters: [number, number, number, number, number][] = [
    [-158, -238, 70, 38, 0], [-118, -302, 78, 48, 1], [-34, -352, 90, 56, 0], [70, -366, 76, 48, 1], [142, -306, 80, 52, 0],
    [172, -232, 62, 36, 1], [-62, -272, 82, 50, 1], [52, -290, 90, 56, 0], [106, -246, 70, 40, 0], [-12, -234, 72, 40, 1],
  ];
  const fruits: Pt[] = [[-170, -214], [-128, -250], [-86, -238], [-40, -204], [24, -216], [76, -222], [128, -212], [178, -214], [-102, -296], [96, -306], [2, -282], [148, -262], [-30, -320]];
  return (
    <g data-set="tree-of-knowledge" transform={`translate(${n(x)} ${n(y)}) scale(${n(size * 1000) / 1000})`} opacity={n(clamp(reveal * 1.8))}>
      <defs>
        <radialGradient id={`${uid}-knowHalo`}>
          <stop offset="0" stopColor="#b79cf0" stopOpacity=".55" />
          <stop offset=".55" stopColor="#5c6fb0" stopOpacity=".2" />
          <stop offset="1" stopColor="#5c6fb0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-knowBark`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a99a94" />
          <stop offset=".4" stopColor="#66565c" />
          <stop offset="1" stopColor="#2d2636" />
        </linearGradient>
      </defs>
      <ellipse cy="-280" rx="320" ry="240" fill={`url(#${uid}-knowHalo)`} opacity={n(light * (0.75 + 0.12 * Math.sin(frame * 0.03)))} />
      <ellipse cy="8" rx="145" ry="18" fill="#04131c" opacity=".38" />
      {[-1, 1].map((s) => (
        <path key={s} d={ribbon([[s * 14, -40], [s * 52, 0], [s * 104, 12], [s * 152, 20]], [34, 18, 7, 1], 16)} fill={`url(#${uid}-knowBark)`} />
      ))}
      <path d={ribbon([[-34, 14], [-18, -56], [26, -108], [-4, -178], [-62, -244], [-112, -262]], [52, 30, 27, 23, 14, 6], 34)} fill={`url(#${uid}-knowBark)`} />
      <path d={ribbon([[36, 14], [20, -54], [-26, -112], [6, -176], [64, -248], [128, -276]], [50, 29, 26, 22, 13, 5], 34)} fill={`url(#${uid}-knowBark)`} />
      <path d={ribbon([[2, -170], [-8, -236], [-30, -298], [-24, -346]], [22, 14, 9, 3], 18)} fill={`url(#${uid}-knowBark)`} />
      <path d="M-28 4C-12 -48 30 -90 12 -128M30 -2C16 -52 -24 -96 -14 -136" fill="none" stroke="#d7c3cf" strokeWidth="2.2" opacity=".35" strokeLinecap="round" />
      <g transform={`translate(0 -250) scale(${n(springStep(clamp(reveal), 0.07) * 1000) / 1000}) translate(0 250)`}>
        {clusters.map(([cx, cy, rx, ry, kind], i) => (
          <LeafCluster key={i} x={cx} y={cy} rx={rx} ry={ry} seed={900 + i} tones={kind ? plum : teal} frame={frame} leaf={18} calm={calm} />
        ))}
        {fruits.map(([fx, fy], i) => (
          <g key={i} transform={`translate(${n(fx + wind(frame + i * 23, fx, calm) * 2.4)} ${n(fy)}) rotate(${n(Math.sin(frame * 0.045 + i) * 4 * (1 - calm * 0.8))}) scale(1.12)`}>
            <KnowledgeFruit glow={light * (0.55 + 0.45 * Math.sin(frame * 0.06 + i * 1.3))} />
          </g>
        ))}
      </g>
    </g>
  );
};

export const Bush: React.FC<{x: number; y: number; size: number; frame: number; seed: number; tones?: Tones; flower?: string}> = ({x, y, size, frame, seed, tones = GREENS.meadow, flower}) => (
  <g data-set="bush" transform={`translate(${n(x)} ${n(y)}) scale(${n(size * 1000) / 1000})`}>
    <ellipse cy="6" rx="96" ry="12" fill="#06201f" opacity=".24" />
    <LeafCluster x={-48} y={-28} rx={58} ry={38} seed={seed * 3 + 1} tones={tones} frame={frame} leaf={15} />
    <LeafCluster x={52} y={-24} rx={54} ry={34} seed={seed * 3 + 2} tones={tones} frame={frame} leaf={15} />
    <LeafCluster x={0} y={-48} rx={66} ry={48} seed={seed * 3 + 3} tones={tones} frame={frame} leaf={16} />
    {flower &&
      Array.from({length: 9}, (_, i) => (
        <Blossom key={i} x={(hash(seed + i) - 0.5) * 160} y={-18 - hash(seed * 2 + i) * 62} r={5} color={flower} frame={frame} seed={i} />
      ))}
  </g>
);

export const Blossom: React.FC<{x: number; y: number; r: number; color: string; frame: number; seed: number}> = ({x, y, r, color, frame, seed}) => (
  <g transform={`translate(${n(x + wind(frame + seed * 13, x) * 1.4)} ${n(y)})`}>
    {Array.from({length: 5}, (_, j) => (
      <ellipse key={j} cx={n(Math.cos(j * 1.2566) * r * 0.82)} cy={n(Math.sin(j * 1.2566) * r * 0.82)} rx={n(r * 0.72)} ry={n(r * 0.55)} transform={`rotate(${j * 72} ${n(Math.cos(j * 1.2566) * r * 0.82)} ${n(Math.sin(j * 1.2566) * r * 0.82)})`} fill={color} />
    ))}
    <circle r={n(r * 0.42)} fill="#eab94f" />
  </g>
);

export const Flowers: React.FC<{x: number; y: number; width: number; depth: number; count: number; frame: number; seed: number; colors?: string[]; open?: number}> = ({x, y, width, depth, count, frame, seed, colors = ['#ffe9bd', '#dcb6c6', '#f6cf73', '#c9d4f2'], open = 1}) => (
  <g data-set="flowers">
    {Array.from({length: count}, (_, i) => {
      const px = x + hash(seed + i * 3) * width;
      const row = hash(seed * 2 + i * 5);
      const py = y + row * depth;
      const stem = 14 + hash(seed + i) * 22;
      const k = 0.65 + row * 0.7;
      const sway = wind(frame + i * 7, px) * 3;
      const g = clamp(open * 1.5 - hash(seed + i * 11) * 0.5);
      return (
        <g key={i} transform={`translate(${n(px)} ${n(py)}) scale(${n(k * g * 100) / 100})`}>
          <path d={`M0 0Q${n(sway * 0.3)} ${n(-stem / 2)} ${n(sway)} ${n(-stem)}`} stroke="#4c7a52" strokeWidth="2" fill="none" />
          <path d={leafPath(0, -stem * 0.35, 11, -0.5, 0.3)} fill="#5b8c5a" />
          <Blossom x={sway} y={-stem} r={4.4 + hash(i + seed * 4) * 2.4} color={colors[i % colors.length]} frame={0} seed={0} />
        </g>
      );
    })}
  </g>
);

/** A fan of grass blades; each blade bends with the shared wind. */
export const Grass: React.FC<{x: number; y: number; height: number; spread: number; blades: number; frame: number; seed: number; color?: string; light?: string; calm?: number}> = ({x, y, height, spread, blades, frame, seed, color = '#356348', light = '#8fb172', calm = 0}) => {
  let dark = '', bright = '';
  const w = wind(frame + seed * 5, x, calm);
  for (let i = 0; i < blades; i++) {
    const bx = x + (hash(seed + i * 7) - 0.5) * spread;
    const h = height * (0.5 + hash(seed * 3 + i) * 0.6);
    const bend = (hash(seed * 5 + i) - 0.5) * h * 0.7 + w * h * 0.07 + Math.sin(frame * 0.06 + i + seed) * h * 0.012 * (1 - calm);
    const half = 2.2 + hash(i + seed) * 3.2;
    const d = `M${n(bx - half)} ${n(y)}Q${n(bx + bend * 0.2)} ${n(y - h * 0.62)} ${n(bx + bend)} ${n(y - h)}Q${n(bx + bend * 0.35 + half * 0.4)} ${n(y - h * 0.5)} ${n(bx + half)} ${n(y)}Z`;
    if (i % 3 === 0) bright += d;
    else dark += d;
  }
  return (
    <g data-set="grass">
      <path d={dark} fill={color} />
      <path d={bright} fill={light} />
    </g>
  );
};

/**
 * Broad tropical leaves. Besides framing the picture they provide the natural, non-explicit
 * coverage used wherever Adam or Eve appear before the fall.
 */
export const BroadLeaves: React.FC<{x: number; y: number; size: number; frame: number; seed: number; tones?: Tones; count?: number; spread?: number}> = ({x, y, size, frame, seed, tones = GREENS.meadow, count = 9, spread = 2.3}) => (
  <g data-set="broad-leaves" transform={`translate(${n(x)} ${n(y)}) scale(${n(size * 1000) / 1000})`}>
    {Array.from({length: count}, (_, i) => {
      const u = count === 1 ? 0.5 : i / (count - 1);
      const order = i % 2;
      const angle = -Math.PI / 2 + (u - 0.5) * spread + (hash(seed + i) - 0.5) * 0.25 + wind(frame + i * 29 + seed, x) * 0.022;
      const length = 150 + hash(seed * 2 + i) * 62 - Math.abs(u - 0.5) * 44;
      const bx = (u - 0.5) * 90;
      const droop = (u - 0.5) * 1.1;
      const c = Math.cos(angle), s = Math.sin(angle);
      const p = (a: number, b: number): Pt => [bx + a * c - b * s, a * s + b * c + Math.pow(a / length, 2) * 26 * Math.abs(droop)];
      const w = 31 + hash(seed + i * 4) * 13;
      const outline = spline([p(0, 0), p(length * 0.22, -w * 0.7), p(length * 0.52, -w), p(length * 0.8, -w * 0.62), p(length, 0), p(length * 0.8, w * 0.62), p(length * 0.52, w), p(length * 0.22, w * 0.7)], true);
      const rib = spline([p(0, 0), p(length * 0.35, 0), p(length * 0.68, 0), p(length * 0.96, 0)]);
      let veins = '';
      for (let k = 1; k < 6; k++) {
        const a = (length * k) / 7;
        for (const side of [-1, 1]) {
          const q0 = p(a, 0), q1 = p(a + length * 0.1, side * w * 0.45), q2 = p(a + length * 0.16, side * w * 0.72);
          veins += `M${n(q0[0])} ${n(q0[1])}Q${n(q1[0])} ${n(q1[1])} ${n(q2[0])} ${n(q2[1])}`;
        }
      }
      return (
        <g key={i}>
          <path d={outline} fill={tones[order ? 2 : 1]} stroke={tones[0]} strokeWidth="2" />
          <path d={veins} stroke={tones[3]} strokeWidth="1.3" fill="none" opacity=".34" />
          <path d={rib} stroke={tones[3]} strokeWidth="3" fill="none" opacity=".7" strokeLinecap="round" />
        </g>
      );
    })}
  </g>
);

export const Fern: React.FC<{x: number; y: number; size: number; frame: number; seed: number; tones?: Tones}> = ({x, y, size, frame, seed, tones = GREENS.forest}) => (
  <g data-set="fern" transform={`translate(${n(x)} ${n(y)}) scale(${n(size * 1000) / 1000})`}>
    {Array.from({length: 7}, (_, i) => {
      const side = (i - 3) / 3;
      const w = wind(frame + i * 19 + seed, x);
      const mid: Pt = [side * 62, -122 + Math.abs(side) * 20];
      const end: Pt = [side * 150 + w * 7, -88 + Math.abs(side) * 66];
      let fronds = '';
      for (let k = 1; k < 12; k++) {
        const u = k / 12;
        const px = 2 * (1 - u) * u * mid[0] + u * u * end[0];
        const py = 2 * (1 - u) * u * mid[1] + u * u * end[1];
        const dir = Math.atan2(2 * (1 - u) * mid[1] + 2 * u * (end[1] - mid[1]), 2 * (1 - u) * mid[0] + 2 * u * (end[0] - mid[0]));
        const len = 31 * (1 - u * 0.72);
        fronds += leafPath(px, py, len, dir + 1.05, 0.24) + leafPath(px, py, len, dir - 1.05, 0.24);
      }
      return (
        <g key={i}>
          <path d={fronds} fill={tones[1 + (i % 3)]} />
          <path d={`M0 0Q${n(mid[0])} ${n(mid[1])} ${n(end[0])} ${n(end[1])}`} stroke={tones[3]} strokeWidth="1.8" fill="none" opacity=".65" />
        </g>
      );
    })}
  </g>
);

export const Rock: React.FC<{x: number; y: number; rx: number; ry: number; seed: number; color?: string; light?: string}> = ({x, y, rx, ry, seed, color = '#5d6159', light = '#a4a58f'}) => (
  <g data-set="rock">
    <ellipse cx={n(x)} cy={n(y + ry * 0.62)} rx={n(rx * 1.12)} ry={n(ry * 0.35)} fill="#04181b" opacity=".3" />
    <path d={blob(x, y, rx, ry, seed, 0.28, 9)} fill={color} />
    <path d={`M${n(x - rx * 0.7)} ${n(y - ry * 0.28)}Q${n(x - rx * 0.2)} ${n(y - ry * 0.95)} ${n(x + rx * 0.44)} ${n(y - ry * 0.58)}`} fill="none" stroke={light} strokeWidth={n(Math.max(1.5, ry * 0.09))} opacity=".55" strokeLinecap="round" />
  </g>
);

/**
 * A leafy shrub with an exact height and width. Used as natural, art-directed coverage: scenes
 * set `height` from the character's pose so the plant always hides what it has to hide.
 */
export const Shrub: React.FC<{x: number; y: number; width: number; height: number; frame: number; seed: number; tones?: Tones; flower?: string; calm?: number}> = ({x, y, width, height, frame, seed, tones = GREENS.meadow, flower, calm = 0}) => {
  const half = width / 2;
  const spots: [number, number, number, number][] = [
    [-0.46, 0.22, 0.6, 0.3], [0.47, 0.2, 0.6, 0.28], [0, 0.26, 0.74, 0.34],
    [-0.38, 0.5, 0.6, 0.3], [0.4, 0.48, 0.58, 0.3], [0.02, 0.56, 0.72, 0.32],
    [-0.26, 0.72, 0.56, 0.22], [0.28, 0.74, 0.54, 0.22], [0, 0.82, 0.66, 0.19],
  ];
  return (
    <g data-set="shrub" transform={`translate(${n(x)} ${n(y)})`}>
      {spots.map(([sx, sy, rx, ry], i) => (
        <LeafCluster key={i} x={sx * half} y={-sy * height} rx={rx * half} ry={ry * height} seed={seed * 13 + i} tones={tones} frame={frame} leaf={Math.max(13, Math.min(25, width * 0.075))} calm={calm} />
      ))}
      {flower &&
        Array.from({length: 11}, (_, i) => (
          <Blossom key={i} x={(hash(seed + i * 3) - 0.5) * width * 0.82} y={-height * (0.12 + hash(seed * 2 + i) * 0.68)} r={Math.max(4, width * 0.017)} color={flower} frame={frame} seed={i} />
        ))}
    </g>
  );
};

/**
 * Natural coverage for a figure: a leafy shrub with volume reaching the full `height`, a few broad
 * leaves breaking its outline, and tall grass and flowers in front. Varied by seed so no two
 * scenes show the same bush.
 */
export const Cover: React.FC<{x: number; y: number; width: number; height: number; frame: number; seed: number; tones?: Tones; flower?: string; calm?: number}> = ({x, y, width, height, frame, seed, tones = GREENS.meadow, flower, calm = 0}) => {
  const lean = (hash(seed + 3) - 0.5) * 0.5;
  return (
    <g data-set="cover">
      <Fern x={x - width * (0.26 + lean * 0.2)} y={y} size={height / 150} frame={frame} seed={seed + 7} tones={tones} />
      <Shrub x={x} y={y} width={width} height={height} frame={frame} seed={seed} tones={tones} flower={flower} calm={calm} />
      <BroadLeaves x={x + width * (0.24 + lean * 0.3)} y={y + 4} size={height / 250} frame={frame} seed={seed + 2} tones={tones} count={5} spread={1.3} />
      <Grass x={x - width * 0.05} y={y + 2} height={height * 0.42} spread={width * 1.05} blades={Math.round(26 + width / 10)} frame={frame} seed={seed + 5} color={tones[1]} light={tones[3]} calm={calm} />
      {flower && <Flowers x={x - width * 0.45} y={y - 10} width={width * 0.9} depth={14} count={9} frame={frame} seed={seed + 9} colors={[flower, "#fff3d6", "#f0c9d4"]} />}
    </g>
  );
};

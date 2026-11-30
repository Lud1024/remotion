/** Narrator direction for Episode 02: every gesture and glance answers a specific phrase. */
import type {CharacterScript, LookCue} from '../core/animator';
import type {Cue} from '../core/gestures';
import type {Appearance} from '../shared/characters/Presenter';
import type {CharacterLighting} from '../core/CharacterRig';
import {easeInOut} from '../core/motion';
import {lerp} from '../core/util';
import {layout} from './layout';
import {M, scene, sceneAt, type SceneId} from './timing';

export const APPEARANCES: Appearance[] = [
  {from: 0, to: scene('formacion').start + 2, enter: 'none'},
  {from: M.detalle - 14, to: scene('rios').start + 6, enter: 'rise'},
  {from: M.algoInteresante - 18, to: M.buenaCreacion + 28, enter: 'rise'},
  {from: scene('epilogo').start + 4, to: M.esaParte, enter: 'rise'},
];

export function presenterScript(W: number, H: number): CharacterScript {
  const L = layout(W, H);
  const crown = (t: {x: number; y: number; s: number}) => ({x: t.x, y: t.y - 245 * t.s});
  const chip = (i: number) => ({x: L.recap.x + L.recap.w * 0.2, y: L.recap.y + i * L.recap.gap + 50});
  const anchor = (frame: number) => {
    const r = L.robot;
    let spot = r.hook;
    if (frame >= M.detalle - 60) spot = r.trees;
    if (frame >= M.algoInteresante - 60) spot = r.solo;
    if (frame >= scene('epilogo').start - 30) {
      const u = easeInOut((frame - scene('siguiente').start + 6) / 30);
      spot = {x: lerp(r.epilogue.x, r.teaser.x, u), y: lerp(r.epilogue.y, r.teaser.y, u), s: lerp(r.epilogue.s, r.teaser.s, u)};
    }
    return {x: spot.x, y: spot.y, scale: spot.s};
  };
  const cues: Cue[] = [
    // 1 · hook
    {at: 3, gesture: 'greeting', hold: 20, prep: 6, exec: 18},
    {at: 62, gesture: 'explaining', hold: 82, expr: 'curious'},
    {at: M.primerArbol - 18, gesture: 'pointing', hold: 24, target: crown(L.hook.life), expr: 'happy'},
    {at: M.dosArboles - 14, gesture: 'countTwo', hold: 38, expr: 'wow'},
    // 2 · the question that rewinds the story
    {at: M.preguntaAntes - 14, gesture: 'thoughtful', hold: 58, expr: 'curious'},
    // 5 · the two trees
    {at: M.detalle - 8, gesture: 'countOne', hold: 40, expr: 'curious'},
    {at: M.arbolVida - 20, gesture: 'pointing', hold: 20, target: crown(L.trees.life), expr: 'tender'},
    {at: M.arbolConocimiento - 4, gesture: 'pointing', hold: 40, target: crown(L.trees.knowledge), expr: 'serious'},
    // 9 · something interesting
    {at: M.algoInteresante - 14, gesture: 'countOne', hold: 48, expr: 'curious'},
    {at: M.buenaCreacion - 20, gesture: 'explaining', hold: 26, expr: 'happy'},
    // 14 · recap, counted on the glove
    {at: scene('epilogo').start + 8, gesture: 'explaining', hold: 52, expr: 'happy'},
    {at: M.vivia - 14, gesture: 'countOne', hold: 34, expr: 'happy'},
    {at: M.teniaResponsabilidad - 20, gesture: 'countTwo', hold: 42, expr: 'happy'},
    {at: M.recibioInstruccion - 20, gesture: 'countThree', hold: 24, expr: 'serious'},
    // 15 · the open question
    {at: M.queSucederia - 6, gesture: 'thoughtful', hold: 44, expr: 'serious'},
    {at: M.prueba - 18, gesture: 'pointing', hold: 20, target: crown(L.teaserTree), expr: 'serious'},
  ];
  const look = (at: number, target: {x: number; y: number} | null, head = 0.45): LookCue => ({at, target, head});
  const looks: LookCue[] = [
    look(0, null, 0.3),
    look(M.primerArbol - 24, crown(L.hook.life), 0.6),
    look(M.dosArboles - 18, null),
    look(M.dosArboles + 18, crown(L.hook.knowledge), 0.65),
    look(M.preguntaAntes - 12, null),
    look(M.preguntaAntes + 44, {x: W * 0.6, y: H * 0.8}, 0.55),
    look(M.detalle - 40, null),
    look(M.arbolVida - 22, crown(L.trees.life), 0.62),
    look(M.arbolVida + 24, null),
    look(M.arbolConocimiento - 8, crown(L.trees.knowledge), 0.65),
    look(M.arbolConocimiento + 36, null),
    look(M.arbolConocimiento + 58, crown(L.trees.knowledge), 0.5),
    look(M.algoInteresante - 40, null),
    look(M.buenaCreacion - 6, {x: W * 0.82, y: H * 0.45}, 0.55),
    look(scene('epilogo').start, null),
    look(M.vivia - 4, chip(0), 0.5),
    look(M.vivia + 22, null),
    look(M.teniaResponsabilidad - 4, chip(1), 0.5),
    look(M.teniaResponsabilidad + 24, null),
    look(M.recibioInstruccion - 4, chip(2), 0.5),
    look(M.recibioInstruccion + 22, null),
    look(M.prueba - 22, crown(L.teaserTree), 0.62),
    look(M.prueba + 16, null),
  ];
  return {anchor, cues, looks, speech: [], baseExpr: 'calm'};
}

/** Key light and rim colour picked up from the set behind the robot. */
const LIGHT: Partial<Record<SceneId, CharacterLighting>> = {
  gancho: {key: '#f4d79a', fill: '#5a86b4', strength: 0.34},
  antes: {key: '#ffd3a0', fill: '#7d8fc0', strength: 0.32},
  arboles: {key: '#fff0c0', fill: '#8fd0c0', strength: 0.24},
  solo: {key: '#ffc28c', fill: '#8a86c8', strength: 0.36},
  epilogo: {key: '#ffdc98', fill: '#8fb4c0', strength: 0.3},
  siguiente: {key: '#ffb98c', fill: '#9a8ae0', strength: 0.4},
};
export const presenterLight = (frame: number): CharacterLighting => LIGHT[sceneAt(frame).id] ?? {key: '#ffe2af', fill: '#80a9d5', strength: 0.26};

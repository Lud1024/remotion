/** The storyboard: which set draws each narrated block, how it enters and what it is titled. */
import type React from 'react';
import type {TrackScene, TransitionKind} from '../shared/transitions/SceneTrack';
import type {TitleCue} from '../shared/typography/SceneTitle';
import {TwoTrees} from './scenes/Opening';
import {Origins} from './scenes/Formation';
import {EdenReveal, NamedTrees} from './scenes/GardenScenes';
import {FourRivers} from './scenes/Rivers';
import {WorkAndWord} from './scenes/Work';
import {Alone, Naming} from './scenes/Companion';
import {DeepSleep} from './scenes/Eve';
import {Encounter, OneFlesh} from './scenes/Together';
import {Recap, NextChapter} from './scenes/Epilogue';
import type {SceneProps} from './scenes/types';
import {M, SCENES, scene, type SceneId} from './timing';

interface Direction {
  render: React.FC<SceneProps>;
  transition: TransitionKind;
  length: number;
  set?: string;
  label: string;
}

export const DIRECTION: Record<SceneId, Direction> = {
  gancho: {render: TwoTrees, transition: 'none', length: 0, label: '01 · Dos árboles especiales'},
  antes: {render: Origins, transition: 'sweep', length: 24, set: 'earth', label: '02 · Antes del huerto'},
  formacion: {render: Origins, transition: 'none', length: 0, set: 'earth', label: '03 · La formación de Adán'},
  huerto: {render: EdenReveal, transition: 'light', length: 26, label: '04 · El huerto de Edén'},
  arboles: {render: NamedTrees, transition: 'zoom', length: 22, label: '05 · Los dos árboles'},
  rios: {render: FourRivers, transition: 'rise', length: 22, label: '06 · Los cuatro ríos'},
  labrar: {render: WorkAndWord, transition: 'zoom', length: 20, set: 'work', label: '07 · Labrar y guardar'},
  instruccion: {render: WorkAndWord, transition: 'none', length: 0, set: 'work', label: '08 · La instrucción'},
  solo: {render: Alone, transition: 'dissolve', length: 26, label: '09 · No es bueno que esté solo'},
  animales: {render: Naming, transition: 'dissolve', length: 22, label: '10 · Los animales reciben nombre'},
  sueno: {render: DeepSleep, transition: 'dissolve', length: 24, label: '11 · La formación de Eva'},
  encuentro: {render: Encounter, transition: 'light', length: 22, label: '12 · El encuentro'},
  unacarne: {render: OneFlesh, transition: 'dissolve', length: 28, label: '13 · Una sola carne'},
  epilogo: {render: Recap, transition: 'dissolve', length: 22, label: '14 · Resumen'},
  siguiente: {render: NextChapter, transition: 'zoom', length: 24, label: '15 · Hacia Génesis 3'},
};

export const TRACK: TrackScene<SceneProps>[] = SCENES.map((s) => ({
  id: s.id, name: DIRECTION[s.id].label, start: s.start, end: s.end,
  transition: DIRECTION[s.id].transition, length: DIRECTION[s.id].length, render: DIRECTION[s.id].render, set: DIRECTION[s.id].set,
}));

const lines = (id: SceneId) => scene(id).title.split('\n');
const standard = (id: SceneId, length = 108, patch: Partial<TitleCue> = {}): TitleCue => ({
  from: scene(id).start + 10, to: Math.min(scene(id).start + 10 + length, scene(id).end - 4), kicker: scene(id).reference, lines: lines(id), ...patch,
});

export const TITLES: TitleCue[] = [
  {from: 0, to: 158, kicker: 'Conociendo la Biblia · Episodio 2', lines: ['EL HUERTO', 'DE EDÉN'], size: 1.14},
  {from: M.dosArboles - 6, to: scene('antes').start - 2, kicker: 'Génesis 2', lines: ['HABÍA DOS'], lineAt: [M.dosArboles]},
  standard('antes', 96),
  standard('formacion', 108),
  standard('huerto', 108, {from: M.planto - 6}),
  standard('arboles', 92),
  standard('rios', 110),
  // both words of the task arrive with the narrator
  {from: M.responsabilidad - 12, to: M.instruccion - 12, kicker: scene('labrar').reference, lines: lines('labrar'), lineAt: [M.labrar - 3, M.guardar - 3]},
  standard('instruccion', 112, {from: M.instruccion - 4}),
  standard('solo', 112, {from: M.noBueno - 40, to: scene('solo').end - 4, lineAt: [M.noBueno - 3, M.solo - 12]}),
  standard('animales', 100),
  standard('sueno', 100),
  standard('encuentro', 104, {from: M.hueso - 8, to: scene('encuentro').end - 2, align: 'center', size: 0.9}),
  standard('unacarne', 108, {from: M.unaSola - 40, to: M.desnudos - 8, size: 0.95}),
  standard('epilogo', 104),
  standard('siguiente', 90, {from: M.queSucederia - 2, to: M.esaParte - 4, size: 0.78}),
].sort((a, b) => a.from - b.from);

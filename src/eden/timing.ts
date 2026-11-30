import alignment from './alignment.json';
import type {CaptionPage, TimedWord} from '../shared/captions/Captions';

export const STORY = alignment;
export const FPS = alignment.fps;
export const TOTAL = alignment.durationInFrames;
export const WORDS: TimedWord[] = alignment.words;
export const PAGES: CaptionPage[] = alignment.pages;
/** Word-anchored story beats in absolute frames. Visuals, gestures and sound all read these. */
export const M = alignment.markers;

export type SceneId =
  | 'gancho' | 'antes' | 'formacion' | 'huerto' | 'arboles' | 'rios' | 'labrar' | 'instruccion'
  | 'solo' | 'animales' | 'sueno' | 'encuentro' | 'unacarne' | 'epilogo' | 'siguiente';

export interface SceneSpec {
  id: SceneId;
  title: string;
  reference: string;
  start: number;
  end: number;
}
export const SCENES = alignment.scenes as SceneSpec[];
export const scene = (id: SceneId) => SCENES.find((s) => s.id === id)!;
export const sceneIndexAt = (frame: number) => {
  let index = 0;
  for (let i = 0; i < SCENES.length; i++) if (frame >= SCENES[i].start) index = i;
  return index;
};
export const sceneAt = (frame: number) => SCENES[sceneIndexAt(frame)];

/**
 * Lip-sync for a Spanish narration. HONESTY NOTE: mouth shapes are ESTIMATED from the spelling
 * of each aligned word and modulated by the recording's energy. This is not phonetic alignment.
 */
import {mouthAt, type Viseme, type VisemeCue, type VisemeTrack, type MouthShape} from '../../core/lipsync';
import type {TimedWord} from '../captions/Captions';

const VOWEL: Record<string, Viseme> = {a: 'D', e: 'C', i: 'B', o: 'E', u: 'F'};

/** Spanish spelling → sounding letters (silent h and u, ll, rr, seseo). */
export function spanishSounds(word: string): string {
  return word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z]/g, '')
    .replace(/ch/g, 's')
    .replace(/h/g, '')
    .replace(/qu(?=[ei])/g, 'k')
    .replace(/gu(?=[ei])/g, 'g')
    .replace(/ll/g, 'y')
    .replace(/rr/g, 'r');
}

export function buildNarrationTrack(words: TimedWord[]): VisemeTrack {
  const cues: VisemeCue[] = [{t: 0, v: 'X'}];
  words.forEach((word, k) => {
    const events: {v: Viseme; w: number}[] = [];
    for (const letter of spanishSounds(word.text)) {
      if (VOWEL[letter]) events.push({v: VOWEL[letter], w: 1.35});
      else if ('bmpv'.includes(letter)) events.push({v: 'A', w: 0.55}); // Spanish «v» is bilabial
      else if (letter === 'f') events.push({v: 'G', w: 0.55});
      else if (letter === 'l') events.push({v: 'H', w: 0.5});
      else events.push({v: 'B', w: 0.45});
    }
    const total = events.reduce((s, e) => s + e.w, 0) || 1;
    const start = word.startMs / 1000, length = (word.endMs - word.startMs) / 1000;
    let t = 0;
    for (const e of events) {
      const at = start + (t / total) * length;
      if (cues[cues.length - 1].v !== e.v) cues.push({t: at, v: e.v});
      t += e.w;
    }
    const next = words[k + 1];
    if (!next || next.startMs - word.endMs > 90) cues.push({t: word.endMs / 1000, v: 'X'});
  });
  return {cues, provisional: true, source: 'estimated from Spanish spelling + audio energy (NOT phonetic alignment)'};
}

/** Energy with a fast attack and a short release, so the jaw never flickers. */
export function speechEnergy(envelope: number[], envelopeHz: number, seconds: number): number {
  const i = Math.floor(seconds * envelopeHz);
  const at = (k: number) => envelope[Math.max(0, Math.min(envelope.length - 1, k))] ?? 0;
  return Math.max(at(i), at(i - 1) * 0.82, at(i - 2) * 0.6, at(i + 1) * 0.7);
}

/** Mouth parameters for the rig at `seconds` (the visual leads the sound by 35 ms). */
export function mouthForTime(track: VisemeTrack, envelope: number[], envelopeHz: number, seconds: number): MouthShape {
  const shape = mouthAt(track, seconds + 0.035);
  const energy = speechEnergy(envelope, envelopeHz, seconds + 0.015);
  if (energy < 0.045) return {...shape, open: 0, teeth: 0, tongue: 0, bite: 0};
  const strength = Math.min(1, Math.sqrt(energy) * 1.18);
  const open = shape.press > 0.5 ? shape.open : (0.1 + shape.open * 0.86) * strength;
  return {...shape, open: Math.max(0, Math.min(1, open))};
}

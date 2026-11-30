/** Temporal consistency of Episode 02: narration, words, captions, scenes, markers and lip-sync. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {probeDuration, sha256} from '../lib/media.mjs';
import {loadTs} from '../lib/load-ts.mjs';

const config = JSON.parse(fs.readFileSync('src/eden/episode.json', 'utf8'));
const d = JSON.parse(fs.readFileSync('src/eden/alignment.json', 'utf8'));
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

assert.equal(await sha256('public/' + d.file), d.sha256, 'El audio no coincide con la alineación');
assert.ok(Math.abs(probeDuration('public/' + d.file) - d.durationSec) < 0.001);
assert.equal(d.durationInFrames, Math.ceil((d.durationSec + config.closingSeconds) * d.fps), 'La composición no es audio + cierre');

const script = fs.readFileSync(`${config.docs}/guion.txt`, 'utf8').trim().split(/\s+/).map(norm);
assert.deepEqual(d.words.map((w) => norm(w.text)), script, 'Las palabras no cubren exactamente el guion');

let silentWords = 0;
for (let i = 0; i < d.words.length; i++) {
  const w = d.words[i];
  assert.ok(w.startMs >= 0 && w.endMs > w.startMs && w.endMs <= d.durationSec * 1000, 'Marca inválida: ' + w.text);
  if (i) assert.ok(w.startMs >= d.words[i - 1].endMs, 'Solapamiento antes de ' + w.text);
  const length = w.endMs - w.startMs;
  assert.ok(length >= 60 && length <= 1500, `Duración sospechosa (${length} ms): ${w.text}`);
  const slice = d.envelope.slice(Math.floor(w.startMs / 20), Math.ceil(w.endMs / 20));
  const voiced = slice.filter((v) => v > 0.05).length / Math.max(1, slice.length);
  assert.ok(Math.max(0, ...slice) > 0.1, 'Palabra sin energía de voz: ' + w.text);
  if (voiced < 0.5) silentWords++;
}
assert.ok(silentWords / d.words.length < 0.05, 'Demasiadas palabras caen sobre silencio: ' + silentWords);
// no word may straddle a long measured pause
for (const s of d.silences.filter((x) => x.end - x.start >= 300)) {
  const inside = d.words.filter((w) => w.startMs < s.start + 40 && w.endMs > s.end - 40);
  assert.equal(inside.length, 0, `Una palabra cruza la pausa ${s.start}–${s.end}: ${inside.map((w) => w.text)}`);
}

const shown = [];
let inRange = 0, hiddenPauses = 0;
for (let i = 0; i < d.pages.length; i++) {
  const p = d.pages[i];
  assert.ok(p.startMs < p.endMs && p.wordIndices.length >= 1 && p.wordIndices.length <= 6);
  assert.ok(p.text.length <= 44, 'Subtítulo demasiado largo: ' + p.text);
  if (i) assert.ok(p.startMs >= d.pages[i - 1].endMs, 'Subtítulos solapados');
  assert.equal(p.text, p.wordIndices.map((n) => d.words[n].text).join(' '));
  assert.equal(p.startMs, d.words[p.wordIndices[0]].startMs);
  const lastEnd = d.words[p.wordIndices.at(-1)].endMs;
  assert.ok(p.endMs >= lastEnd && p.endMs - lastEnd <= 380, 'El subtítulo permanece demasiado tras la voz: ' + p.text);
  const next = d.pages[i + 1];
  if (next && next.startMs - lastEnd > 380) {
    assert.ok(p.endMs < next.startMs, 'No desaparece en una pausa larga: ' + p.text);
    hiddenPauses++;
  }
  if (p.wordIndices.length >= 3) inRange++;
  shown.push(...p.wordIndices);
}
assert.deepEqual(shown, d.words.map((_, i) => i), 'Cada palabra debe aparecer una vez y en orden');
assert.ok(inRange / d.pages.length >= 0.85, 'Demasiados grupos de menos de tres palabras');

const emphasised = d.words.filter((w) => w.emphasis);
assert.equal(emphasised.length, config.emphasis.length);
assert.ok(emphasised.length / d.words.length < 0.1, 'Demasiado énfasis: parecería karaoke');

assert.deepEqual(d.scenes.map((s) => s.id), config.scenes.map((s) => s.id));
let cursor = 0;
for (const s of d.scenes) {
  assert.equal(s.start, cursor);
  assert.ok(s.end - s.start >= 90, 'Escena demasiado corta: ' + s.id);
  const first = (d.words[s.wordIndex].startMs / 1000) * d.fps;
  assert.ok(first - s.start <= 14 && first - s.start >= -6, `La escena ${s.id} no entra con su frase`);
  cursor = s.end;
}
assert.equal(cursor, d.durationInFrames);
for (const [name, frame] of Object.entries(d.markers)) assert.ok(frame >= 0 && frame < d.durationInFrames, 'Marcador fuera de rango: ' + name);
assert.ok(d.markers.close >= Math.floor(d.durationSec * d.fps), 'El cierre empieza antes de terminar la voz');
assert.ok((d.words.at(-1).endMs / 1000) * d.fps <= d.markers.close);

/* lip-sync: estimated visemes, closed during real pauses, open while speaking */
const {buildNarrationTrack, mouthForTime} = loadTs('src/shared/audio/narration.ts');
const track = buildNarrationTrack(d.words);
assert.equal(track.provisional, true, 'Los visemas son estimados y deben declararse así');
for (let i = 1; i < track.cues.length; i++) assert.ok(track.cues[i].t >= track.cues[i - 1].t - 1e-6, 'Visemas desordenados');
let pauseSamples = 0, openInPause = 0, voicedSamples = 0, openInVoice = 0;
for (let frame = 0; frame < d.durationInFrames; frame++) {
  const ms = (frame / d.fps) * 1000;
  const pause = d.silences.some((s) => ms > s.start + 90 && ms < s.end - 90) || ms > d.durationSec * 1000;
  const open = mouthForTime(track, d.envelope, d.envelopeHz, frame / d.fps).open;
  if (pause) {
    pauseSamples++;
    if (open > 0.12) openInPause++;
  } else if (d.envelope[Math.floor((ms / 1000) * d.envelopeHz)] > 0.25) {
    voicedSamples++;
    if (open > 0.05) openInVoice++;
  }
}
assert.ok(openInPause / Math.max(1, pauseSamples) < 0.02, 'La boca se mueve durante las pausas');
assert.ok(openInVoice / voicedSamples > 0.85, 'La boca permanece cerrada mientras habla');

const report = {
  words: d.words.length, captionPages: d.pages.length, pagesWith3to6Words: `${inRange}/${d.pages.length}`,
  longPausesWithoutCaption: hiddenPauses, emphasisedWords: emphasised.length, emphasisShare: Math.round((emphasised.length / d.words.length) * 1000) / 10 + '%',
  wordsMostlyOverLowEnergy: silentWords, scenes: d.scenes.length, markers: Object.keys(d.markers).length,
  audioSeconds: d.durationSec, videoFrames: d.durationInFrames, videoSeconds: d.durationInFrames / d.fps,
  lipSync: {method: track.source, mouthOpenInPauses: `${openInPause}/${pauseSamples} fotogramas`, mouthMovingWhileVoiced: `${openInVoice}/${voicedSamples} fotogramas`},
  note: 'Comprueban coherencia temporal. Los tiempos por palabra proceden de alineación automática y las formas de boca son estimadas; no es anotación fonética humana.',
};
fs.writeFileSync(`${config.docs}/reporte-sincronizacion.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));

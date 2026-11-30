/**
 * Measures the real master mix of Episode 02.
 *   node tools/eden/check_audio.mjs                        master WAV + stems
 *   node tools/eden/check_audio.mjs out/video.mp4 [...]    also the audio inside rendered files
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {decodeAudio, measureLoudness, probeDuration, readWav, sha256, dB, ffprobe} from '../lib/media.mjs';
import {biquad, SR} from '../lib/synth.mjs';

const data = JSON.parse(fs.readFileSync('src/eden/alignment.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('src/eden/sound.json', 'utf8'));
const master = 'public/audio/eden/generated/master.wav';
const qa = 'qa/eden/audio';
const duration = data.durationInFrames / data.fps;

assert.equal(await sha256('public/' + data.file), data.sha256, 'La narración original fue modificada');
const mix = readWav(master);
assert.equal(mix.sampleRate, SR);
assert.equal(mix.channels.length, 2);
assert.ok(Math.abs(mix.frames / SR - duration) < 1 / data.fps, 'La mezcla no dura lo mismo que la composición');
let clipped = 0;
for (const c of mix.channels) for (const v of c) if (Math.abs(v) >= 0.999) clipped++;
assert.equal(clipped, 0, 'Hay muestras saturadas');

const loudness = measureLoudness(master);
assert.ok(Math.abs(loudness.integratedLufs + 16) <= 0.5, 'Sonoridad fuera de −16 ±0,5 LUFS: ' + loudness.integratedLufs);
assert.ok(loudness.truePeakDb <= -1.8, 'Pico verdadero demasiado alto: ' + loudness.truePeakDb);

/* ---- the voice in the mix is the original recording: same timing, same speed ---------- */
const original = decodeAudio('public/' + data.file, SR, 1, `${qa}/source-48k.wav`).channels[0];
const voice = readWav(`${qa}/voice-stem.wav`).channels[0];
const correlation = (lag) => {
  let ab = 0, aa = 0, bb = 0;
  for (let i = Math.max(0, -lag); i < original.length && i + lag < voice.length; i += 5) {
    ab += original[i] * voice[i + lag];
    aa += original[i] ** 2;
    bb += voice[i + lag] ** 2;
  }
  return ab / Math.sqrt(aa * bb);
};
const lags = [-960, -480, -96, -1, 0, 1, 96, 480, 960].map((lag) => ({lag, r: correlation(lag)}));
const best = lags.reduce((a, b) => (b.r > a.r ? b : a));
assert.equal(best.lag, 0, 'La voz está desplazada dentro de la mezcla');
assert.ok(best.r > 0.9999, 'La voz de la mezcla difiere del original: ' + best.r);

/* ---- intelligibility: voice over backing while speaking, full band and phone band ------ */
const bed = readWav(`${qa}/bed-stem.wav`);
const voiceStereo = readWav(`${qa}/voice-stem.wav`);
const speaking = (seconds) => data.words.some((w) => seconds * 1000 >= w.startMs && seconds * 1000 < w.endMs);
const activeBlocks = [];
for (let k = 0; k < Math.floor(duration * 10); k++) if (speaking(k / 10 + 0.05)) activeBlocks.push(k);
const phone = (channels) =>
  channels.map((c) => {
    const high = biquad('high', 300), low = biquad('low', 4000);
    return c.map((v) => low(high(v)));
  });
const energy = (channels, blocks) => {
  let sum = 0, count = 0;
  for (const k of blocks) {
    for (let i = k * (SR / 10); i < (k + 1) * (SR / 10) && i < channels[0].length; i += 2) {
      sum += (channels[0][i] ** 2 + channels[1][i] ** 2) / 2;
      count++;
    }
  }
  return Math.sqrt(sum / Math.max(1, count));
};
const separation = (v, b) => {
  const values = activeBlocks.map((k) => dB(energy(v, [k])) - dB(energy(b, [k]))).sort((x, y) => x - y);
  return {averageDb: dB(energy(v, activeBlocks)) - dB(energy(b, activeBlocks)), worstTenthDb: values[Math.floor(values.length * 0.1)]};
};
const full = separation(voiceStereo.channels, bed.channels);
const telephone = separation(phone(voiceStereo.channels), phone(bed.channels));
assert.ok(full.averageDb >= 14, 'El fondo compite con la voz: ' + full.averageDb);
assert.ok(telephone.averageDb >= 14, 'En banda de teléfono el fondo compite con la voz: ' + telephone.averageDb);

/* ---- the effects keep enough mid-range to survive small speakers ------------------------ */
const effects = readWav(`${qa}/effects-stem.wav`);
const effectsPhone = phone(effects.channels);
const everything = Array.from({length: Math.floor(duration * 10)}, (_, k) => k);
const retainedDb = dB(energy(effectsPhone, everything)) - dB(energy(effects.channels, everything));
assert.ok(retainedDb > -12, 'Los efectos dependen demasiado de los graves');

/* ---- selected cues really sound on their frame ------------------------------------------ */
const windowDb = (channels, from, to) => {
  let sum = 0, count = 0;
  for (let i = Math.max(0, Math.round(from * SR)); i < Math.min(channels[0].length, Math.round(to * SR)); i++) {
    sum += channels[0][i] ** 2 + channels[1][i] ** 2;
    count += 2;
  }
  return dB(Math.sqrt(sum / Math.max(1, count)));
};
const onsetKinds = ['chime', 'label', 'dig', 'naming', 'recap', 'pick'];
const onsets = manifest.events
  .filter((e) => onsetKinds.includes(e.kind))
  .map((e) => ({kind: e.kind, note: e.note, frame: e.frame, riseDb: windowDb(effects.channels, e.at, e.at + 0.16) - windowDb(effects.channels, e.at - 0.14, e.at - 0.02)}));
const weak = onsets.filter((o) => o.riseDb < 1);
assert.ok(weak.length <= Math.floor(onsets.length * 0.12), 'Efectos sin ataque audible en su fotograma: ' + JSON.stringify(weak));
const M = data.markers;
for (const name of ['pison', 'gihon', 'hidekel', 'eufrates']) {
  assert.ok(manifest.events.some((e) => e.kind === 'label' && e.note === name && Math.abs(e.frame - M[name]) <= 1), 'Falta el sonido de ' + name);
}

const rendered = [];
for (const file of process.argv.slice(2)) {
  const info = JSON.parse(ffprobe(['-v', 'error', '-show_entries', 'stream=codec_name,codec_type,width,height,r_frame_rate,sample_rate,channels,pix_fmt', '-of', 'json', file]).stdout);
  const m = measureLoudness(file);
  const length = probeDuration(file);
  assert.ok(Math.abs(length - duration) < 0.15, 'Duración del render inesperada: ' + length);
  assert.ok(Math.abs(m.integratedLufs + 16) <= 0.6 && m.truePeakDb <= -1, `Audio del render fuera de rango: ${m.integratedLufs} LUFS, ${m.truePeakDb} dBTP`);
  rendered.push({file, durationSec: length, sizeBytes: fs.statSync(file).size, streams: info.streams, ...m});
}

const round = (v) => Math.round(v * 100) / 100;
const report = {
  master: {durationSec: mix.frames / SR, sampleRate: SR, channels: 2, clippedSamples: clipped, ...loudness},
  limiter: manifest.limiter,
  voiceIntegrity: {bestLagSamples: best.lag, correlation: Math.round(best.r * 1e6) / 1e6},
  voiceOverBacking: {fullBand: {averageDb: round(full.averageDb), worstTenthDb: round(full.worstTenthDb)}, phoneBand300to4000: {averageDb: round(telephone.averageDb), worstTenthDb: round(telephone.worstTenthDb)}},
  effectsRetainedInPhoneBandDb: round(retainedDb),
  cueOnsets: {checked: onsets.length, withoutClearAttack: weak.map((w) => `${w.kind}@${w.frame}`)},
  events: manifest.events.length,
  rendered,
  note: 'La banda de teléfono es una simulación; conviene una escucha en un dispositivo físico.',
};
fs.writeFileSync('docs/episodios/02-eden/reporte-audio.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));

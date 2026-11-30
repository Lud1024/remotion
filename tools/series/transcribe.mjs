/**
 * Generic transcription for any episode: `node tools/series/transcribe.mjs src/eden/episode.json`
 *
 * Two independent whisper.cpp readings (word segments + DTW token timestamps):
 *   full    — the whole narration in one decode
 *   chunked — short pieces cut in the middle of measured pauses (less DTW drift, second opinion)
 * Both are stored compactly in the episode docs so the alignment can be recalculated without Whisper.
 */
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {ffmpeg, probeDuration, readWav, sha256} from '../lib/media.mjs';
import {CLI, MODEL, CACHE} from './setup-whisper.mjs';
import {findSilences, rmsTrack} from '../lib/speech.mjs';

const config = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const source = 'public/' + config.audio;
const work = `${CACHE}/${config.id}`;
fs.mkdirSync(work, {recursive: true});
const wav = `${work}/narration-16k.wav`;
ffmpeg(['-y', '-v', 'error', '-i', source, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav]);

const durationSec = probeDuration(source);
const pcm = readWav(wav);
const silences = findSilences(rmsTrack(pcm.channels[0], pcm.sampleRate), 280);

const cuts = [0];
while (cuts.at(-1) + 11 < durationSec) {
  const previous = cuts.at(-1);
  const options = silences.map((s) => (s.start + s.end) / 2000).filter((t) => t > previous + 5.5 && t < previous + 12);
  options.sort((a, b) => Math.abs(a - previous - 8.5) - Math.abs(b - previous - 8.5));
  cuts.push(options[0] ?? previous + 10);
}
cuts.push(durationSec);

function decode(file, base) {
  const r = spawnSync(CLI, ['-m', MODEL, '-f', file, '-l', config.language, '-t', '8', '-ng', '-nfa', '-dtw', 'small', '-ojf', '-of', base, '-ml', '1', '-sow'], {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024});
  if (r.status !== 0) throw new Error(r.stderr);
  return JSON.parse(fs.readFileSync(base + '.json', 'utf8')).transcription.filter((s) => s.text.trim());
}

const compact = (segment, offsetMs = 0) => ({
  text: segment.text.trim(),
  from: segment.offsets.from + offsetMs,
  to: segment.offsets.to + offsetMs,
  tokens: segment.tokens
    .filter((t) => !t.text.startsWith('[_'))
    .map((t) => ({text: t.text, dtwMs: t.t_dtw >= 0 ? t.t_dtw * 10 + offsetMs : null, p: Math.round(t.p * 1000) / 1000})),
});

console.log('Lectura completa…');
const full = decode(wav, `${work}/full`).map((s) => compact(s));
const chunked = [];
for (let i = 0; i < cuts.length - 1; i++) {
  const part = `${work}/part-${i}`;
  ffmpeg(['-y', '-v', 'error', '-ss', cuts[i].toFixed(3), '-t', (cuts[i + 1] - cuts[i]).toFixed(3), '-i', wav, '-c:a', 'pcm_s16le', part + '.wav']);
  chunked.push(...decode(part + '.wav', part).map((s) => compact(s, Math.round(cuts[i] * 1000))));
  console.log(`  fragmento ${i + 1}/${cuts.length - 1}`);
}

const target = `${config.docs}/whisper`;
fs.mkdirSync(target, {recursive: true});
const meta = {audio: config.audio, sha256: await sha256(source), durationSec, engine: 'whisper.cpp v1.9.2, ggml-small multilingual, -dtw small'};
fs.writeFileSync(`${target}/full.json`, JSON.stringify({...meta, words: full}) + '\n');
fs.writeFileSync(`${target}/chunked.json`, JSON.stringify({...meta, cuts, words: chunked}) + '\n');
console.log(`Palabras: lectura completa ${full.length}, por fragmentos ${chunked.length}`);
console.log(chunked.map((w) => w.text).join(' '));

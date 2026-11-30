/**
 * Generic word alignment for any episode: `node tools/series/align.mjs src/eden/episode.json`
 *
 * 1. Script words are matched to the chunked Whisper reading by edit distance (1:1 or 2:1 merges).
 * 2. Pauses are measured on the real signal and assigned to a word boundary using DTW anchors.
 * 3. Inside each spoken stretch, boundaries blend DTW anchors with syllable proportions and are
 *    snapped to the nearest local energy minimum.
 * These are automatic estimates, NOT a human phonetic annotation.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {serializeSrt} from '@remotion/captions';
import {ffmpeg, probeDuration, readWav, sha256, dB, measureLoudness} from '../lib/media.mjs';
import {findSilences, rmsTrack, HOP_MS} from '../lib/speech.mjs';

const config = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const source = 'public/' + config.audio;
const chunked = JSON.parse(fs.readFileSync(`${config.docs}/whisper/chunked.json`, 'utf8'));
const full = JSON.parse(fs.readFileSync(`${config.docs}/whisper/full.json`, 'utf8'));
const hash = await sha256(source);
assert.equal(chunked.sha256, hash, 'La transcripción pertenece a otro audio: vuelve a ejecutar transcribe.mjs');

const durationSec = probeDuration(source);
const durationMs = Math.round(durationSec * 1000);
const scratch = `node_modules/.cache/shalom-whisper/${config.id}/analysis-16k.wav`;
fs.mkdirSync(scratch.replace(/\/[^/]+$/, ''), {recursive: true});
ffmpeg(['-y', '-v', 'error', '-i', source, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', scratch]);
const pcm = readWav(scratch);
const rms = rmsTrack(pcm.channels[0], pcm.sampleRate);
const silences = findSilences(rms, 170);

const script = fs.readFileSync(`${config.docs}/guion.txt`, 'utf8').trim().split(/\s+/);
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

/* ---------------------------------- text matching ------------------------------------ */
function matchWords(raw) {
  const m = script.length, n = raw.length;
  const cost = Array.from({length: m + 1}, () => new Float64Array(n + 1).fill(Infinity));
  const back = Array.from({length: m + 1}, () => new Array(n + 1));
  cost[0][0] = 0;
  for (let i = 0; i <= m; i++) {
    for (let j = 0; j <= n; j++) {
      const relax = (a, b, c, op) => {
        if (a <= m && b <= n && cost[i][j] + c < cost[a][b]) {
          cost[a][b] = cost[i][j] + c;
          back[a][b] = {i, j, op};
        }
      };
      if (i < m && j < n) relax(i + 1, j + 1, norm(script[i]) === norm(raw[j].text) ? 0 : 0.8, 'one');
      // "Hidekel" <- "y" + "Dequel": one written word, two recognised fragments.
      if (i < m && j + 1 < n && norm(script[i]).length >= 5) {
        const joined = norm(raw[j].text + raw[j + 1].text);
        if (Math.abs(joined.length - norm(script[i]).length) <= 1) relax(i + 1, j + 2, joined === norm(script[i]) ? 0.1 : 0.9, 'merge');
      }
      if (i < m) relax(i + 1, j, 1, 'missing');
      if (j < n) relax(i, j + 1, 1, 'extra');
    }
  }
  const matches = new Array(m), differences = [];
  for (let i = m, j = n; i || j;) {
    const step = back[i][j];
    if (step.op === 'one' || step.op === 'merge') {
      const parts = raw.slice(step.j, j);
      const heard = parts.map((p) => p.text).join(' ');
      matches[step.i] = {text: heard, from: parts[0].from, to: parts.at(-1).to, tokens: parts.flatMap((p) => p.tokens)};
      if (norm(heard) !== norm(script[step.i])) differences.push({wordIndex: step.i, script: script[step.i], recognized: heard});
    } else differences.push({wordIndex: step.op === 'missing' ? step.i : null, script: step.op === 'missing' ? script[step.i] : null, recognized: step.op === 'extra' ? raw[step.j].text : null});
    i = step.i;
    j = step.j;
  }
  return {matches, differences: differences.reverse(), score: cost[m][n]};
}

const primary = matchWords(chunked.words);
const secondary = matchWords(full.words);
assert.ok(primary.score / script.length < 0.05, 'La transcripción difiere demasiado del guion; revisa el audio.');
assert.ok(primary.matches.every(Boolean), 'Hay palabras del guion sin reconocimiento.');

/** DTW time of the last letter token: a stable anchor close to the end of the word. */
const anchorOf = (word) => {
  const times = word.tokens.filter((t) => t.dtwMs !== null && /\p{L}/u.test(t.text)).map((t) => t.dtwMs);
  return times.length ? Math.max(...times) : (word.from + word.to) / 2;
};
const anchors = primary.matches.map(anchorOf);
for (let k = 1; k < anchors.length; k++) anchors[k] = Math.max(anchors[k], anchors[k - 1] + 30);

/* ------------------------------- pauses -> word boundaries ---------------------------- */
const firstSound = rms.findIndex((v) => v >= 0.0126) * HOP_MS;
let tail = rms.length - 1;
while (tail > 0 && rms[tail] < 0.0126) tail--;
const lastSound = Math.min(durationMs, (tail + 1) * HOP_MS);
const inner = silences.filter((s) => s.start > firstSound && s.end < lastSound);

const breaks = new Map(); // boundary index k (before word k) -> silence
for (const silence of inner) {
  const middle = (silence.start + silence.end) / 2;
  const length = silence.end - silence.start;
  let best = null, bestScore = Infinity;
  for (let k = 1; k < script.length; k++) {
    // Distance between the pause and the window that separates the two anchors.
    const lo = anchors[k - 1] - 60, hi = anchors[k] - 40;
    const distance = middle < lo ? lo - middle : middle > hi ? middle - hi : 0;
    if (distance > 700) continue;
    const punctuation = /[.!?:]»?$/.test(script[k - 1]) ? 420 : /[,;]$/.test(script[k - 1]) ? 240 : 0;
    const score = distance + Math.abs(middle - anchors[k - 1] - length / 2 - 120) * 0.25 - punctuation * Math.min(1.4, length / 400);
    if (score < bestScore) {
      best = k;
      bestScore = score;
    }
  }
  if (best !== null && (!breaks.has(best) || breaks.get(best).end - breaks.get(best).start < length)) breaks.set(best, silence);
}

const syllables = (w) => Math.max(1, (norm(w).match(/[aeiou]+/g) ?? []).length);
const weight = (w) => syllables(w) + 0.35;
const starts = new Array(script.length), ends = new Array(script.length);
const cutPoints = [0, ...[...breaks.keys()].sort((a, b) => a - b), script.length];
for (let s = 0; s < cutPoints.length - 1; s++) {
  const a = cutPoints[s], b = cutPoints[s + 1];
  const spanStart = a === 0 ? Math.max(0, firstSound) : breaks.get(a).end;
  const spanEnd = b === script.length ? lastSound : breaks.get(b).start;
  assert.ok(spanEnd > spanStart, `Tramo vacío antes de "${script[a]}"`);
  const total = script.slice(a, b).reduce((sum, w) => sum + weight(w), 0);
  const edges = [spanStart];
  let cumulative = 0;
  for (let k = a; k < b - 1; k++) {
    cumulative += weight(script[k]);
    const proportional = spanStart + ((spanEnd - spanStart) * cumulative) / total;
    const acoustic = anchors[k] + 70;
    let estimate = proportional * 0.5 + Math.min(spanEnd, Math.max(spanStart, acoustic)) * 0.5;
    // Snap to the quietest instant nearby: consonant closures and word joins.
    let quiet = estimate, level = Infinity;
    for (let t = estimate - 55; t <= estimate + 55; t += HOP_MS) {
      const v = (rms[Math.round(t / HOP_MS)] ?? 1) * (1 + Math.abs(t - estimate) / 110);
      if (v < level) {
        level = v;
        quiet = t;
      }
    }
    edges.push(quiet);
  }
  edges.push(spanEnd);
  const minimum = Math.min(90, (spanEnd - spanStart) / (b - a));
  for (let e = 1; e < edges.length - 1; e++) edges[e] = Math.max(edges[e], edges[e - 1] + minimum);
  for (let e = edges.length - 2; e > 0; e--) edges[e] = Math.min(edges[e], edges[e + 1] - minimum);
  for (let k = a; k < b; k++) {
    starts[k] = Math.round(edges[k - a]);
    ends[k] = Math.round(edges[k - a + 1]);
  }
}

/* ----------------------------------- words & emphasis --------------------------------- */
const words = script.map((text, k) => {
  const p = primary.matches[k].tokens.filter((t) => /\p{L}/u.test(t.text)).map((t) => t.p);
  return {
    text,
    startMs: starts[k],
    endMs: ends[k],
    timestampMs: Math.round(anchors[k]),
    confidence: Math.round((p.reduce((x, y) => x + y, 0) / Math.max(1, p.length)) * 1000) / 1000,
    emphasis: false,
  };
});
const find = (phrase, from = 0) => {
  const terms = phrase.split(/\s+/).map(norm);
  for (let k = from; k <= words.length - terms.length; k++) {
    if (terms.every((term, l) => norm(words[k + l].text) === term)) return k;
  }
  throw new Error('Frase no encontrada: ' + phrase);
};
for (const [phrase, offset] of config.emphasis) words[find(phrase) + offset].emphasis = true;

/* ------------------------------------ caption pages ----------------------------------- */
const WEAK = new Set('el la los las un una unos de del a al y o que en con para por su sus mi se le les no si lo ante'.split(' '));
const chunks = [];
let current = [];
for (let k = 0; k < words.length; k++) {
  current.push(k);
  const gap = k + 1 < words.length ? words[k + 1].startMs - words[k].endMs : 9999;
  const comma = /[,;]$/.test(words[k].text);
  if (/[.!?:]»?$/.test(words[k].text) || gap >= 420 || (comma && gap >= 250 && current.length >= 3) || k === words.length - 1) {
    chunks.push(current);
    current = [];
  }
}
function paginate(chunk) {
  const best = new Array(chunk.length + 1).fill(Infinity), from = new Array(chunk.length + 1);
  best[0] = 0;
  for (let end = 1; end <= chunk.length; end++) {
    for (let size = 1; size <= Math.min(6, end); size++) {
      const slice = chunk.slice(end - size, end);
      const chars = slice.map((i) => words[i].text).join(' ').length;
      if (size > 1 && chars > 42) continue;
      const last = words[slice.at(-1)];
      let cost = best[end - size] + Math.abs(size - 4.4) * 0.7 + Math.max(0, 3 - size) * 7 + Math.max(0, chars - 34) * 0.35;
      if (end < chunk.length) {
        if (WEAK.has(norm(last.text))) cost += 9;
        if (/[,;]$/.test(last.text)) cost -= 3.5;
        if (words[chunk[end]].startMs - last.endMs >= 200) cost -= 3;
        if (/^(y|que|pero|para|excepto|si)$/.test(norm(words[chunk[end]].text))) cost -= 1.2;
      }
      if (cost < best[end]) {
        best[end] = cost;
        from[end] = end - size;
      }
    }
  }
  const pages = [];
  for (let end = chunk.length; end > 0; end = from[end]) pages.unshift(chunk.slice(from[end], end));
  return pages;
}
const groups = chunks.flatMap(paginate);
const pages = groups.map((wordIndices, i) => {
  const first = words[wordIndices[0]], last = words[wordIndices.at(-1)];
  const next = groups[i + 1] ? words[groups[i + 1][0]].startMs : durationMs;
  // Short joins stay on screen (no flicker); long pauses leave the picture clean.
  const endMs = next - last.endMs <= 380 ? next : Math.min(next, last.endMs + 240);
  return {text: wordIndices.map((n) => words[n].text).join(' '), startMs: first.startMs, endMs, timestampMs: null, confidence: null, wordIndices};
});

/* ----------------------------------- scenes & markers --------------------------------- */
const fps = config.fps;
const durationInFrames = Math.ceil((durationSec + config.closingSeconds) * fps);
const frameOf = (ms) => Math.round((ms / 1000) * fps);
const markers = {};
for (const [name, [phrase, offset]] of Object.entries(config.markers)) markers[name] = frameOf(words[find(phrase) + offset].startMs);
markers.narrationEnd = Math.ceil(durationSec * fps);
markers.close = markers.narrationEnd;
const scenes = config.scenes.map((spec, index) => {
  const wordIndex = find(spec.from);
  const previousEnd = wordIndex ? frameOf(words[wordIndex - 1].endMs) : 0;
  const start = index ? Math.max(previousEnd, frameOf(words[wordIndex].startMs) - (spec.lead ?? config.sceneLeadFrames)) : 0;
  return {id: spec.id, title: spec.title, reference: spec.reference, wordIndex, start, end: 0};
});
scenes.forEach((s, k) => (s.end = scenes[k + 1]?.start ?? durationInFrames));

/* ------------------------------------ energy analysis --------------------------------- */
const sorted = [...rms].sort((a, b) => a - b);
const p95 = sorted[Math.floor(sorted.length * 0.95)];
const envelope = [];
for (let k = 0; k < rms.length; k += 2) envelope.push(Math.round(Math.max(0, Math.min(1, (((rms[k] + (rms[k + 1] ?? rms[k])) / 2) - 0.007) / p95)) * 1000) / 1000);

const phrases = [];
let phrase = [];
for (let k = 0; k < words.length; k++) {
  phrase.push(k);
  if (k === words.length - 1 || words[k + 1].startMs - words[k].endMs >= 280) {
    const a = words[phrase[0]].startMs, b = words[k].endMs;
    const slice = rms.slice(Math.floor(a / HOP_MS), Math.ceil(b / HOP_MS)).filter((v) => v >= 0.0126);
    const mean = Math.sqrt(slice.reduce((s, v) => s + v * v, 0) / Math.max(1, slice.length));
    phrases.push({
      text: phrase.map((i) => words[i].text).join(' '),
      startMs: a, endMs: b,
      pauseAfterMs: k === words.length - 1 ? durationMs - b : words[k + 1].startMs - b,
      meanDb: Math.round(dB(mean) * 10) / 10,
      peakDb: Math.round(dB(Math.max(...slice, 1e-6)) * 10) / 10,
      wordsPerSecond: Math.round((phrase.length / ((b - a) / 1000)) * 10) / 10,
    });
    phrase = [];
  }
}
const meanOfPhrases = phrases.reduce((s, p) => s + p.meanDb, 0) / phrases.length;
for (const p of phrases) p.intensity = p.meanDb > meanOfPhrases + 1 ? 'alta' : p.meanDb < meanOfPhrases - 1 ? 'suave' : 'media';

/* --------------------------------------- outputs -------------------------------------- */
const deltas = primary.matches.map((w, k) => Math.abs(anchorOf(w) - anchorOf(secondary.matches[k] ?? w))).sort((a, b) => a - b);
const agreement = {
  medianMs: deltas[Math.floor(deltas.length / 2)],
  p95Ms: deltas[Math.floor(deltas.length * 0.95)],
  secondaryScore: secondary.score,
};
const alignment = {
  file: config.audio, sha256: hash, durationSec, durationInFrames, fps,
  words, pages, scenes, markers, silences, envelope, envelopeHz: 50, phrases,
  method: 'whisper.cpp small multilingüe (DTW) + pausas medidas en la señal + reparto silábico y ajuste a mínimos de energía. Tiempos y visemas son estimaciones automáticas, no anotación fonética.',
  differences: primary.differences,
};
fs.writeFileSync(config.alignment, JSON.stringify(alignment) + '\n');
fs.writeFileSync(`${config.docs}/subtitulos.srt`, serializeSrt({lines: pages.map((p) => [{text: p.text, startMs: p.startMs, endMs: p.endMs, timestampMs: null, confidence: null}])}) + '\n');

const clock = (ms) => `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${((ms % 60000) / 1000).toFixed(2).padStart(5, '0')}`;
const loudness = measureLoudness(source);
const md = [
  `# Transcripción sincronizada · ${config.title}`,
  '',
  `Audio: \`public/${config.audio}\` · ${durationSec.toFixed(6)} s · ${loudness.integratedLufs} LUFS · ${loudness.truePeakDb} dBTP · SHA-256 \`${hash}\``,
  '',
  'Generado por `npm run captions:align`. Los tiempos son estimaciones automáticas.',
  '',
  '## Escenas',
  '',
  '| # | Escena | Inicio | Final | Referencia |',
  '|---|---|---|---|---|',
  ...scenes.map((s, i) => `| ${i + 1} | ${s.id} | ${clock((s.start / fps) * 1000)} | ${clock((s.end / fps) * 1000)} | ${s.reference} |`),
  '',
  '## Frases, pausas e intensidad',
  '',
  'La intensidad compara la energía media de cada frase con la media de la narración.',
  '',
  '| Inicio | Final | Pausa posterior | Intensidad | dBFS | Palabras/s | Frase |',
  '|---|---|---|---|---|---|---|',
  ...phrases.map((p) => `| ${clock(p.startMs)} | ${clock(p.endMs)} | ${(p.pauseAfterMs / 1000).toFixed(2)} s | ${p.intensity} | ${p.meanDb} | ${p.wordsPerSecond} | ${p.text} |`),
  '',
  '## Palabra por palabra',
  '',
  '| # | Inicio | Final | Palabra | Énfasis |',
  '|---|---|---|---|---|',
  ...words.map((w, i) => `| ${i + 1} | ${clock(w.startMs)} | ${clock(w.endMs)} | ${w.text} | ${w.emphasis ? '★' : ''} |`),
  '',
];
fs.writeFileSync(`${config.docs}/transcripcion-sincronizada.md`, md.join('\n'));

const report = {
  durationSec, videoSeconds: durationInFrames / fps, durationInFrames,
  scriptWords: words.length, recognizedFragments: chunked.words.length,
  recognitionDifferences: primary.differences, editorialCorrections: config.corrections,
  agreementBetweenReadings: agreement, pausesMeasured: silences.length, pausesAssigned: breaks.size,
  captionPages: pages.length, emphasizedWords: words.filter((w) => w.emphasis).length,
  sourceLoudness: loudness,
};
fs.writeFileSync(`${config.docs}/reporte-alineacion.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({...report, editorialCorrections: undefined}, null, 2));
console.log(scenes.map((s) => `${s.id.padEnd(12)} ${(s.start / fps).toFixed(2)}–${(s.end / fps).toFixed(2)}`).join('\n'));

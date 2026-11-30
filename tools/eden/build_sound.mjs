/**
 * Original synthesised soundtrack for «El huerto de Edén» and the final mix with the untouched
 * narration. Every cue reads the same word-anchored markers and walk plans as the picture.
 *
 *   node tools/eden/build_sound.mjs            rebuild
 *   node tools/eden/build_sound.mjs --if-stale rebuild only when an input changed
 */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {decodeAudio, measureLoudness, writeWav16, sha256, dB} from '../lib/media.mjs';
import {loadTs} from '../lib/load-ts.mjs';
import {SR, TAU, clamp, ease, midi, rng, bus, biquad, render, reverb, addBus, limit} from '../lib/synth.mjs';

const OUT = 'public/audio/eden/generated';
const MASTER = `${OUT}/master.wav`;
const STAMP = `${OUT}/stamp.txt`;
const inputs = ['src/eden/alignment.json', 'src/eden/blocking.ts', 'src/shared/characters/gait.ts', 'tools/eden/build_sound.mjs', 'tools/lib/synth.mjs'];
const fingerprint = createHash('sha256').update(inputs.map((f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')).join('\0')).digest('hex');
if (process.argv.includes('--if-stale') && fs.existsSync(MASTER) && fs.existsSync(STAMP) && fs.readFileSync(STAMP, 'utf8') === fingerprint) {
  console.log('Audio al día: ' + MASTER);
  process.exit(0);
}

const data = JSON.parse(fs.readFileSync('src/eden/alignment.json', 'utf8'));
const blocking = loadTs('src/eden/blocking.ts');
const {footfalls} = loadTs('src/shared/characters/gait.ts');
const source = 'public/' + data.file;
if ((await sha256(source)) !== data.sha256) throw new Error('La narración cambió: vuelve a alinear antes de mezclar.');

const M = data.markers, fps = data.fps;
const duration = data.durationInFrames / fps;
const N = Math.round(duration * SR);
const at = (frame) => frame / fps;
const scene = (id) => data.scenes.find((s) => s.id === id);
const from = (id) => at(scene(id).start);
const to = (id) => at(scene(id).end);

const music = bus(N), bells = bus(N), ambience = bus(N), effects = bus(N);
const events = [];
const log = (kind, time, note) => events.push({kind, at: Math.round(time * 1000) / 1000, frame: Math.round(time * fps), note});

/* ======================================= instruments ===================================== */
/** Warm string-like pad: three detuned partial stacks per note with a slow bow. */
function pad(start, end, notes, level, {attack = 1.6, release = 2.2, bright = 0.28} = {}) {
  const a = Math.max(0, start - 0.5), b = Math.min(duration, end + 1.1);
  notes.forEach((note, k) => {
    const f = midi(note);
    for (const [detune, pan] of [[-0.0021, -0.55], [0.0019, 0.55], [0, 0]]) {
      const phase = k * 1.7 + pan * 3;
      render(music, a, b - a, (t) => {
        const env = ease(t / attack) * ease((b - a - t) / release);
        const vibrato = 0.0016 * Math.sin(TAU * (0.19 + k * 0.021) * t + phase);
        const w = TAU * f * (1 + detune) * (a + t) * 1 + f * vibrato * 6 + phase;
        const swell = 0.86 + 0.14 * Math.sin(TAU * 0.11 * t + phase);
        return (Math.sin(w) + bright * Math.sin(2 * w + 0.4) + bright * 0.35 * Math.sin(3 * w + 1.1)) * env * swell;
      }, {gain: (level / notes.length) * (note < 46 ? 1.15 : 0.82), pan});
    }
  });
}
/** Soft mallet / bell with inharmonic shimmer. */
function bell(time, note, gain, {pan = 0, decay = 2.6, target = bells, bright = 0.22} = {}) {
  const f = midi(note);
  render(target, time, Math.min(4, 5 / decay + 0.4), (t) => (Math.sin(TAU * f * t) + bright * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 5) + 0.12 * Math.sin(TAU * f * 2 * t)) * Math.exp(-t * decay) * ease(t / 0.008), {gain, pan});
}
/** Plucked, harp-like string. */
function pluck(time, note, gain, pan = 0) {
  const f = midi(note);
  render(bells, time, 2.2, (t) => (Math.sin(TAU * f * t) + 0.42 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 4) + 0.2 * Math.sin(TAU * f * 3 * t) * Math.exp(-t * 7)) * Math.exp(-t * 2.4) * ease(t / 0.004), {gain, pan});
}
function noise(target, time, length, gain, shape, filters, {pan = 0, seed = 1} = {}) {
  const random = rng(seed * 7919 + Math.round(time * 1000));
  render(target, time, length, (t, p) => {
    let v = random() * 2 - 1;
    for (const filter of filters) {
      if (filter.sweep) filter.run.tune(filter.sweep(p));
      v = filter.run(v);
    }
    return v * shape(p, t);
  }, {gain, pan});
}
const filter = (type, f, q, sweep) => ({run: biquad(type, f, q), sweep});
const swell = (p) => Math.sin(Math.PI * p) ** 2;
function thump(time, gain, {pitch = 70, decay = 16, pan = 0, grit = 0.25, seed = 1} = {}) {
  const random = rng(seed * 31 + Math.round(time * 997));
  const low = biquad('low', 900);
  render(effects, time, 0.42, (t) => (Math.sin(TAU * (pitch * t - pitch * 0.9 * t * t)) * Math.exp(-t * decay) + low(random() * 2 - 1) * grit * Math.exp(-t * decay * 2.2)) * ease(t / 0.003), {gain, pan});
}
function chirp(time, gain, pan, seed) {
  const random = rng(seed);
  const base = 2300 + random() * 1600;
  const syllables = 2 + Math.floor(random() * 4);
  let offset = 0;
  for (let k = 0; k < syllables; k++) {
    const length = 0.05 + random() * 0.07, bend = (random() - 0.42) * 1500, f0 = base * (0.9 + random() * 0.25);
    render(ambience, time + offset, length, (t, p) => Math.sin(TAU * (f0 * t + (bend * t * t) / (2 * length)) + 0.9 * Math.sin(TAU * 38 * t)) * Math.sin(Math.PI * p) ** 1.5, {gain: gain * (0.7 + random() * 0.3), pan});
    offset += length + 0.025 + random() * 0.07;
  }
}

/* ========================================= score ========================================= */
const chord = (a, b, notes, level, options) => pad(a, b, notes, level, options);
chord(0, to('gancho'), [38, 50, 57, 64, 65], 0.2, {attack: 0.8, bright: 0.18});
chord(from('antes'), from('formacion'), [36, 48, 55, 62], 0.15, {bright: 0.12});
chord(from('formacion'), at(M.aliento), [41, 53, 57, 60, 64], 0.17, {attack: 2.4});
chord(at(M.aliento), to('formacion'), [43, 55, 59, 62, 66], 0.23, {attack: 1.2, bright: 0.34});
chord(from('huerto'), to('huerto'), [38, 50, 57, 62, 66, 69], 0.27, {attack: 1.0, bright: 0.34});
chord(from('arboles'), at(M.arbolConocimiento), [43, 55, 59, 62, 66], 0.2);
chord(at(M.arbolConocimiento), to('arboles'), [40, 52, 55, 59, 63], 0.18, {attack: 0.9});
chord(from('rios'), to('rios'), [45, 57, 61, 64, 68], 0.19, {bright: 0.22});
chord(from('labrar'), to('labrar'), [38, 50, 57, 61, 66], 0.2);
chord(from('instruccion'), at(M.excepto), [43, 55, 59, 62, 67], 0.2);
// the subtle change of atmosphere: the harmony darkens, with no villain theme
chord(at(M.excepto), at(M.advirtio), [34, 46, 53, 58, 61], 0.18, {attack: 1.1, bright: 0.16});
chord(at(M.advirtio), to('instruccion'), [33, 45, 52, 57, 58], 0.2, {attack: 1.4, bright: 0.12});
chord(from('solo'), to('solo'), [35, 47, 54, 57, 62], 0.14, {attack: 2.2, bright: 0.12});
chord(from('animales'), at(M.peroEntre), [41, 53, 57, 60, 65], 0.2);
chord(at(M.peroEntre), to('animales'), [38, 50, 53, 57, 60], 0.16, {attack: 1.2});
chord(from('sueno'), at(M.formoMujer), [37, 49, 56, 61, 64], 0.17, {attack: 1.8, bright: 0.1});
chord(at(M.formoMujer), to('sueno'), [45, 57, 61, 64, 68], 0.21, {attack: 1.6});
chord(from('encuentro'), to('encuentro'), [38, 50, 57, 62, 66, 69], 0.23, {attack: 0.9});
chord(from('unacarne'), at(M.unaSola + 14), [43, 55, 59, 62, 67], 0.22);
chord(at(M.unaSola + 14), to('unacarne'), [38, 50, 54, 57, 62, 66], 0.23, {attack: 1.1});
chord(from('epilogo'), to('epilogo'), [38, 50, 57, 62, 66], 0.18);
chord(from('siguiente'), at(M.esaParte), [40, 52, 57, 59, 64], 0.19, {attack: 1.8, bright: 0.14});
chord(at(M.esaParte), at(M.close), [40, 52, 55, 59, 62], 0.2, {attack: 1.1, bright: 0.16});
chord(at(M.close) + 0.15, duration, [38, 50, 57, 62, 66, 69], 0.27, {attack: 0.7, release: 1.8});

/** The series motif «Sha-lóm»: four notes that open and close the episode. */
const motif = (time, gain, spread = 0.42) => [62, 66, 69, 64].forEach((note, i) => bell(time + i * spread, note + 12, gain, {pan: (i - 1.5) * 0.25, decay: 1.9}));
motif(0.2, 0.05, 0.5);
motif(at(M.close) + 0.75, 0.075, 0.36);
bell(at(M.close) + 2.25, 74, 0.06, {decay: 1.2});

/** Sparse arpeggios give each place its own movement instead of a constant drone. */
function arpeggio(a, b, notes, every, gain, voice = 'bell') {
  for (let k = 0, t = a; t < b - 0.35; k++, t += every) {
    const note = notes[(k * 3 + (k >> 2)) % notes.length];
    if (voice === 'pluck') pluck(t, note, gain, Math.sin(k * 1.9) * 0.45);
    else bell(t, note, gain, {pan: Math.sin(k * 1.9) * 0.45, decay: 3});
  }
}
arpeggio(from('huerto') + 1.2, to('huerto'), [74, 78, 81, 86, 83], 0.68, 0.022, 'pluck');
arpeggio(from('rios') + 0.8, to('rios') - 0.4, [69, 73, 76, 80, 81], 0.42, 0.016, 'pluck');
arpeggio(from('labrar') + 1.4, to('labrar'), [74, 78, 73, 81], 0.92, 0.016, 'pluck');
[from('solo') + 1.1, from('solo') + 3.9, at(M.noBueno) - 0.1, at(M.solo) + 0.15].forEach((t, i) => bell(t, [74, 73, 69, 66][i], 0.035, {decay: 1.5, pan: -0.15}));
arpeggio(from('animales') + 0.5, at(M.peroEntre) - 0.3, [65, 69, 72, 77, 74], 0.4, 0.017, 'pluck');
arpeggio(from('sueno') + 0.9, at(M.costillas) - 0.5, [73, 68, 76, 73], 1.15, 0.018);
arpeggio(from('encuentro') + 0.7, to('encuentro'), [78, 81, 86, 85, 81], 0.74, 0.021, 'pluck');
arpeggio(from('unacarne') + 1.0, to('unacarne') - 0.4, [74, 79, 83, 78], 1.05, 0.015);

/* ======================================== ambience ======================================= */
/** Automation by keyframes [seconds, level]. */
const curve = (keys) => (t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * ease((t - keys[i - 1][0]) / Math.max(1e-3, keys[i][0] - keys[i - 1][0]));
  return keys[keys.length - 1][1];
};
function bed(levels, gain, make) {
  for (let ch = 0; ch < 2; ch++) {
    const voice = make(ch);
    let level = 0;
    for (let i = 0; i < N; i++) {
      const t = i / SR;
      if (i % 480 === 0) level = levels(t);
      ambience[ch][i] += voice(t, i) * level * gain;
    }
  }
}
const over = (id, level, edge = 0.7) => [[from(id) - edge, 0], [from(id) + edge, level], [to(id) - edge, level], [to(id) + edge, 0]];
/** Joins several per-scene windows into one curve by taking the loudest. */
const layers = (...windows) => {
  const curves = windows.map(curve);
  return (t) => Math.max(...curves.map((c) => c(t)));
};
// wind: dry on the bare earth, almost still at the warning, rising again before the next chapter
bed(layers(over('gancho', 0.5), over('antes', 1), over('formacion', 0.65), over('huerto', 0.34), over('arboles', 0.3), over('labrar', 0.24), [[from('instruccion'), 0], [from('instruccion') + 1, 0.3], [at(M.excepto), 0.2], [at(M.advirtio), 0.05], [to('instruccion'), 0.04]], over('solo', 0.5), over('animales', 0.2), over('sueno', 0.14), over('unacarne', 0.4), over('epilogo', 0.28), [[from('siguiente'), 0], [from('siguiente') + 1, 0.4], [at(M.prueba) - 0.8, 0.45], [at(M.prueba) + 0.2, 1.1], [at(M.esaParte) + 0.8, 0.5], [at(M.close), 0.35], [at(M.close) + 1.2, 0]]), 0.2, (ch) => {
  const random = rng(101 + ch), low = biquad('low', 520), high = biquad('high', 140);
  return (t, i) => {
    if (i % 960 === 0) low.tune(360 + 260 * (0.5 + 0.5 * Math.sin(t * 0.53 + ch * 2) * Math.sin(t * 0.171 + 1)));
    return high(low(random() * 2 - 1)) * (0.65 + 0.35 * Math.sin(t * 0.37 + ch) * Math.sin(t * 0.91));
  };
});
// leaves answering the gusts
bed(layers(over('huerto', 0.5), over('arboles', 0.45), over('labrar', 0.38), [[from('instruccion'), 0], [from('instruccion') + 1, 0.35], [at(M.advirtio), 0.04]], over('animales', 0.28), over('encuentro', 0.3), over('epilogo', 0.32), [[at(M.prueba) - 1.2, 0], [at(M.prueba) + 0.1, 0.9], [at(M.esaParte) + 1, 0.2], [at(M.close), 0]]), 0.075, (ch) => {
  const random = rng(211 + ch), band = biquad('band', 4300, 0.8);
  return (t) => {
    const gust = Math.max(0, Math.sin(t * 1.17 + ch * 1.3) * Math.sin(t * 0.43 + 2)) ** 2;
    const flutter = 0.55 + 0.45 * Math.sin(t * 23 + 3 * Math.sin(t * 5.1 + ch));
    return band(random() * 2 - 1) * gust * flutter;
  };
});
// running water: gentle in the garden, in focus on the river diagram
const water = layers(over('huerto', 0.55), over('arboles', 0.45), over('rios', 1), over('labrar', 0.3), over('instruccion', 0.16), over('solo', 0.26), over('animales', 0.28), over('unacarne', 0.34), over('epilogo', 0.24));
bed(water, 0.085, (ch) => {
  const random = rng(307 + ch), a = biquad('band', 720, 0.9), b = biquad('band', 1900, 1.4);
  return (t, i) => {
    if (i % 480 === 0) a.tune(620 + 190 * Math.sin(t * 2.1 + ch) * Math.sin(t * 0.77));
    const v = random() * 2 - 1;
    return a(v) + b(v) * 0.5 * (0.6 + 0.4 * Math.sin(t * 3.3 + ch * 2));
  };
});
const droplets = rng(401);
for (let t = 0; t < duration; t += 0.05 + droplets() * 0.17) {
  const level = water(t);
  if (level < 0.12) continue;
  const f = 520 + droplets() * 1500, length = 0.025 + droplets() * 0.045;
  render(ambience, t, length, (u, p) => Math.sin(TAU * (f * u + f * 3.2 * u * u)) * Math.sin(Math.PI * p) ** 2, {gain: 0.011 * level * (0.4 + droplets()), pan: droplets() * 1.2 - 0.6});
}
// birdsong in phrases, never a loop
const garden = layers(over('huerto', 1), over('arboles', 0.6), over('labrar', 0.55), [[from('instruccion'), 0], [from('instruccion') + 0.8, 0.55], [at(M.excepto), 0.15], [at(M.advirtio), 0]], over('animales', 0.8), over('encuentro', 0.6), over('epilogo', 0.6), [[from('sueno') + 6, 0], [at(M.presento), 0], [at(M.presento) + 0.8, 0.7], [to('sueno') + 0.5, 0.5]]);
const songs = rng(503);
for (let t = 0.4, k = 0; t < duration; t += 0.75 + songs() * 1.9, k++) {
  const level = garden(t);
  const pan = songs() * 1.6 - 0.8, loud = 0.4 + songs() * 0.6;
  if (level > 0.1) chirp(t, 0.02 * level * loud, pan, 900 + k * 13);
}
// night insects during the deep sleep and at dusk
bed(layers([[from('gancho'), 0.4], [to('gancho') - 0.5, 0.4], [to('gancho') + 0.4, 0]], [[at(M.sueno), 0], [at(M.sueno) + 1.4, 1], [at(M.formoMujer), 0.7], [at(M.presento) + 0.6, 0]], [[at(M.queSucederia), 0], [at(M.queSucederia) + 1.5, 0.45], [at(M.prueba), 0.1], [at(M.close), 0]]), 0.012, (ch) => (t) => {
  const pulse = Math.max(0, Math.sin(TAU * (13.2 + ch * 0.9) * t)) ** 6;
  const phrase = Math.max(0, Math.sin(TAU * (0.9 + ch * 0.13) * t + ch * 2)) ** 2;
  return Math.sin(TAU * (4180 + ch * 260) * t) * pulse * phrase;
});

/* ======================================= effects ========================================= */
const chime = (time, notes, gain, pan = 0, gap = 0.07) => notes.forEach((note, i) => bell(time + i * gap, note, gain * (1 - i * 0.12), {pan: pan + (i - 1) * 0.12, decay: 2.1, target: effects}));
const whoosh = (time, length, gain, a = 300, b = 2600, pan = 0, note = '') => {
  noise(effects, time, length, gain, swell, [filter('band', a, 0.9, (p) => a + (b - a) * Math.sin(Math.PI * p * 0.8))], {pan, seed: 11});
  log('whoosh', time, note);
};
const sparkle = (time, gain, count, seed, span = 0.7, pan = 0) => {
  const random = rng(seed);
  for (let i = 0; i < count; i++) bell(time + (i / count) * span + random() * 0.05, 86 + [0, 2, 5, 7, 9, 12][Math.floor(random() * 6)], gain * (0.45 + random() * 0.55), {pan: pan + (random() - 0.5) * 0.9, decay: 6, target: effects, bright: 0.1});
};

// 1 · the two trees
chime(at(M.primerArbol - 20), [69, 74, 81], 0.085, -0.15);
log('chime', at(M.primerArbol - 20), 'se enciende el árbol de la vida');
chime(at(M.dosArboles - 6), [68, 72, 79], 0.085, 0.4, 0.1);
log('chime', at(M.dosArboles - 6), 'se enciende el segundo árbol');
// 2–3 · rewind, dust, breath of life
whoosh(from('antes') - 0.25, 1.35, 0.3, 280, 2400, 0.2, 'viento que rebobina la historia');
const grains = rng(607);
const dustStart = at(M.formo - 14), dustEnd = at(M.soplo - 8);
for (let i = 0; i < 420; i++) {
  const u = i / 420;
  const t = dustStart + u * (dustEnd - dustStart) + grains() * 0.18;
  noise(effects, t, 0.008 + grains() * 0.022, 0.12 * swell(0.12 + u * 0.8) * (0.4 + grains()), (p) => Math.sin(Math.PI * p), [filter('band', 1600 + grains() * 3800, 2.4)], {pan: grains() * 1.2 - 0.6, seed: i});
}
noise(effects, dustStart, dustEnd - dustStart + 0.5, 0.13, swell, [filter('band', 700, 0.7, (p) => 450 + 900 * p)], {seed: 13});
log('dust', dustStart, 'el polvo se reúne');
thump(at(M.soplo - 7), 0.16, {pitch: 58, decay: 9, grit: 0.4});
noise(effects, at(M.soplo - 4), at(M.aliento + 14) - at(M.soplo - 4), 0.3, (p) => Math.sin(Math.PI * Math.min(1, p * 1.05)) ** 1.5, [filter('band', 900, 1.1, (p) => 620 + 1500 * p), filter('low', 5200, 0.7)], {pan: -0.15, seed: 17});
log('breath', at(M.soplo - 4), 'aliento de vida');
chime(at(M.aliento), [74, 78, 81, 86], 0.09, -0.2, 0.11);
sparkle(at(M.aliento + 6), 0.026, 14, 71, 1.3, -0.2);
for (const f of [M.viviente - 26, M.viviente - 12]) {
  thump(at(f), 0.2, {pitch: 52, decay: 20, grit: 0.02});
  thump(at(f) + 0.17, 0.13, {pitch: 47, decay: 22, grit: 0.02});
  log('heartbeat', at(f), 'ser viviente');
}
noise(effects, at(M.viviente - 8), 1.15, 0.1, swell, [filter('band', 760, 0.9)], {seed: 19});
// 4 · the garden opens
chime(from('huerto') + 0.2, [62, 69, 74, 78, 81], 0.075, 0, 0.09);
whoosh(from('huerto') + 0.1, 1.9, 0.2, 1800, 5200, 0, 'las hojas se abren');
for (let i = 0; i < 3; i++) whoosh(at(M.crecer - 6 + i * 11), 0.85, 0.13, 500, 3600, i - 1, 'crece un árbol');
[62, 66, 69, 74, 78, 81, 86].forEach((note, i) => pluck(at(M.crecer - 4) + i * 0.13, note + 12, 0.05, -0.4 + i * 0.13));
log('growth', at(M.crecer - 4), 'árboles que crecen');
sparkle(at(M.comerArboles - 14), 0.025, 16, 73, 1.1, 0.1);
for (const hop of [M.crecer + 12, M.crecer + 38]) thump(at(hop + 17), 0.06, {pitch: 110, decay: 34, pan: 0.1});
// 5 · naming the trees
chime(at(M.arbolVida - 6), [74, 81, 86], 0.085, -0.1);
chime(at(M.arbolConocimiento - 4), [68, 75, 80], 0.085, 0.45, 0.1);
log('chime', at(M.arbolVida - 6), 'árbol de la vida');
log('chime', at(M.arbolConocimiento - 4), 'árbol del conocimiento');
// 6 · one river, four branches
whoosh(from('rios') - 0.2, 1.1, 0.2, 380, 2200, 0, 'la cámara asciende');
noise(effects, at(M.brazos - 8), 1.25, 0.2, (p) => Math.sin(Math.PI * Math.sqrt(p)) ** 2, [filter('band', 1300, 0.8, (p) => 800 + 2300 * p)], {seed: 23});
log('splash', at(M.brazos - 8), 'el río se divide');
[['pison', 81, -0.2], ['gihon', 83, 0.1], ['hidekel', 85, 0.35], ['eufrates', 88, 0.55]].forEach(([name, note, pan]) => {
  bell(at(M[name]), note, 0.075, {pan, decay: 3.2, target: effects});
  log('label', at(M[name]), name);
});
// 7 · tilling and keeping
blocking.digStrokes(M).forEach((frame, i) => {
  noise(effects, at(frame) - 0.04, 0.24, 0.34, (p) => Math.sin(Math.PI * Math.min(1, p * 1.7)) * (1 - p), [filter('band', 760 + i * 90, 0.8), filter('low', 2600, 0.7)], {pan: -0.05, seed: 29 + i});
  thump(at(frame), 0.11, {pitch: 84, decay: 24, grit: 0.7, seed: i});
  log('dig', at(frame), 'manos en la tierra');
});
pluck(at(M.labrar), 81, 0.08, 0.1);
chime(at(M.guardar + 2), [74, 78, 81], 0.06, 0.05, 0.14);
log('sprout', at(M.labrar), 'brota la planta');
// 8 · freedom and the single limit
whoosh(at(M.comer - 18), 0.62, 0.08, 2200, 4400, -0.4, 'la mano alcanza el fruto');
bell(at(M.comer + 7), 86, 0.12, {pan: -0.35, decay: 3.6, target: effects});
log('pick', at(M.comer + 8), 'toma un fruto cualquiera');
sparkle(at(M.todos - 2), 0.028, 14, 79, 0.65, -0.2);
render(effects, at(M.excepto - 4), at(scene('instruccion').end) - at(M.excepto - 4) + 0.5, (t, p) => (Math.sin(TAU * 73.4 * t) + 0.5 * Math.sin(TAU * 77.8 * t) + 0.25 * Math.sin(TAU * 146.8 * t)) * ease(p / 0.45) * ease((1 - p) / 0.12), {gain: 0.045});
log('tension', at(M.excepto - 4), 'cambia la atmósfera');
thump(at(M.advirtio), 0.2, {pitch: 55, decay: 6, grit: 0.05});
thump(at(M.moriria + 3), 0.27, {pitch: 46, decay: 4.5, grit: 0.05});
noise(effects, at(M.moriria - 14), 1.5, 0.075, (p) => swell(p) * (0.5 + 0.5 * Math.sin(p * 47)), [filter('band', 3400, 1.2)], {pan: 0.4, seed: 31});
log('leaf', at(M.moriria - 14), 'una hoja cae y se marchita');
// 9 · two by two, and one alone
for (const [t, pan] of [[at(M.buenaCreacion - 8), -0.5], [at(M.noBueno - 36), 0.35]]) {
  chirp(t, 0.045, pan, 4001);
  chirp(t + 0.42, 0.038, pan + 0.12, 4003);
  log('birds', t, 'aves de dos en dos');
}
// 10 · the animals arrive: one soft step per footfall of the drawn walk cycle
const weight = {elephant: {pitch: 48, gain: 0.17, decay: 13, grit: 0.3}, lion: {pitch: 82, gain: 0.06, decay: 28, grit: 0.35}, deer: {pitch: 150, gain: 0.052, decay: 40, grit: 0.8}, sheep: {pitch: 170, gain: 0.048, decay: 44, grit: 0.8}, fox: {pitch: 210, gain: 0.028, decay: 55, grit: 0.7}};
const place = {elephant: 0.55, lion: 0.5, deer: 0.2, sheep: -0.05, fox: 0.3};
for (const [species, plan] of Object.entries(blocking.namingWalks(M))) {
  footfalls(plan).forEach((step, i) => {
    const w = weight[species];
    thump(at(step.frame), w.gain, {pitch: w.pitch * (0.92 + 0.16 * ((i * 7) % 5) / 4), decay: w.decay, grit: w.grit, pan: place[species], seed: i + species.length});
    log('step', at(step.frame), `${species}:${step.leg}`);
  });
}
blocking.namingHops(M).forEach((hop, i) => {
  thump(at(hop.from + hop.length), 0.05, {pitch: 128, decay: 34, pan: 0.65, seed: i});
  log('hop', at(hop.from + hop.length), 'conejo');
});
/** A distant, soft bleat: a vibrato source shaped by two vowel formants. */
function bleat(time, gain, pan) {
  const first = biquad('band', 760, 6), second = biquad('band', 1720, 8);
  let phase = 0;
  render(effects, time, 0.62, (t, p) => {
    const f = 345 * (1 - 0.1 * p) * (1 + 0.045 * Math.sin(TAU * 9.4 * t));
    phase = (phase + f / SR) % 1;
    const saw = 2 * phase - 1;
    return (first(saw) + second(saw) * 0.55) * Math.sin(Math.PI * Math.min(1, p * 1.12)) ** 1.3 * (0.72 + 0.28 * Math.sin(TAU * 9.4 * t));
  }, {gain, pan});
}
bleat(at(M.animalesCampo + 62), 0.2, -0.1);
log('animal', at(M.animalesCampo + 62), 'balido lejano');
blocking.birdLandings(M).forEach((frame, i) => {
  for (let k = 0; k < 5; k++) noise(effects, at(frame) - 0.62 + k * 0.12, 0.095, 0.15 * (1 - k * 0.09), swell, [filter('band', 1150 + k * 130, 0.9)], {pan: 0.75 - i * 0.25, seed: 37 + k + i * 9});
  chirp(at(frame) + 0.1, 0.05, 0.7 - i * 0.2, 5000 + i * 77);
  log('wings', at(frame) - 0.62, 'aleteo y llegada');
});
blocking.namingRings(M).forEach((frame, i) => {
  bell(at(frame), [76, 79, 83][i], 0.115, {pan: -0.15 + i * 0.3, decay: 2.8, target: effects});
  log('naming', at(frame), 'reciben nombre');
});
// 11 · sleep, light and the woman
const breathPeriod = (TAU / 0.085) / fps; // the same sine that moves the chest on screen
for (let t = at(M.sueno + 30); t < at(M.presento); t += breathPeriod) {
  noise(effects, t, breathPeriod * 0.78, 0.045, swell, [filter('band', 520, 1.3)], {pan: -0.35, seed: 41});
  log('sleep-breath', t, 'respiración dormida');
}
[61, 64, 68, 73, 76, 80, 85, 88].forEach((note, i) => pluck(at(M.costillas - 12) + i * 0.15, note, 0.062, -0.45 + i * 0.13));
log('light', at(M.costillas - 12), 'una cinta de luz');
sparkle(at(M.formoMujer - 8), 0.03, 30, 83, 1.25, 0.35);
whoosh(at(M.formoMujer - 12), 1.3, 0.13, 600, 3800, 0.3, 'la luz se entreteje');
chime(at(M.presento - 2), [69, 73, 76, 81, 85], 0.08, 0.3, 0.1);
log('chime', at(M.presento - 2), 'la presentó ante él');
// 12–13 · meeting and union
chime(from('encuentro') + 0.2, [66, 69, 74, 78], 0.06, 0, 0.1);
pluck(at(M.hueso), 78, 0.05, -0.2);
pluck(at(M.carne), 81, 0.05, 0.2);
footfalls(blocking.coupleWalk(M), ['hindNear', 'hindFar']).forEach((step, i) => {
  if (at(step.frame) < from('unacarne')) return;
  noise(effects, at(step.frame), 0.16, 0.085, (p) => (1 - p) ** 2 * Math.min(1, p * 9), [filter('band', 1500, 0.7)], {pan: -0.05 + (i % 2) * 0.1, seed: 43 + i});
  log('step', at(step.frame), 'pareja sobre la hierba');
});
[67, 71, 74].forEach((note, i) => pluck(at(M.unaSola - 24) + i * 0.3, note + 12, 0.045, -0.4));
[62, 66, 69].forEach((note, i) => pluck(at(M.unaSola - 18) + i * 0.3, note + 12, 0.045, 0.4));
chime(at(M.unaSola + 20), [74, 78, 81, 86], 0.085, 0, 0.05);
log('merge', at(M.unaSola + 20), 'los dos hilos se unen');
// 14 · three points
[['vivia', 74], ['teniaResponsabilidad', 78], ['recibioInstruccion', 81]].forEach(([name, note], i) => {
  bell(at(M[name] - 4), note, 0.07, {pan: 0.35, decay: 3, target: effects});
  log('recap', at(M[name] - 4), `punto ${i + 1}`);
});
// 15 · the open question
whoosh(at(M.prueba - 18), 2.2, 0.32, 240, 1900, 0.4, 'ráfaga antes de la prueba');
for (let i = 0; i < 7; i++) noise(effects, at(M.prueba - 20 + i * 13), 0.5, 0.045, swell, [filter('band', 3000 + i * 240, 1.4)], {pan: 0.2 + (i % 3) * 0.2, seed: 47 + i});
render(effects, at(M.prueba - 20), at(M.close) - at(M.prueba - 20) + 0.5, (t, p) => (Math.sin(TAU * 55 * t) + 0.4 * Math.sin(TAU * 82.4 * t)) * ease(p / 0.3) * ease((1 - p) / 0.18), {gain: 0.05});
thump(at(M.prueba), 0.17, {pitch: 50, decay: 5, grit: 0.05});
chime(at(M.esaParte + 2), [64, 71, 76], 0.07, -0.3, 0.12);
bell(at(M.siguienteCapitulo), 83, 0.06, {pan: -0.3, decay: 1.8, target: effects});
log('card', at(M.esaParte + 2), 'tarjeta Génesis 3');
whoosh(at(M.close) - 0.35, 1.1, 0.12, 900, 240, 0, 'fundido a negro');

/* ========================================== mix ========================================== */
const narration = decodeAudio(source, SR, 1, 'node_modules/.cache/shalom-whisper/eden/voice-48k.wav').channels[0];
const voice = bus(N);
for (let i = 0; i < Math.min(N, narration.length); i++) voice[0][i] = voice[1][i] = narration[i];

// space: pads and bells share a hall, effects a shorter room
const send = bus(N);
addBus(send, bells, 1);
addBus(send, music, 0.35);
const hall = reverb(send, {feedback: 0.84, damp: 0.42});
const room = reverb(effects, {feedback: 0.68, damp: 0.5});
const score = bus(N);
addBus(score, music, 1);
addBus(score, bells, 1);
addBus(score, hall, 0.55);
const fx = bus(N);
addBus(fx, effects, 1);
addBus(fx, room, 0.26);

/** 0..1 speech presence with 120 ms look-ahead, 90 ms attack and 520 ms release. */
const presence = new Float32Array(N);
{
  const target = new Uint8Array(N);
  for (const w of data.words) {
    for (let i = Math.max(0, Math.round((w.startMs / 1000 - 0.12) * SR)); i < Math.min(N, Math.round((w.endMs / 1000 + 0.2) * SR)); i++) target[i] = 1;
  }
  const attack = Math.exp(-1 / (0.045 * SR)), release = Math.exp(-1 / (0.24 * SR));
  let v = 0;
  for (let i = 0; i < N; i++) {
    const k = target[i] > v ? attack : release;
    v = target[i] + (v - target[i]) * k;
    presence[i] = v;
  }
}
const DUCK = {score: 0.52, ambience: 0.42, effects: 0.24};
const rmsDuringSpeech = (b) => {
  let sum = 0, count = 0;
  for (let i = 0; i < N; i += 3) {
    if (presence[i] < 0.9) continue;
    sum += (b[0][i] ** 2 + b[1][i] ** 2) / 2;
    count++;
  }
  return Math.sqrt(sum / Math.max(1, count));
};
const ducked = (b, depth) => b.map((c) => c.map((v, i) => v * (1 - depth * presence[i])));
const parts = {score: ducked(score, DUCK.score), ambience: ducked(ambience, DUCK.ambience), effects: ducked(fx, DUCK.effects)};
const backing = bus(N);
for (const part of Object.values(parts)) addBus(backing, part, 1);
// calibrate the whole backing so the voice stays this far above it while speaking
const TARGET_VOICE_OVER_BED_DB = 17;
const rawRatio = dB(rmsDuringSpeech(voice)) - dB(rmsDuringSpeech(backing));
const backingGain = 10 ** ((rawRatio - TARGET_VOICE_OVER_BED_DB) / 20);
const fade = (i) => ease(i / SR / 0.04) * ease((duration - i / SR) / 0.9);
for (let ch = 0; ch < 2; ch++) for (let i = 0; i < N; i++) backing[ch][i] *= backingGain * fade(i);

const mix = bus(N);
addBus(mix, voice, 1);
addBus(mix, backing, 1);

/* loudness: linear gain + peak limiter, verified with FFmpeg and corrected until on target */
const TARGET_LUFS = -16, TARGET_TP = -2;
fs.mkdirSync(OUT, {recursive: true});
let gainDb = TARGET_LUFS - -18.8, ceiling = -2.35, result, measured;
for (let pass = 0; pass < 6; pass++) {
  const gain = 10 ** (gainDb / 20);
  result = limit(mix.map((c) => c.map((v) => v * gain)), ceiling);
  writeWav16(MASTER, result.channels, SR);
  measured = measureLoudness(MASTER);
  console.log(`pasada ${pass + 1}: ${measured.integratedLufs} LUFS, ${measured.truePeakDb} dBTP (ganancia ${gainDb.toFixed(2)} dB, techo ${ceiling.toFixed(2)} dBFS)`);
  const loudOk = Math.abs(measured.integratedLufs - TARGET_LUFS) <= 0.15, peakOk = measured.truePeakDb <= TARGET_TP + 0.05;
  if (loudOk && peakOk) break;
  gainDb += TARGET_LUFS - measured.integratedLufs;
  if (!peakOk) ceiling -= measured.truePeakDb - TARGET_TP + 0.05;
}
const gain = 10 ** (gainDb / 20);
const qa = 'qa/eden/audio';
writeWav16(`${qa}/voice-stem.wav`, voice.map((c) => c.map((v) => v * gain)), SR);
writeWav16(`${qa}/bed-stem.wav`, backing.map((c) => c.map((v) => v * gain)), SR);
for (const [name, part] of Object.entries(parts)) writeWav16(`${qa}/${name}-stem.wav`, part.map((c) => c.map((v, i) => v * backingGain * gain * fade(i))), SR);

const manifest = {
  note: 'Generado por tools/eden/build_sound.mjs. Música, ambiente y efectos son síntesis original; la voz es la grabación sin cambios de velocidad ni tono.',
  sampleRate: SR,
  durationSec: duration,
  narrationSha256: data.sha256,
  ducking: DUCK,
  voiceOverBedTargetDb: TARGET_VOICE_OVER_BED_DB,
  masterGainDb: Math.round(gainDb * 100) / 100,
  limiter: {ceilingDbfs: Math.round(ceiling * 100) / 100, maxReductionDb: Math.round(result.maxReductionDb * 100) / 100, percentSamplesOver05Db: Math.round(result.percentOverHalfDb * 1000) / 1000},
  measured,
  events: events.sort((a, b) => a.at - b.at),
};
fs.writeFileSync('src/eden/sound.json', JSON.stringify(manifest, null, 1) + '\n');
fs.writeFileSync(STAMP, fingerprint);
console.log(JSON.stringify({...manifest, events: events.length}, null, 2));

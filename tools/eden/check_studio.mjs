/**
 * Drives the real Remotion Studio: both formats, every scene, both sides of every scene change
 * and of every gold emphasis, and a layout-collision sweep across all caption pages.
 * Starts a Studio on port 3000 if none is answering. Captures go to qa/eden/studio/.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {openBrowser} from '@remotion/renderer';
import {keyFrames, story, transitionFrames} from './frames.mjs';

const BASE = 'http://localhost:3000';
const d = story();
const IDS = ['ElHuertoDeEden', 'ElHuertoDeEdenVertical'];

const answering = async () => {
  try {
    return (await fetch(`${BASE}/${IDS[0]}`, {signal: AbortSignal.timeout(4000)})).ok;
  } catch {
    return false;
  }
};
let server = null;
if (!(await answering())) {
  server = spawn(process.execPath, ['node_modules/@remotion/cli/remotion-cli.js', 'studio', 'src/index.ts', '--no-open', '--port=3000'], {stdio: 'ignore'});
  const deadline = Date.now() + 180000;
  while (!(await answering())) {
    assert.ok(Date.now() < deadline, 'Studio no respondió en 3 minutos');
    await new Promise((r) => setTimeout(r, 1500));
  }
}

const browser = await openBrowser('chrome', {logLevel: 'error'});
const visits = [], collisions = [], pageErrors = [];
const compared = {}; // pairs actually measured: a detector that compares nothing proves nothing
const started = Date.now();
try {
  const page = await browser.newPage({context: () => null, logLevel: 'error', indent: false, pageIndex: 0, onBrowserLog: () => {}, onLog: () => {}});
  page.on('error', (e) => pageErrors.push(e.message));
  await page.setViewport({width: 1600, height: 1180, deviceScaleFactor: 1});
  await page.evaluateOnNewDocument((ids) => {
    const f = Number(new URL(location.href).searchParams.get('qa') || 0);
    localStorage.setItem('remotion.time-all', JSON.stringify(Object.fromEntries(ids.map((id) => [id, f]))));
  }, IDS);
  fs.mkdirSync('qa/eden/studio', {recursive: true});

  async function visit(id, frame, label, capture = false) {
    await page.goto({url: `${BASE}/${id}?qa=${frame}`, timeout: 60000});
    const state = await page.evaluate(async (wanted) => {
      for (let i = 0; i < 200; i++) {
        const root = document.querySelector('[data-episode="eden"]');
        if (root && Number(root.getAttribute('data-episode-frame')) === wanted && root.querySelector('[data-world], [data-ending]')) {
          await document.fonts.ready;
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          await new Promise((r) => setTimeout(r, 120));
          const frameRect = root.getBoundingClientRect();
          const k = frameRect.width / root.offsetWidth; // CSS pixels of the preview per composition pixel
          const visibility = (el) => {
            let o = 1;
            for (let n = el; n && n !== root; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
            return o;
          };
          const boxes = (selector, kind) =>
            [...root.querySelectorAll(selector)]
              .filter((el) => visibility(el) > 0.35)
              .map((el) => {
                const r = el.getBoundingClientRect();
                return {kind, x: (r.x - frameRect.x) / k, y: (r.y - frameRect.y) / k, w: r.width / k, h: r.height / k};
              })
              .filter((b) => b.w > 2 && b.h > 2);
          const svgs = [...root.querySelectorAll('svg')];
          const plate = root.querySelector('[data-caption-plate]');
          return {
            width: root.offsetWidth, height: root.offsetHeight,
            scene: root.getAttribute('data-scene'),
            layers: [...root.querySelectorAll('[data-scene-layer]')].map((n) => n.getAttribute('data-scene-layer')),
            invalid: svgs.some((s) => /NaN|undefined|Infinity/.test(s.innerHTML)),
            subtitle: root.querySelector('[data-subtitles]')?.textContent ?? null,
            highlighted: [...root.querySelectorAll('[data-emphasized="true"]')].map((n) => Number(n.getAttribute('data-word'))),
            presenter: !!root.querySelector('[data-presenter]'),
            ending: !!root.querySelector('[data-ending]'),
            branding: (root.querySelector('[data-ending]')?.textContent ?? '').includes('SHALÓM'),
            captionLines: plate ? Math.round(plate.offsetHeight / (parseFloat(getComputedStyle(plate.parentElement).fontSize) * 1.2)) : 0,
            captions: boxes('[data-caption-plate]', 'subtitle'),
            titles: boxes('[data-title] > div', 'title'),
            overlays: [...boxes('[data-label]', 'label'), ...boxes('[data-element="next-episode"]', 'card'), ...boxes('[data-element="recap"] > g', 'recap')],
            robot: boxes('[data-presenter] > g', 'robot'),
            rect: {x: frameRect.x, y: frameRect.y, width: frameRect.width, height: frameRect.height},
          };
        }
        await new Promise((r) => setTimeout(r, 100));
      }
      return {error: document.body.innerText.slice(-800)};
    }, frame);
    assert.ok(!state.error, `${id} f=${frame}: ${state.error}`);
    assert.deepEqual(pageErrors, []);
    assert.equal(state.invalid, false, 'SVG inválido en ' + id + ' ' + frame);
    const scene = d.scenes.filter((s) => frame >= s.start).at(-1);
    assert.equal(state.scene, scene.id);
    const ms = (frame / d.fps) * 1000;
    const caption = frame >= d.markers.close + 3 ? undefined : d.pages.find((p) => ms >= p.startMs && ms < p.endMs);
    assert.equal(state.subtitle, caption?.text ?? null, `Subtítulo distinto en ${id} f=${frame}`);
    const expected = caption ? caption.wordIndices.filter((i) => d.words[i].emphasis && ms >= d.words[i].startMs) : [];
    assert.deepEqual(state.highlighted, expected, `El dorado debe seguir a la voz (${id} f=${frame})`);
    assert.ok(state.captionLines <= 2, `Subtítulo de más de dos líneas (${id} f=${frame})`);
    if (frame >= d.markers.close + 40) assert.ok(state.ending && state.branding, 'Falta la firma final');
    if (frame < d.markers.close) assert.equal(state.ending, false);

    // layout collisions: captions must stay clear of every other piece of text and of the narrator
    const vertical = state.height > state.width;
    const overlap = (a, b, slack = 4) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > slack && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > slack;
    const check = (a, b, slack) => {
      compared[`${a.kind}/${b.kind}`] = (compared[`${a.kind}/${b.kind}`] ?? 0) + 1;
      if (overlap(a, b, slack)) collisions.push({id, frame, between: `${a.kind}/${b.kind}`, a: [Math.round(a.x), Math.round(a.y), Math.round(a.w), Math.round(a.h)], b: [Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h)]});
    };
    for (const c of state.captions) {
      for (const other of [...state.titles, ...state.overlays]) check(c, other);
      for (const robot of state.robot) check(c, robot, 28); // the soft floor shadow may touch the plate
      assert.ok(c.x >= state.width * 0.04 && c.x + c.w <= state.width * 0.96, `Subtítulo fuera del margen (${id} f=${frame})`);
      assert.ok(c.y + c.h <= state.height * (vertical ? 0.84 : 0.95), `Subtítulo invade la zona inferior (${id} f=${frame})`);
    }
    for (const t of state.titles) {
      for (const other of state.overlays) check(t, other);
      for (const robot of state.robot) check(t, robot, 24);
    }
    for (const o of state.overlays) {
      if (o.x < -4 || o.x + o.w > state.width + 4) collisions.push({id, frame, between: o.kind + '/borde', a: [Math.round(o.x), Math.round(o.w)]});
    }

    if (capture) {
      const {value} = await page._client().send('Page.captureScreenshot', {format: 'png', clip: {...state.rect, scale: 1}, captureBeyondViewport: true});
      fs.writeFileSync(`qa/eden/studio/${id}-${String(frame).padStart(4, '0')}-${label}.png`, Buffer.from(value.data, 'base64'));
    }
    visits.push({id, frame, label, scene: state.scene});
  }

  for (const id of IDS) {
    for (const k of keyFrames()) await visit(id, k.frame, k.name, true);
    console.log(`${id}: ${keyFrames().length} momentos de escena revisados`);
    for (const t of transitionFrames()) await visit(id, t.frame, t.name);
    console.log(`${id}: ${transitionFrames().length} fotogramas de transición revisados`);
    for (const p of d.pages) await visit(id, Math.min(d.durationInFrames - 1, Math.round((((p.startMs + p.endMs) / 2) / 1000) * d.fps)), 'caption');
    console.log(`${id}: ${d.pages.length} grupos de subtítulos revisados`);
  }
  const emphasised = d.words.filter((w) => w.emphasis);
  for (const word of emphasised) {
    const onset = Math.ceil((word.startMs / 1000) * d.fps);
    await visit('ElHuertoDeEden', Math.max(0, onset - 1), 'antes-enfasis');
    await visit('ElHuertoDeEden', onset + 1, 'tras-enfasis');
  }
  console.log(`${emphasised.length} transiciones de énfasis revisadas por ambos lados`);
} finally {
  await browser.close({silent: true});
  server?.kill();
}
for (const pair of ['subtitle/title', 'subtitle/label', 'subtitle/card', 'subtitle/recap', 'subtitle/robot', 'title/robot']) assert.ok(compared[pair] > 0, 'El detector de colisiones nunca comparó ' + pair);
const report = {
  visits: visits.length,
  pairsCompared: compared,
  perFormat: Object.fromEntries(IDS.map((id) => [id, visits.filter((v) => v.id === id).length])),
  pageExceptions: pageErrors.length,
  collisions,
  seconds: Math.round((Date.now() - started) / 1000),
};
fs.writeFileSync('docs/episodios/02-eden/reporte-studio.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({...report, collisions: collisions.length}, null, 2));
if (collisions.length) {
  const unique = new Map();
  for (const c of collisions) unique.set(`${c.id} ${c.between}`, [...(unique.get(`${c.id} ${c.between}`) ?? []), c.frame]);
  for (const [key, frames] of unique) console.log(key, frames.length, frames.slice(0, 12).join(','), JSON.stringify(collisions.find((c) => `${c.id} ${c.between}` === key)));
  process.exitCode = 1;
}

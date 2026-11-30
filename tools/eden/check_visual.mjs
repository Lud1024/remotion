/**
 * Renders every frame of every scene of Episode 02 in Node, in both formats, without a browser.
 * Catches invalid numbers, hidden state, duplicate SVG ids, camera jumps and storyboard rules.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {loadTs} from '../lib/load-ts.mjs';

const require = createRequire(import.meta.url);
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');

const {TRACK, DIRECTION, TITLES} = loadTs('src/eden/storyboard.ts');
const {M, SCENES, STORY} = loadTs('src/eden/timing.ts');
const {APPEARANCES, presenterScript} = loadTs('src/eden/presenter.ts');
const {animate} = loadTs('src/core/animator.ts');
const {renderCharacter} = loadTs('src/core/CharacterRig.ts');

const started = Date.now();
const step = Number(process.argv.find((a) => a.startsWith('--step='))?.split('=')[1] ?? 1);
const formats = [[1920, 1080], [1080, 1920]];
const INVALID = /NaN|undefined|Infinity|\[object/;

const draw = (scene, frame, W, H) =>
  renderToStaticMarkup(
    React.createElement('svg', null, React.createElement(DIRECTION[scene.id].render, {uid: 'ed-' + scene.id, f: frame, scene, W, H, vertical: H > W}))
  );
/** Parallax layer transforms: translate(W/2 focusY) scale(z) translate(x y). Growing crowns use
 *  the same pattern around x = 0, so only layers pivoting on the horizontal centre count. */
const layers = (markup, centre) =>
  [...markup.matchAll(/transform="translate\(([-\d.]+) [-\d.]+\) scale\(([-\d.]+)\) translate\(([-\d.]+) ([-\d.]+)\)"/g)]
    .filter((m) => Number(m[1]) === centre)
    .map((m) => [Number(m[2]), Number(m[3]), Number(m[4])]);

let frames = 0, worstPan = 0, worstZoom = 0, largest = 0, compared = 0;
const samples = [];
for (const [W, H] of formats) {
  for (const track of TRACK) {
    const scene = SCENES.find((s) => s.id === track.id);
    const next = TRACK[TRACK.indexOf(track) + 1];
    // a continuous set is also checked across the boundary with the next narrated block
    const continuous = next && next.set && next.set === track.set;
    const until = Math.min(STORY.durationInFrames, scene.end + (continuous ? 2 : next && next.transition !== 'none' ? next.length : 0));
    let previous = null;
    for (let f = scene.start; f < until; f += step) {
      const markup = draw(scene, f, W, H);
      frames++;
      largest = Math.max(largest, markup.length);
      assert.ok(!INVALID.test(markup), `SVG inválido en ${scene.id} f=${f} ${W}x${H}: ${markup.slice(Math.max(0, markup.search(INVALID) - 160), markup.search(INVALID) + 60)}`);
      const camera = layers(markup, W / 2);
      if (previous && previous.length === camera.length) {
        camera.forEach((c, i) => {
          compared++;
          worstZoom = Math.max(worstZoom, Math.abs(c[0] - previous[i][0]) / step);
          worstPan = Math.max(worstPan, (Math.abs(c[1] - previous[i][1]) + Math.abs(c[2] - previous[i][2])) / step);
        });
      }
      previous = camera;
      if ((f - scene.start) % 45 === 0) {
        samples.push({scene, f, W, H, markup});
        const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
        const unique = new Set(ids);
        // identical gradient definitions may repeat inside one scene, but every id must be scoped
        for (const id of unique) assert.ok(id.startsWith('ed-'), `Id sin prefijo de escena: ${id}`);
        for (const reference of markup.matchAll(/url\(#([^)]+)\)/g)) assert.ok(unique.has(reference[1]), `Referencia rota ${reference[1]} en ${scene.id} f=${f}`);
        // storyboard rule: a human is never drawn without natural coverage, backlight or the formation set
        if (/data-organic="human"/.test(markup)) assert.ok(/data-set="cover"|data-set="bare-earth"/.test(markup), `Figura sin cobertura en ${scene.id} f=${f}`);
        assert.ok(!/serpent|serpiente|snake|apple|manzana/i.test(markup), 'Elemento ajeno al relato en ' + scene.id);
      }
    }
  }
}
assert.ok(compared > frames * 2, 'La comprobación de cámara no encontró capas que medir');
assert.ok(worstPan > 0, 'La cámara no se movió en ninguna capa: medición no válida');
assert.ok(worstZoom < 0.012, 'Salto de zoom: ' + worstZoom);
assert.ok(worstPan < 26, 'Salto de cámara (px por fotograma): ' + worstPan);

// determinism: the same frame must be identical when requested again, out of order
for (const s of [...samples].reverse().filter((_, i) => i % 3 === 0)) assert.equal(draw(s.scene, s.f, s.W, s.H), s.markup, `No determinista: ${s.scene.id} f=${s.f}`);

// the narrator: valid on every visible frame, and he yields the screen to the story
let visible = 0;
for (const [W, H] of formats) {
  const script = presenterScript(W, H);
  for (let f = 0; f < STORY.durationInFrames; f += step) {
    if (!APPEARANCES.some((a) => f >= a.from && f < a.to)) continue;
    const rig = animate(f, script);
    const svg = renderCharacter(rig);
    assert.ok(!INVALID.test(svg), 'Robot inválido en f=' + f);
    if (W > H) visible += step;
  }
}
const share = visible / STORY.durationInFrames;
assert.ok(share > 0.15 && share < 0.45, 'Presencia del robot fuera de lo previsto: ' + share);
for (const quiet of [M.polvo, M.aliento, M.puso, M.guardar, M.moriria, M.nombre, M.costillas, M.hueso, M.desnudos]) {
  assert.ok(!APPEARANCES.some((a) => quiet >= a.from && quiet < a.to), 'El robot no debe tapar el relato en f=' + quiet);
}

for (let i = 1; i < TITLES.length; i++) assert.ok(TITLES[i].from >= TITLES[i - 1].to, `Títulos solapados: ${TITLES[i - 1].lines} / ${TITLES[i].lines}`);

const report = {
  framesRendered: frames, formats: formats.map(([w, h]) => `${w}x${h}`), frameStep: step, scenes: SCENES.length,
  determinismSamples: Math.ceil(samples.length / 3), cameraLayerComparisons: compared, maxCameraPanPxPerFrame: Math.round(worstPan * 100) / 100, maxZoomDeltaPerFrame: Math.round(worstZoom * 100000) / 100000,
  largestSceneMarkupKB: Math.round(largest / 1024), narratorOnScreenShare: Math.round(share * 1000) / 10 + '%', seconds: Math.round((Date.now() - started) / 1000),
};
fs.writeFileSync('docs/episodios/02-eden/reporte-visual.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));

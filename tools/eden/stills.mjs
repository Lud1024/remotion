/**
 * Review stills without Studio.
 *   node tools/eden/stills.mjs                       key frame of every scene, both formats
 *   node tools/eden/stills.mjs --frames=120,480      specific frames
 *   node tools/eden/stills.mjs --format=h|v --scale=0.5 --out=qa/eden/stills
 */
import fs from 'node:fs';
import {selectComposition, renderStill, openBrowser} from '@remotion/renderer';
import {bundleProject} from '../lib/bundle.mjs';
import {keyFrames} from './frames.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const out = args.out ?? 'qa/eden/stills';
const scale = Number(args.scale ?? 0.5);
const frames = args.frames ? args.frames.split(',').map((f) => ({frame: Number(f), name: 'f' + f})) : keyFrames();
const ids = [
  ...(args.format === 'v' ? [] : [['ElHuertoDeEden', 'h']]),
  ...(args.format === 'h' ? [] : [['ElHuertoDeEdenVertical', 'v']]),
];
fs.mkdirSync(out, {recursive: true});
const serveUrl = await bundleProject();
const browser = await openBrowser('chrome', {logLevel: 'error'});
const inputProps = {captions: true, withAudio: false};
const errors = [];
try {
  for (const [id, tag] of ids) {
    const composition = await selectComposition({serveUrl, id, inputProps, puppeteerInstance: browser});
    for (const {frame, name} of frames) {
      const started = Date.now();
      await renderStill({
        serveUrl, composition, frame, inputProps, scale, puppeteerInstance: browser, imageFormat: 'jpeg', jpegQuality: 88,
        output: `${out}/${tag}-${String(frame).padStart(4, '0')}-${name}.jpg`,
        onBrowserLog: (log) => {
          if (log.type === 'error') errors.push(`${id} ${frame}: ${log.text}`);
        },
      });
      console.log(`${tag} ${String(frame).padStart(4)} ${name} ${Date.now() - started} ms`);
    }
  }
} finally {
  await browser.close({silent: true});
}
if (errors.length) {
  console.log('ERRORES DE NAVEGADOR:\n' + errors.slice(0, 20).join('\n'));
  process.exitCode = 1;
}

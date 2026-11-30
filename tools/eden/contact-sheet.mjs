/** Montage of review stills: `node tools/eden/contact-sheet.mjs <dir> <prefix> <columns> <perSheet> [cellWidth]` */
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {openBrowser} from '@remotion/renderer';

const [dir, prefix = 'h-', columns = '2', perSheet = '6', cell = '780'] = process.argv.slice(2);
const files = fs.readdirSync(dir).filter((f) => f.startsWith(prefix) && /\.(jpg|png)$/.test(f)).sort();
const browser = await openBrowser('chrome', {logLevel: 'error'});
try {
  const page = await browser.newPage({context: () => null, logLevel: 'error', indent: false, pageIndex: 0, onBrowserLog: () => {}, onLog: () => {}});
  for (let s = 0; s * Number(perSheet) < files.length; s++) {
    const slice = files.slice(s * Number(perSheet), (s + 1) * Number(perSheet));
    const html = `<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(${columns},${cell}px);gap:6px;width:max-content;font:16px sans-serif">${slice
      .map((f) => `<div style="position:relative"><img src="${f}" style="width:${cell}px;display:block"><span style="position:absolute;right:0;top:0;background:#000c;color:#fff;padding:2px 8px">${f.replace(/\.(jpg|png)$/, '')}</span></div>`)
      .join('')}</body>`;
    const file = path.resolve(dir, `_sheet-${prefix}${s}.html`);
    fs.writeFileSync(file, html);
    await page.setViewport({width: 400, height: 300, deviceScaleFactor: 1});
    await page.goto({url: pathToFileURL(file).href, timeout: 30000});
    const size = await page.evaluate(async () => {
      await Promise.all([...document.images].map((i) => i.decode()));
      return {width: document.body.scrollWidth, height: document.body.scrollHeight};
    });
    await page.setViewport({width: size.width, height: size.height, deviceScaleFactor: 1});
    const {value} = await page._client().send('Page.captureScreenshot', {format: 'jpeg', quality: 86, clip: {x: 0, y: 0, ...size, scale: 1}, captureBeyondViewport: true});
    fs.writeFileSync(path.join(dir, `sheet-${prefix}${s}.jpg`), Buffer.from(value.data, 'base64'));
    fs.unlinkSync(file);
  }
} finally {
  await browser.close({silent: true});
}
console.log(`${files.length} imágenes en ${Math.ceil(files.length / Number(perSheet))} hojas`);

/**
 * Installs whisper.cpp + the multilingual `small` model into node_modules/.cache (never committed).
 * Both downloads are checksum-verified. Windows x64 uses the official prebuilt binary; on other
 * systems build whisper.cpp yourself and set WHISPER_CLI=/path/to/whisper-cli.
 */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';

export const CACHE = 'node_modules/.cache/shalom-whisper';
export const MODEL = `${CACHE}/ggml-small.bin`;
export const CLI = process.env.WHISPER_CLI ?? `${CACHE}/bin/Release/whisper-cli.exe`;

const BINARY = {
  url: 'https://github.com/ggml-org/whisper.cpp/releases/download/v1.9.2/whisper-bin-x64.zip',
  algorithm: 'sha256',
  hash: '49dcc16de826f20bd53d44f947a1ae49dfa81f86cad67a64d80820cb192d674a',
};
const WEIGHTS = {
  url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin',
  algorithm: 'sha1',
  hash: '55356645c2b361a969dfd0ef2c5a50d530afd8d5',
};

async function download({url, algorithm, hash}, target) {
  if (fs.existsSync(target) && createHash(algorithm).update(fs.readFileSync(target)).digest('hex') === hash) return;
  console.log('Descargando ' + url);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} en ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const actual = createHash(algorithm).update(bytes).digest('hex');
  if (actual !== hash) throw new Error(`Checksum incorrecto para ${url}: ${actual}`);
  fs.writeFileSync(target, bytes);
}

if (process.argv[1]?.endsWith('setup-whisper.mjs')) {
  fs.mkdirSync(`${CACHE}/dl`, {recursive: true});
  await download(WEIGHTS, MODEL);
  if (!fs.existsSync(CLI)) {
    if (process.platform !== 'win32') throw new Error('Compila whisper.cpp y define WHISPER_CLI.');
    const zip = `${CACHE}/dl/whisper-bin-x64.zip`;
    await download(BINARY, zip);
    fs.mkdirSync(`${CACHE}/bin`, {recursive: true});
    const r = spawnSync('tar', ['-xf', zip, '-C', `${CACHE}/bin`], {encoding: 'utf8'});
    if (r.status !== 0) throw new Error(r.stderr);
  }
  console.log('Whisper listo: ' + CLI);
}

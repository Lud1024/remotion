/** Shared media helpers for every episode: bundled FFmpeg, PCM WAV I/O and loudness measurement. */
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);

/** Remotion ships FFmpeg/FFprobe inside a platform-specific compositor package. */
function compositorDir() {
  const {platform, arch} = process;
  const names =
    platform === 'win32' ? ['win32-x64-msvc'] :
    platform === 'darwin' ? [arch === 'arm64' ? 'darwin-arm64' : 'darwin-x64'] :
    arch === 'arm64' ? ['linux-arm64-gnu', 'linux-arm64-musl'] : ['linux-x64-gnu', 'linux-x64-musl'];
  for (const name of names) {
    try {
      return path.dirname(require.resolve(`@remotion/compositor-${name}/package.json`));
    } catch {
      /* try the next libc flavour */
    }
  }
  throw new Error('No Remotion compositor package for ' + platform + '/' + arch + '. Run npm install.');
}

function run(binary, args) {
  const dir = compositorDir();
  const file = path.join(dir, binary + (process.platform === 'win32' ? '.exe' : ''));
  const env = {...process.env};
  // The Linux/macOS binaries load their shared libraries from the same folder.
  if (process.platform === 'linux') env.LD_LIBRARY_PATH = dir;
  if (process.platform === 'darwin') env.DYLD_LIBRARY_PATH = dir;
  const result = spawnSync(file, args, {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env});
  if (result.status !== 0) throw new Error(`${binary} failed: ${result.stderr || result.error}`);
  return result;
}

export const ffmpeg = (args) => run('ffmpeg', args);
export const ffprobe = (args) => run('ffprobe', args);

export function probeDuration(file) {
  const out = ffprobe(['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', file]).stdout;
  return Number(JSON.parse(out).format.duration);
}

/** Integrated loudness, true peak and loudness range, measured by FFmpeg's loudnorm analyser. */
export function measureLoudness(file) {
  const r = ffmpeg(['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'loudnorm=I=-16:TP=-2:LRA=11:print_format=json', '-f', 'null', '-']);
  const j = JSON.parse(r.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/)[0]);
  return {integratedLufs: Number(j.input_i), truePeakDb: Number(j.input_tp), loudnessRangeLu: Number(j.input_lra)};
}

/** Decode any audio file into float channels at the requested rate (the source is never modified).
 *  Remotion bundles a reduced FFmpeg, so the scratch file is 16-bit PCM. */
export function decodeAudio(file, sampleRate, channels, scratch) {
  fs.mkdirSync(path.dirname(scratch), {recursive: true});
  ffmpeg(['-y', '-v', 'error', '-i', file, '-ar', String(sampleRate), '-ac', String(channels), '-c:a', 'pcm_s16le', scratch]);
  return readWav(scratch);
}

export function readWav(file) {
  const b = fs.readFileSync(file);
  let format = 1, channels = 0, rate = 0, bits = 16;
  for (let p = 12; p + 8 <= b.length;) {
    const id = b.toString('ascii', p, p + 4);
    const size = b.readUInt32LE(p + 4);
    if (id === 'fmt ') {
      format = b.readUInt16LE(p + 8);
      channels = b.readUInt16LE(p + 10);
      rate = b.readUInt32LE(p + 12);
      bits = b.readUInt16LE(p + 22);
      // WAVE_FORMAT_EXTENSIBLE keeps the real sample format in the sub-format GUID.
      if (format === 0xfffe) format = b.readUInt16LE(p + 32);
    }
    if (id === 'data') {
      const length = Math.min(size, b.length - p - 8);
      const bytes = bits / 8;
      const frames = Math.floor(length / (bytes * channels));
      const data = Array.from({length: channels}, () => new Float32Array(frames));
      for (let i = 0; i < frames; i++) {
        for (let c = 0; c < channels; c++) {
          const at = p + 8 + (i * channels + c) * bytes;
          data[c][i] = format === 3 ? b.readFloatLE(at) : b.readInt16LE(at) / 32768;
        }
      }
      return {sampleRate: rate, channels: data, frames};
    }
    p += 8 + size + (size % 2);
  }
  throw new Error('No PCM data in ' + file);
}

export function writeWav16(file, channels, sampleRate) {
  const n = channels[0].length, c = channels.length;
  const out = Buffer.alloc(44 + n * c * 2);
  out.write('RIFF');
  out.writeUInt32LE(out.length - 8, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(c, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * c * 2, 28);
  out.writeUInt16LE(c * 2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) {
    for (let ch = 0; ch < c; ch++) {
      out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, channels[ch][i])) * 32767), 44 + (i * c + ch) * 2);
    }
  }
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, out);
}

export const dB = (v) => 20 * Math.log10(Math.max(1e-9, v));
export const sha256 = async (file) => {
  const {createHash} = await import('node:crypto');
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
};

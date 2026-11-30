/** Signal analysis of a mono narration: short-term energy and pauses. */
export const HOP_MS = 10;

export function rmsTrack(samples, sampleRate, windowMs = 20) {
  const hop = Math.round((sampleRate * HOP_MS) / 1000);
  const half = Math.round((sampleRate * windowMs) / 2000);
  const out = [];
  for (let at = 0; at < samples.length; at += hop) {
    let sum = 0, count = 0;
    for (let i = Math.max(0, at - half); i < Math.min(samples.length, at + half); i++) {
      sum += samples[i] * samples[i];
      count++;
    }
    out.push(Math.sqrt(sum / Math.max(1, count)));
  }
  return out;
}

/** Runs below `threshold` (default -38 dBFS) lasting at least `minMs`. */
export function findSilences(rms, minMs = 180, threshold = 0.0126) {
  const silences = [];
  let start = null;
  for (let k = 0; k <= rms.length; k++) {
    const quiet = k < rms.length && rms[k] < threshold;
    if (quiet) start ??= k;
    else if (start !== null) {
      if ((k - start) * HOP_MS >= minMs) silences.push({start: start * HOP_MS, end: k * HOP_MS});
      start = null;
    }
  }
  return silences;
}

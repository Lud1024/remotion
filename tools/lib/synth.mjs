/** Small deterministic synthesis toolkit shared by every episode's sound builder. */
export const SR = 48000;
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const ease = (x) => {
  const v = clamp(x);
  return v * v * (3 - 2 * v);
};
export const midi = (m) => 440 * 2 ** ((m - 69) / 12);
export const TAU = Math.PI * 2;

/** Seeded generator: the same sources always produce the same samples. */
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

export const bus = (frames) => [new Float32Array(frames), new Float32Array(frames)];

/** RBJ biquad: 'low', 'high' or 'band'. Frequency may be retuned while running. */
export function biquad(type, frequency, q = 0.707) {
  let b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const tune = (f, res = q) => {
    const w = (TAU * Math.min(f, SR * 0.45)) / SR, c = Math.cos(w), alpha = Math.sin(w) / (2 * res), a0 = 1 + alpha;
    if (type === 'low') [b0, b1, b2] = [(1 - c) / 2, 1 - c, (1 - c) / 2];
    else if (type === 'high') [b0, b1, b2] = [(1 + c) / 2, -(1 + c), (1 + c) / 2];
    else [b0, b1, b2] = [alpha, 0, -alpha];
    b0 /= a0;
    b1 /= a0;
    b2 /= a0;
    a1 = (-2 * c) / a0;
    a2 = (1 - alpha) / a0;
  };
  tune(frequency);
  const run = (x) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
  run.tune = tune;
  return run;
}

/** Adds a mono voice `fn(t, progress)` into a stereo bus with equal-power panning. */
export function render(target, at, length, fn, {gain = 1, pan = 0} = {}) {
  const start = Math.round(at * SR), count = Math.round(length * SR);
  const left = Math.cos(((pan + 1) * Math.PI) / 4) * gain, right = Math.sin(((pan + 1) * Math.PI) / 4) * gain;
  for (let j = 0; j < count; j++) {
    const i = start + j;
    if (i < 0 || i >= target[0].length) continue;
    const v = fn(j / SR, j / count);
    target[0][i] += v * left;
    target[1][i] += v * right;
  }
}

/** Compact Schroeder reverb, returned as a new wet bus. */
export function reverb(input, {feedback = 0.8, damp = 0.35, mix = 1} = {}) {
  const frames = input[0].length;
  const out = bus(frames);
  const combs = [0.0297, 0.0371, 0.0411, 0.0437, 0.0533];
  const passes = [0.0051, 0.0017];
  for (let ch = 0; ch < 2; ch++) {
    const sum = new Float32Array(frames);
    combs.forEach((delay, k) => {
      const size = Math.round((delay + ch * 0.00071 * (k + 1)) * SR);
      const line = new Float32Array(size);
      let p = 0, low = 0;
      for (let i = 0; i < frames; i++) {
        const y = line[p];
        low = y * (1 - damp) + low * damp;
        line[p] = input[ch][i] + low * feedback;
        p = (p + 1) % size;
        sum[i] += y / combs.length;
      }
    });
    let signal = sum;
    for (const delay of passes) {
      const size = Math.round((delay + ch * 0.0003) * SR);
      const line = new Float32Array(size);
      const next = new Float32Array(frames);
      let p = 0;
      for (let i = 0; i < frames; i++) {
        const buffered = line[p];
        const y = -0.5 * signal[i] + buffered;
        line[p] = signal[i] + 0.5 * y;
        p = (p + 1) % size;
        next[i] = y;
      }
      signal = next;
    }
    for (let i = 0; i < frames; i++) out[ch][i] = signal[i] * mix;
  }
  return out;
}

export function addBus(target, source, gain = 1) {
  for (let ch = 0; ch < 2; ch++) for (let i = 0; i < target[ch].length; i++) target[ch][i] += source[ch][i] * gain;
}

/**
 * Look-ahead peak limiter with a coarse inter-sample estimate. It only touches the peaks that
 * would exceed the ceiling and reports how much it had to work.
 */
export function limit(channels, ceilingDb, {lookaheadMs = 4, releaseMs = 90} = {}) {
  const frames = channels[0].length, ceiling = 10 ** (ceilingDb / 20);
  const need = new Float32Array(frames).fill(1);
  for (let i = 0; i < frames; i++) {
    let peak = 0;
    for (const c of channels) {
      const a = c[Math.max(0, i - 1)], b = c[i], d = c[Math.min(frames - 1, i + 1)], e = c[Math.min(frames - 1, i + 2)];
      const between = Math.abs((-a + 9 * b + 9 * d - e) / 16);
      peak = Math.max(peak, Math.abs(b), between);
    }
    if (peak > ceiling) need[i] = ceiling / peak;
  }
  const window = Math.round((lookaheadMs / 1000) * SR);
  const held = new Float32Array(frames);
  const queue = [];
  let head = 0;
  for (let i = frames - 1; i >= 0; i--) {
    while (queue.length > head && need[queue[queue.length - 1]] >= need[i]) queue.pop();
    queue.push(i);
    while (queue[head] > i + window) head++;
    held[i] = need[queue[head]];
  }
  const release = Math.exp(-1 / ((releaseMs / 1000) * SR));
  const smooth = new Float32Array(frames);
  let gain = 1;
  for (let i = 0; i < frames; i++) {
    gain = held[i] < gain ? held[i] : held[i] + (gain - held[i]) * release;
    smooth[i] = gain;
  }
  // short moving average turns the attack into a ramp (never above the required gain)
  let acc = 0;
  const soft = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    acc += smooth[i] - (i >= window ? smooth[i - window] : 0);
    soft[i] = Math.min(need[i], acc / Math.min(i + 1, window));
  }
  let worst = 1, touched = 0;
  const out = channels.map((c) => {
    const o = new Float32Array(frames);
    for (let i = 0; i < frames; i++) o[i] = c[i] * soft[i];
    return o;
  });
  for (let i = 0; i < frames; i++) {
    worst = Math.min(worst, soft[i]);
    if (soft[i] < 0.944) touched++;
  }
  return {channels: out, maxReductionDb: -20 * Math.log10(worst), percentOverHalfDb: (touched / frames) * 100};
}

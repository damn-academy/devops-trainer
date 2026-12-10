// Signal processing for the audio engine, in plain TypeScript with no
// browser APIs, so every function runs in tests: downmixing and resampling
// to 16 kHz mono, a WAV encoder for playing back a recording, an energy
// envelope with a simple voice activity detector, log-mel features and
// dynamic time warping between two utterances.

/** The rate every analysis works at (speech models expect 16 kHz mono). */
export const ANALYSIS_RATE = 16000;
/** Analysis hop: one feature frame per 10 ms. */
export const HOP_MS = 10;

/** Average the channels of a multi-channel buffer into one. */
export function downmix(channels: Float32Array[]): Float32Array {
  if (channels.length === 1) return channels[0];
  const n = channels[0].length;
  const out = new Float32Array(n);
  for (const ch of channels) for (let i = 0; i < n; i++) out[i] += ch[i] / channels.length;
  return out;
}

/**
 * Resample by linear interpolation after a moving-average low-pass when
 * downsampling. Good enough for speech analysis at 16 kHz, where the
 * content above 8 kHz is not used.
 */
export function resample(input: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return input;
  let src = input;
  if (to < from) {
    const width = Math.max(1, Math.round(from / to));
    if (width > 1) {
      src = new Float32Array(input.length);
      let acc = 0;
      for (let i = 0; i < input.length; i++) {
        acc += input[i];
        if (i >= width) acc -= input[i - width];
        src[i] = acc / Math.min(i + 1, width);
      }
    }
  }
  const n = Math.floor((src.length * to) / from);
  const out = new Float32Array(n);
  const ratio = from / to;
  for (let i = 0; i < n; i++) {
    const x = i * ratio;
    const j = Math.floor(x);
    const f = x - j;
    out[i] = (src[j] ?? 0) * (1 - f) + (src[j + 1] ?? src[j] ?? 0) * f;
  }
  return out;
}

/** Root mean square of a block, 0…1 for samples in −1…1. */
export function rms(block: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < block.length; i++) s += block[i] * block[i];
  return block.length ? Math.sqrt(s / block.length) : 0;
}

/** A 16-bit PCM WAV file of mono samples, for playing a recording back with an <audio> element. */
export function encodeWav(samples: Float32Array, rate: number): ArrayBuffer {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const x = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
  }
  return buf;
}

/** Energy in dB per 10 ms frame. */
export function envelope(samples: Float32Array, rate = ANALYSIS_RATE): Float32Array {
  const hop = Math.round((rate * HOP_MS) / 1000);
  const n = Math.floor(samples.length / hop);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = 20 * Math.log10(rms(samples.subarray(i * hop, (i + 1) * hop)) + 1e-6);
  return out;
}

export interface Segment {
  /** Seconds. */
  s: number;
  e: number;
}

/**
 * Voice activity from the energy envelope: a frame is speech when it is
 * within `range` dB of the loudest frames and above the noise floor; gaps
 * shorter than `bridgeMs` are bridged and blips shorter than `minMs` dropped.
 */
export function voiced(env: Float32Array, opts: { range?: number; bridgeMs?: number; minMs?: number } = {}): Segment[] {
  const range = opts.range ?? 35, bridge = (opts.bridgeMs ?? 120) / HOP_MS, min = (opts.minMs ?? 60) / HOP_MS;
  if (!env.length) return [];
  const sorted = [...env].sort((a, b) => a - b);
  const loud = sorted[Math.floor(sorted.length * 0.95)];
  const floor = sorted[Math.floor(sorted.length * 0.1)];
  const threshold = Math.max(loud - range, floor + (loud - floor) * 0.25);
  const segs: [number, number][] = [];
  let start = -1;
  for (let i = 0; i <= env.length; i++) {
    const on = i < env.length && env[i] > threshold;
    if (on && start < 0) start = i;
    if (!on && start >= 0) { segs.push([start, i]); start = -1; }
  }
  const merged: [number, number][] = [];
  for (const sg of segs) {
    const last = merged[merged.length - 1];
    if (last && sg[0] - last[1] <= bridge) last[1] = sg[1];
    else merged.push([...sg]);
  }
  return merged.filter(([a, b]) => b - a >= min).map(([a, b]) => ({ s: (a * HOP_MS) / 1000, e: (b * HOP_MS) / 1000 }));
}

// ── Features ──────────────────────────────────────────────────────────────

const FFT = 512;
const WIN = 400; // 25 ms at 16 kHz
const MELS = 24;

function fftMag(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k++) {
        const wr = Math.cos(ang * k), wi = Math.sin(ang * k);
        const ar = re[i + k + len / 2], ai = im[i + k + len / 2];
        const tr = ar * wr - ai * wi, ti = ar * wi + ai * wr;
        re[i + k + len / 2] = re[i + k] - tr; im[i + k + len / 2] = im[i + k] - ti;
        re[i + k] += tr; im[i + k] += ti;
      }
    }
  }
}

let melBank: Float64Array[] | null = null;
function mel(): Float64Array[] {
  if (melBank) return melBank;
  const hz2mel = (f: number) => 2595 * Math.log10(1 + f / 700);
  const mel2hz = (m: number) => 700 * (10 ** (m / 2595) - 1);
  const lo = hz2mel(80), hi = hz2mel(7600);
  const pts = Array.from({ length: MELS + 2 }, (_, i) => Math.floor(((FFT + 1) * mel2hz(lo + ((hi - lo) * i) / (MELS + 1))) / ANALYSIS_RATE));
  melBank = Array.from({ length: MELS }, (_, m) => {
    const f = new Float64Array(FFT / 2 + 1);
    for (let k = pts[m]; k < pts[m + 1]; k++) f[k] = (k - pts[m]) / Math.max(1, pts[m + 1] - pts[m]);
    for (let k = pts[m + 1]; k < pts[m + 2]; k++) f[k] = (pts[m + 2] - k) / Math.max(1, pts[m + 2] - pts[m + 1]);
    return f;
  });
  return melBank;
}

/**
 * Log-mel features per 10 ms frame (24 bands, 80–7600 Hz), with the mean of
 * each band removed over the utterance, so a quieter microphone or another
 * voice does not move every frame away from the model.
 */
export function logMel(samples: Float32Array): Float32Array[] {
  const hop = (ANALYSIS_RATE * HOP_MS) / 1000;
  const n = Math.max(0, Math.floor((samples.length - WIN) / hop) + 1);
  const bank = mel();
  const hann = Array.from({ length: WIN }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (WIN - 1)));
  const out: Float32Array[] = [];
  const re = new Float64Array(FFT), im = new Float64Array(FFT);
  for (let f = 0; f < n; f++) {
    re.fill(0); im.fill(0);
    for (let i = 0; i < WIN; i++) re[i] = samples[f * hop + i] * hann[i];
    fftMag(re, im);
    const v = new Float32Array(MELS);
    for (let m = 0; m < MELS; m++) {
      let e = 0;
      const w = bank[m];
      for (let k = 0; k <= FFT / 2; k++) if (w[k]) e += w[k] * (re[k] * re[k] + im[k] * im[k]);
      v[m] = Math.log(e + 1e-8);
    }
    out.push(v);
  }
  for (let m = 0; m < MELS; m++) {
    let mean = 0;
    for (const v of out) mean += v[m];
    mean /= out.length || 1;
    for (const v of out) v[m] -= mean;
  }
  return out;
}

/**
 * Dynamic time warping between two feature sequences with a Sakoe–Chiba
 * band. Returns, for every frame of `a`, the matching frame of `b` (the
 * warping path reduced to a map), so a time in the model utterance can be
 * carried to the learner's utterance.
 */
export function dtwMap(a: Float32Array[], b: Float32Array[], band = 0.4): Int32Array {
  return dtwAlign(a, b, band).map;
}

/**
 * The same alignment with its quality: `cost` is the mean frame distance along
 * the path divided by the mean distance between random frame pairs of the two
 * utterances. The same phrase aligns well below 1; another phrase or noise
 * stays close to 1, because no warping makes unrelated frames similar.
 */
export function dtwAlign(a: Float32Array[], b: Float32Array[], band = 0.4): { map: Int32Array; cost: number } {
  const n = a.length, m = b.length;
  const map = new Int32Array(n);
  if (!n || !m) return { map, cost: 1 };
  const w = Math.max(Math.ceil(Math.max(n, m) * band), Math.abs(n - m) + 2);
  const INF = Number.POSITIVE_INFINITY;
  const cost = new Float64Array(n * m).fill(INF);
  const dist = (i: number, j: number) => {
    let s = 0;
    const x = a[i], y = b[j];
    for (let k = 0; k < x.length; k++) { const d = x[k] - y[k]; s += d * d; }
    return Math.sqrt(s);
  };
  for (let i = 0; i < n; i++) {
    const centre = Math.round((i * (m - 1)) / Math.max(1, n - 1));
    for (let j = Math.max(0, centre - w); j <= Math.min(m - 1, centre + w); j++) {
      const d = dist(i, j);
      if (i === 0 && j === 0) { cost[0] = d; continue; }
      const up = i > 0 ? cost[(i - 1) * m + j] : INF;
      const left = j > 0 ? cost[i * m + j - 1] : INF;
      const diag = i > 0 && j > 0 ? cost[(i - 1) * m + j - 1] : INF;
      cost[i * m + j] = d + Math.min(up, left, diag);
    }
  }
  // Backtrack from the end; the first match of each row of `a` wins.
  let i = n - 1, j = m - 1;
  map[i] = j;
  while (i > 0 || j > 0) {
    const up = i > 0 ? cost[(i - 1) * m + j] : INF;
    const left = j > 0 ? cost[i * m + j - 1] : INF;
    const diag = i > 0 && j > 0 ? cost[(i - 1) * m + j - 1] : INF;
    if (diag <= up && diag <= left) { i--; j--; }
    else if (up <= left) i--;
    else j--;
    map[i] = j;
  }
  let pathSum = 0;
  for (let k = 0; k < n; k++) pathSum += dist(k, map[k]);
  // Baseline: distances of evenly spread frame pairs that are not aligned.
  let base = 0, pairs = 0;
  for (let k = 0; k < 400; k++) {
    const x = Math.floor(((k * 0.618034) % 1) * n), y = Math.floor(((k * 0.414214) % 1) * m);
    base += dist(x, y); pairs++;
  }
  const meanBase = base / pairs || 1;
  return { map, cost: pathSum / n / meanBase };
}

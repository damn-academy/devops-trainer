// The microphone recorder. getUserMedia with echo cancellation, noise
// suppression and automatic gain off (they distort what the analysis
// measures), an AudioWorklet that downmixes and resamples to 16 kHz mono in
// the audio thread, a level meter, and recordings kept in IndexedDB on the
// learner's device. Nothing is ever uploaded: there is no network code here.

import { ANALYSIS_RATE, encodeWav, rms } from './dsp';

/** Why recording could not start; each reason has its own message in the widget. */
export type RecorderError = 'unsupported' | 'denied' | 'no-device' | 'busy' | 'failed';

export function recorderError(e: unknown): RecorderError {
  const name = (e as { name?: string })?.name ?? '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'no-device';
  if (name === 'NotSupportedError') return 'unsupported';
  if (name === 'NotReadableError' || name === 'AbortError') return 'busy';
  return 'failed';
}

// The worklet is a string, turned into a Blob URL, so it needs no extra build
// entry. It averages the input channels, resamples to 16 kHz by linear
// interpolation and posts 100 ms blocks with their RMS level.
const WORKLET = `
class DtCapture extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.ratio = sampleRate / ${ANALYSIS_RATE};
    this.pos = 0;
    this.prev = 0;
    this.buf = new Float32Array(${ANALYSIS_RATE / 10});
    this.n = 0;
  }
  process(inputs) {
    const input = inputs[0];
    if (!input || !input.length) return true;
    const len = input[0].length;
    const mono = new Float32Array(len);
    for (const ch of input) for (let i = 0; i < len; i++) mono[i] += ch[i] / input.length;
    while (this.pos < len) {
      const j = Math.floor(this.pos);
      const f = this.pos - j;
      const a = j === 0 ? this.prev : mono[j - 1];
      const b = mono[j];
      this.buf[this.n++] = a + (b - a) * f;
      if (this.n === this.buf.length) {
        let s = 0;
        for (let k = 0; k < this.n; k++) s += this.buf[k] * this.buf[k];
        this.port.postMessage({ block: this.buf, level: Math.sqrt(s / this.n) });
        this.buf = new Float32Array(${ANALYSIS_RATE / 10});
        this.n = 0;
      }
      this.pos += this.ratio;
    }
    this.pos -= len;
    this.prev = mono[len - 1];
    return true;
  }
}
registerProcessor('dt-capture', DtCapture);
`;

export interface Recording {
  id: string;
  /** What was recorded: `<lesson>/<section>/<item>`. */
  key: string;
  at: string;
  rate: number;
  samples: Float32Array;
}

export interface RecorderOptions {
  /** Level 0…1 about ten times a second, for the meter. */
  onLevel?(level: number): void;
  /** Stop on its own after this many seconds. */
  maxSeconds?: number;
  onAutoStop?(): void;
}

export function recorderSupported(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof AudioWorkletNode !== 'undefined';
}

export class Recorder {
  private ctx?: AudioContext;
  private stream?: MediaStream;
  private node?: AudioWorkletNode;
  private blocks: Float32Array[] = [];
  private stopped = false;

  constructor(private readonly opts: RecorderOptions = {}) {}

  /** Ask for the microphone and start capturing. Throws a RecorderError string. */
  async start(): Promise<void> {
    if (!recorderSupported()) throw 'unsupported' satisfies RecorderError;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    } catch (e) {
      throw recorderError(e);
    }
    try {
      this.ctx = new AudioContext();
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
      try {
        await this.ctx.audioWorklet.addModule(url);
      } finally {
        URL.revokeObjectURL(url);
      }
      const src = this.ctx.createMediaStreamSource(this.stream);
      this.node = new AudioWorkletNode(this.ctx, 'dt-capture');
      const max = (this.opts.maxSeconds ?? 30) * 10;
      this.node.port.onmessage = (ev: MessageEvent<{ block: Float32Array; level: number }>) => {
        if (this.stopped) return;
        this.blocks.push(ev.data.block);
        this.opts.onLevel?.(Math.min(1, ev.data.level * 4));
        if (this.blocks.length >= max) this.opts.onAutoStop?.();
      };
      src.connect(this.node);
    } catch {
      this.release();
      throw 'failed' satisfies RecorderError;
    }
  }

  /** Stop and return the samples at 16 kHz mono. */
  stop(): Float32Array {
    this.stopped = true;
    this.release();
    const n = this.blocks.reduce((s, b) => s + b.length, 0);
    const out = new Float32Array(n);
    let o = 0;
    for (const b of this.blocks) { out.set(b, o); o += b.length; }
    this.blocks = [];
    return out;
  }

  private release(): void {
    this.node?.port.close();
    this.node?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.ctx?.close().catch(() => {});
    this.node = undefined;
    this.stream = undefined;
    this.ctx = undefined;
  }
}

/** A playable URL of a recording; the caller revokes it. */
export function recordingUrl(samples: Float32Array, rate = ANALYSIS_RATE): string {
  return URL.createObjectURL(new Blob([encodeWav(samples, rate)], { type: 'audio/wav' }));
}

/** Decode a clip (Opus) and bring it to 16 kHz mono for analysis. */
export async function decodeTo16k(url: string): Promise<Float32Array> {
  const data = await (await fetch(url)).arrayBuffer();
  const ctx = new OfflineAudioContext(1, 1, ANALYSIS_RATE);
  const buf = await ctx.decodeAudioData(data);
  const len = Math.ceil(buf.duration * ANALYSIS_RATE);
  const off = new OfflineAudioContext(1, len, ANALYSIS_RATE);
  const src = off.createBufferSource();
  src.buffer = buf;
  src.connect(off.destination);
  src.start();
  return (await off.startRendering()).getChannelData(0);
}

/** The loudness of the quietest 10% of a recording relative to the loudest: low values mean a noisy room. */
export function noiseRatio(samples: Float32Array): number {
  const blocks: number[] = [];
  for (let i = 0; i + 1600 <= samples.length; i += 1600) blocks.push(rms(samples.subarray(i, i + 1600)));
  if (blocks.length < 3) return 0;
  blocks.sort((a, b) => a - b);
  return blocks[Math.floor(blocks.length * 0.1)] / (blocks[Math.floor(blocks.length * 0.95)] || 1);
}

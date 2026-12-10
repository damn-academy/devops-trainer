import { describe, expect, it } from 'vitest';
import { lastWordBefore, loopJump, stepSpeed, wordAt, type TimedWord } from '../src/engine/audio/clip';
import { ANALYSIS_RATE, downmix, dtwMap, encodeWav, envelope, logMel, resample, rms, voiced } from '../src/engine/audio/dsp';
import { compareReadAloud, modelBoundaries } from '../src/engine/audio/feedback';
import { recorderError } from '../src/engine/audio/recorder';

/** A synthetic utterance: "words" are tones with a harmonic, each word its own pitch, separated by gaps. */
function utterance(stretch: number, pauses: Record<number, number>, words = 6): { samples: Float32Array; timed: TimedWord[] } {
  const parts: number[] = [];
  const timed: TimedWord[] = [];
  const push = (sec: number, f = 0) => {
    const n = Math.round(sec * ANALYSIS_RATE);
    const start = parts.length;
    for (let i = 0; i < n; i++) {
      const t = (start + i) / ANALYSIS_RATE;
      const env = f ? Math.min(1, i / 160, (n - i) / 160) : 0;
      parts.push(f ? env * (0.5 * Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(2 * Math.PI * 2.7 * f * t)) : 0);
    }
  };
  push(0.2);
  for (let w = 0; w < words; w++) {
    const s = parts.length / ANALYSIS_RATE;
    push(0.3 * stretch, 220 + 130 * w);
    timed.push({ w: w === 2 ? `w${w},` : `w${w}`, s, e: parts.length / ANALYSIS_RATE, line: 0 });
    push(pauses[w] ?? 0.05 * stretch);
  }
  push(0.2);
  return { samples: Float32Array.from(parts), timed };
}

describe('signal processing', () => {
  it('downmixes, resamples and measures level', () => {
    expect([...downmix([Float32Array.from([1, 0]), Float32Array.from([0, 1])])]).toEqual([0.5, 0.5]);
    const tone = Float32Array.from({ length: 48000 }, (_, i) => Math.sin((2 * Math.PI * 440 * i) / 48000));
    const out = resample(tone, 48000, ANALYSIS_RATE);
    expect(out.length).toBe(16000);
    expect(rms(out)).toBeGreaterThan(0.6);
    expect(rms(out)).toBeLessThan(0.75);
  });

  it('writes a valid 16-bit WAV header', () => {
    const buf = encodeWav(Float32Array.from([0, 1, -1]), 16000);
    const v = new DataView(buf);
    expect(String.fromCharCode(v.getUint8(0), v.getUint8(1), v.getUint8(2), v.getUint8(3))).toBe('RIFF');
    expect(v.getUint32(24, true)).toBe(16000);
    expect(v.getInt16(46, true)).toBe(0x7fff);
    expect(buf.byteLength).toBe(44 + 6);
  });

  it('finds speech between silences and bridges short gaps', () => {
    const { samples } = utterance(1, { 2: 0.4 });
    const segs = voiced(envelope(samples));
    expect(segs).toHaveLength(2);
    expect(segs[0].s).toBeCloseTo(0.2, 1);
    expect(segs[1].s - segs[0].e).toBeGreaterThan(0.3);
  });

  it('aligns a slower copy of an utterance with time warping', () => {
    const a = logMel(utterance(1, {}).samples);
    const b = logMel(utterance(1.5, {}).samples);
    const map = dtwMap(a, b);
    // The middle of the model maps near the middle of the slower copy.
    const mid = Math.floor(a.length / 2);
    expect(map[mid] / b.length).toBeGreaterThan(0.4);
    expect(map[mid] / b.length).toBeLessThan(0.6);
    for (let i = 1; i < map.length; i++) expect(map[i]).toBeGreaterThanOrEqual(map[i - 1]);
  });
});

describe('rule layer of shadowing feedback', () => {
  const model = utterance(1, { 2: 0.3 });

  it('finds the phrase boundary of the model', () => {
    expect(modelBoundaries(model.timed)).toEqual([2]);
  });

  it('praises pauses at the boundary when the learner keeps the model rhythm', () => {
    const r = compareReadAloud(model.samples, model.timed, utterance(1.05, { 2: 0.32 }).samples);
    expect(r.comments.map((c) => c.kind)).toContain('chunking-ok');
    expect(r.tempo).toBeGreaterThan(0.95);
    expect(r.tempo).toBeLessThan(1.2);
    expect(r.words).toHaveLength(6);
  });

  it('reports slow speech, a pause inside a phrase and a missed boundary', () => {
    const learner = utterance(1.5, { 2: 0.06, 4: 0.5 });
    const r = compareReadAloud(model.samples, model.timed, learner.samples);
    const kinds = r.comments.map((c) => c.kind);
    // The debrief keeps the two most useful remarks; the slow tempo is in the report.
    expect(r.tempo).toBeGreaterThan(1.35);
    expect(r.comments.find((c) => c.kind === 'pause-inside')).toMatchObject({ after: 4, word: 'w4', next: 'w5' });
    expect(r.missed).toEqual([2]);
    expect(kinds).not.toContain('chunking-ok');
  });

  it('says so when the recording is silent', () => {
    const r = compareReadAloud(model.samples, model.timed, new Float32Array(16000));
    expect(r.comments).toEqual([{ kind: 'silent' }]);
  });
});

describe('player helpers', () => {
  const words: TimedWord[] = [{ w: 'a', s: 0.1, e: 0.3, line: 0 }, { w: 'b', s: 0.5, e: 0.8, line: 0 }];
  it('finds the word being spoken', () => {
    expect(wordAt(words, 0.2)).toBe(0);
    expect(wordAt(words, 0.4)).toBe(-1);
    expect(lastWordBefore(words, 0.4)).toBe(0);
    expect(lastWordBefore(words, 0.05)).toBe(-1);
  });
  it('loops between A and B', () => {
    expect(loopJump(1, 2, 2.01)).toBe(1);
    expect(loopJump(1, 2, 1.5)).toBeNull();
    expect(loopJump(1, null, 3)).toBeNull();
    expect(loopJump(1, 1.1, 2)).toBeNull();
  });
  it('steps the speed within the offered list', () => {
    expect(stepSpeed(1, -1)).toBe(0.9);
    expect(stepSpeed(1.25, 1)).toBe(1.25);
    expect(stepSpeed(0.5, -1)).toBe(0.5);
  });
  it('names why the microphone is unavailable', () => {
    expect(recorderError({ name: 'NotAllowedError' })).toBe('denied');
    expect(recorderError({ name: 'NotFoundError' })).toBe('no-device');
    expect(recorderError({ name: 'NotReadableError' })).toBe('busy');
    expect(recorderError(new Error('x'))).toBe('failed');
  });
});

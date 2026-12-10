// The shadowing debrief on real speech: the rendered model phrase of the
// B1 module (shadow-1, with its 400 ms pause after "river,") and recordings
// derived from it, plus another sentence (dict-1) and noise. These are the
// cases the review of 09.12.2026 found wrong: a pause at the right place
// called hesitation, wrong tempo percentages, noise and another phrase
// getting a full debrief.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Sidecar } from '../src/engine/audio/clip';
import { ANALYSIS_RATE, resample } from '../src/engine/audio/dsp';
import { compareReadAloud } from '../src/engine/audio/feedback';
import { commentText, tempoPercent } from '../src/engine/lang/shadowing';

function wav(name: string): Float32Array {
  const b = readFileSync(join(__dirname, 'fixtures/speech', `${name}.wav`));
  const data = b.indexOf('data', 12) + 8;
  const n = (b.length - data) / 2;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = b.readInt16LE(data + i * 2) / 32768;
  return out;
}
const side = (name: string) => JSON.parse(readFileSync(join(__dirname, '../public/media/en-b1/audio', `${name}.json`), 'utf8')) as Sidecar;

const model = wav('shadow-1');
const words = side('shadow-1').words;
const at = (w: string) => words.find((x) => x.w.replace(/[^a-z]/gi, '') === w)!;

/** The model slowed down or sped up: `factor` > 1 is slower (longer). */
const stretch = (x: Float32Array, factor: number) => resample(x, ANALYSIS_RATE, ANALYSIS_RATE * factor);
/** The model with extra silence inserted at a time, in seconds. */
function withPause(x: Float32Array, t: number, sec: number): Float32Array {
  const i = Math.round(t * ANALYSIS_RATE), n = Math.round(sec * ANALYSIS_RATE);
  const out = new Float32Array(x.length + n);
  out.set(x.subarray(0, i), 0);
  out.set(x.subarray(i), i + n);
  return out;
}
/** Low, steady pink-ish noise with no speech in it. */
function noise(sec: number): Float32Array {
  const out = new Float32Array(Math.round(sec * ANALYSIS_RATE));
  let b0 = 0, b1 = 0, b2 = 0, seed = 12345;
  for (let i = 0; i < out.length; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const w = seed / 0x7fffffff - 0.5;
    b0 = 0.997 * b0 + 0.029 * w; b1 = 0.985 * b1 + 0.032 * w; b2 = 0.95 * b2 + 0.048 * w;
    out[i] = (b0 + b1 + b2) * 0.6;
  }
  return out;
}
const kinds = (r: { comments: { kind: string }[] }) => r.comments.map((c) => c.kind);

describe('shadowing on real speech', () => {
  it('the model itself: no remark, and the boundary pause is praised', () => {
    const r = compareReadAloud(model, words, model);
    expect(kinds(r)).toContain('all-clear');
    expect(kinds(r)).toContain('chunking-ok');
  });

  it('a pause right after "river," counts as chunking, not as hesitation', () => {
    const r = compareReadAloud(model, words, withPause(model, (at('river').e + at('when').s) / 2, 0.45));
    expect(r.pauses.find((p) => p.ms > 600)?.kind).toBe('boundary');
    expect(kinds(r)).not.toContain('pause-inside');
    expect(kinds(r)).not.toContain('pause-in-word');
  });

  it('a pause inside "the | river" is placed between those two words', () => {
    const r = compareReadAloud(model, words, withPause(model, (at('the').e + at('river').s) / 2, 0.7));
    const c = r.comments.find((x) => x.kind === 'pause-inside');
    expect(c).toMatchObject({ word: 'the', next: 'river' });
  });

  it('tempo is measured by speed, with the right percentage', () => {
    const slow = compareReadAloud(model, words, stretch(model, 1 / 0.65));
    const c = slow.comments.find((x) => x.kind === 'tempo') as { ratio: number; dir: 'slow' | 'fast' };
    expect(c.dir).toBe('slow');
    expect(Math.abs(tempoPercent(c.ratio, 'slow') - 35)).toBeLessThanOrEqual(6);
    const fast = compareReadAloud(model, words, stretch(model, 1 / 1.5));
    const f = fast.comments.find((x) => x.kind === 'tempo') as { ratio: number; dir: 'slow' | 'fast' };
    expect(f.dir).toBe('fast');
    expect(Math.abs(tempoPercent(f.ratio, 'fast') - 50)).toBeLessThanOrEqual(8);
  });

  it('the debrief starts with what worked and has at most two remarks', () => {
    const r = compareReadAloud(model, words, withPause(stretch(model, 1 / 0.65), 1.0, 0.6));
    expect(['chunking-ok', 'tempo-ok', 'whole', 'all-clear']).toContain(r.comments[0].kind);
    expect(r.comments.length).toBeLessThanOrEqual(3);
  });

  it('noise without speech gets no debrief', () => {
    const r = compareReadAloud(model, words, noise(4));
    expect(r.words).toHaveLength(0);
    expect(['mismatch', 'silent', 'too-short']).toContain(r.comments[0].kind);
  });

  it('another sentence gets no debrief', () => {
    const r = compareReadAloud(model, words, wav('dict-1'));
    expect(r.words).toHaveLength(0);
    expect(kinds(r)).toEqual(['mismatch']);
  });

  it('every comment has Russian and English text', () => {
    const r = compareReadAloud(model, words, stretch(model, 1 / 0.65));
    for (const c of r.comments) {
      const b = commentText(c as Parameters<typeof commentText>[0]);
      expect(b.ru.length).toBeGreaterThan(20);
      expect(b.en.length).toBeGreaterThan(20);
    }
  });
});

// The rule layer of speech feedback for read-aloud tasks (shadowing): it
// needs no model and no network. The learner's recording is aligned to the
// model clip by dynamic time warping over log-mel features; the word timings
// of the model clip are carried through the alignment, which gives every word
// its duration in the learner's speech. Pauses come from voice activity in the
// recording and are judged against the phrase boundaries of the model:
// a pause where the model pauses (a comma, the end of a clause) is chunking,
// a pause inside a phrase or a word is hesitation.
//
// Phoneme scores are not part of this layer: they need the phoneme model of
// the speech service (RESEARCH.md, section 6.3), which comes in phase 1.

import type { TimedWord } from './clip';
import { ANALYSIS_RATE, dtwMap, envelope, HOP_MS, logMel, voiced, type Segment } from './dsp';

export interface WordTiming {
  w: string;
  /** Word duration in the model and in the learner's speech, seconds. */
  model: number;
  learner: number;
  /** Learner duration over model duration, divided by the overall tempo ratio (1 = in proportion). */
  relative: number;
  /** Where the word starts in the learner's recording, seconds. */
  at: number;
}

export interface PauseNote {
  /** Index of the word after which the pause falls (−1: before the first word). */
  after: number;
  /** Seconds in the learner's recording. */
  at: number;
  ms: number;
  /** boundary: where the model pauses too; phrase: between words of one phrase; word: in the middle of a word. */
  kind: 'boundary' | 'phrase' | 'word';
}

export type Comment =
  | { kind: 'silent' }
  | { kind: 'too-short'; ratio: number }
  | { kind: 'tempo'; ratio: number; dir: 'slow' | 'fast' }
  | { kind: 'pause-inside'; after: number; word: string; next: string; ms: number }
  | { kind: 'pause-in-word'; word: string; ms: number }
  | { kind: 'pause-missed'; after: number; word: string }
  | { kind: 'stretched'; word: string; relative: number }
  | { kind: 'rushed'; word: string; relative: number }
  | { kind: 'chunking-ok'; boundaries: number }
  /** Nothing to remark: pace within the band, no pause out of place, no word stretched or swallowed. */
  | { kind: 'all-clear' };

export interface ShadowReport {
  /** Learner speech span over model speech span (> 1: slower than the model). */
  tempo: number;
  wpmModel: number;
  wpmLearner: number;
  words: WordTiming[];
  pauses: PauseNote[];
  /** Model pause positions (word indices) the learner did not pause at. */
  missed: number[];
  comments: Comment[];
}

const span = (segs: Segment[]): Segment | null => (segs.length ? { s: segs[0].s, e: segs[segs.length - 1].e } : null);

/** Word indices after which the model pauses: a gap of 150 ms or more, or punctuation that ends a clause. */
export function modelBoundaries(words: readonly TimedWord[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < words.length - 1; i++) {
    const gap = words[i + 1].s - words[i].e;
    if (gap >= 0.15 || /[,.;:!?]$/.test(words[i].w)) out.push(i);
  }
  return out;
}

/** Thresholds of the rule layer; exported for tests and for the trainer's help panel. */
export const RULES = {
  /** A pause shorter than this is not counted. */
  pauseMs: 180,
  /** Tempo outside this band gets a comment. */
  slow: 1.35,
  fast: 0.75,
  /** A word this much longer or shorter than the rest of the phrase gets a comment. */
  stretched: 1.9,
  rushed: 0.45,
};

/**
 * Compare a learner's recording with the model clip. Both are mono at 16 kHz;
 * `words` are the model clip's word timings in seconds of `model`.
 */
export function compareReadAloud(model: Float32Array, words: readonly TimedWord[], learner: Float32Array): ShadowReport {
  const empty: ShadowReport = { tempo: 0, wpmModel: 0, wpmLearner: 0, words: [], pauses: [], missed: [], comments: [] };
  const mSegs = voiced(envelope(model));
  const lSegs = voiced(envelope(learner));
  const mSpan = span(mSegs) ?? { s: words[0]?.s ?? 0, e: words[words.length - 1]?.e ?? 0 };
  const lSpan = span(lSegs);
  if (!lSpan || lSpan.e - lSpan.s < 0.3) return { ...empty, comments: [{ kind: 'silent' }] };
  const mDur = mSpan.e - mSpan.s, lDur = lSpan.e - lSpan.s;
  const tempo = lDur / mDur;
  const wpmModel = (words.length / mDur) * 60, wpmLearner = (words.length / lDur) * 60;
  if (tempo < 0.4) return { ...empty, tempo, wpmModel, wpmLearner, comments: [{ kind: 'too-short', ratio: tempo }] };

  const cut = (x: Float32Array, sg: Segment) => x.subarray(Math.floor(sg.s * ANALYSIS_RATE), Math.ceil(sg.e * ANALYSIS_RATE));
  const mf = logMel(cut(model, mSpan)), lf = logMel(cut(learner, lSpan));
  const map = dtwMap(mf, lf);
  const frame = (t: number) => Math.max(0, Math.min(map.length - 1, Math.round(((t - mSpan.s) * 1000) / HOP_MS)));
  const toLearner = (t: number) => lSpan.s + (map[frame(t)] * HOP_MS) / 1000;

  const timed: WordTiming[] = words.map((w) => {
    const a = toLearner(w.s), b = Math.max(toLearner(w.e), a);
    const model = Math.max(0.01, w.e - w.s), learner = b - a;
    return { w: w.w, model, learner, relative: learner / model / tempo, at: a };
  });

  // Pauses: gaps between voiced segments of the recording.
  const bounds = new Set(modelBoundaries(words));
  const pauses: PauseNote[] = [];
  for (let i = 1; i < lSegs.length; i++) {
    const s = lSegs[i - 1].e, e = lSegs[i].s, ms = (e - s) * 1000;
    if (ms < RULES.pauseMs) continue;
    const mid = (s + e) / 2;
    // The word whose learner span holds the middle of the pause, or the last one that started before it.
    let after = -1, inside = false;
    for (let k = 0; k < timed.length; k++) {
      const end = timed[k].at + timed[k].learner;
      if (timed[k].at <= mid) after = k;
      if (timed[k].at < s - 0.03 && end > e + 0.03) inside = true;
    }
    const kind: PauseNote['kind'] = inside ? 'word' : bounds.has(after) ? 'boundary' : 'phrase';
    pauses.push({ after, at: s, ms: Math.round(ms), kind });
  }
  const paused = new Set(pauses.filter((p) => p.kind === 'boundary').map((p) => p.after));
  // Only the clear boundaries of the model (a gap of 150 ms or more) count as missed.
  const missed = [...bounds].filter((i) => words[i + 1].s - words[i].e >= 0.15 && !paused.has(i));

  const comments: Comment[] = [];
  if (tempo > RULES.slow) comments.push({ kind: 'tempo', ratio: tempo, dir: 'slow' });
  if (tempo < RULES.fast) comments.push({ kind: 'tempo', ratio: tempo, dir: 'fast' });
  for (const p of pauses) {
    if (p.kind === 'word' && p.after >= 0) comments.push({ kind: 'pause-in-word', word: clean(words[p.after].w), ms: p.ms });
    if (p.kind === 'phrase' && p.after >= 0 && p.after < words.length - 1) comments.push({ kind: 'pause-inside', after: p.after, word: clean(words[p.after].w), next: clean(words[p.after + 1].w), ms: p.ms });
  }
  for (const i of missed) comments.push({ kind: 'pause-missed', after: i, word: clean(words[i].w) });
  for (const w of timed) {
    if (w.model < 0.12) continue; // function words are too short to judge
    if (w.relative > RULES.stretched) comments.push({ kind: 'stretched', word: clean(w.w), relative: w.relative });
    else if (w.relative < RULES.rushed) comments.push({ kind: 'rushed', word: clean(w.w), relative: w.relative });
  }
  const clearBounds = [...bounds].filter((i) => words[i + 1].s - words[i].e >= 0.15);
  if (clearBounds.length && !missed.length && !pauses.some((p) => p.kind !== 'boundary')) comments.unshift({ kind: 'chunking-ok', boundaries: clearBounds.length });
  if (!comments.length) comments.push({ kind: 'all-clear' });
  return { tempo, wpmModel, wpmLearner, words: timed, pauses, missed, comments };
}

const clean = (w: string) => w.replace(/[^\p{L}\p{N}'’-]+/gu, '');

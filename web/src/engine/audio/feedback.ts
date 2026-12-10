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
import { ANALYSIS_RATE, dtwAlign, envelope, HOP_MS, logMel, voiced, type Segment } from './dsp';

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
  /** The recording is not this phrase: noise, another sentence, or far too few or too many syllables. */
  | { kind: 'mismatch' }
  /** Pace within the band: said as the first, encouraging line. */
  | { kind: 'tempo-ok' }
  /** The whole phrase was said: the encouraging first line when nothing else stands out. */
  | { kind: 'whole' }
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
  /** A pause this close to a model boundary (seconds, plus half its length) counts as chunking. */
  boundaryWindow: 0.15,
  /** Alignment cost (see dtwAlign) above which the recording is not the phrase. */
  mismatchCost: 0.75,
  /** Above this alignment cost, a syllable count outside the band below also means: not the phrase. */
  sylCost: 0.4,
  /** Syllable count of the recording against the model's, outside this band: not the phrase. */
  syllables: [0.6, 1.6] as const,
};

/**
 * Syllable nuclei: peaks of the smoothed energy envelope inside speech that
 * rise at least 4 dB above the valleys on both sides and lie 90 ms or more
 * apart. Speech of one phrase gives a similar count whoever says it; steady
 * noise gives almost none.
 */
export function nuclei(env: Float32Array, segs: readonly Segment[]): number {
  const sm = new Float32Array(env.length);
  for (let i = 0; i < env.length; i++) {
    let sum = 0, k = 0;
    for (let j = Math.max(0, i - 2); j <= Math.min(env.length - 1, i + 2); j++) { sum += env[j]; k++; }
    sm[i] = sum / k;
  }
  const inSpeech = (i: number) => segs.some((g) => i * HOP_MS >= g.s * 1000 && i * HOP_MS <= g.e * 1000);
  let count = 0, last = -1e9;
  for (let i = 1; i < sm.length - 1; i++) {
    if (!(sm[i] >= sm[i - 1] && sm[i] > sm[i + 1]) || !inSpeech(i)) continue;
    let l = i, r = i, lo = sm[i], ro = sm[i];
    while (l > 0 && i - l < 25 && sm[l - 1] <= sm[l] + 0.5) { l--; lo = Math.min(lo, sm[l]); }
    while (r < sm.length - 1 && r - i < 25 && sm[r + 1] <= sm[r] + 0.5) { r++; ro = Math.min(ro, sm[r]); }
    if (sm[i] - lo < 4 || sm[i] - ro < 4) continue;
    if ((i - last) * HOP_MS < 90) continue;
    count++; last = i;
  }
  return count;
}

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

  // Is it this phrase at all? Noise and another sentence must not get a debrief.
  const mSyl = nuclei(envelope(model), mSegs), lSyl = nuclei(envelope(learner), lSegs);
  const sylRatio = mSyl ? lSyl / mSyl : 1;
  // Alignment runs on speech only: silences are cut out of both recordings
  // before time warping, because every silence looks like every other one and
  // a pause the learner adds would otherwise be matched to a pause of the
  // model somewhere else in the phrase. Times are carried through the cut.
  const squeeze = (x: Float32Array, segs: readonly Segment[]) => {
    const parts = segs.map((g) => x.subarray(Math.floor(g.s * ANALYSIS_RATE), Math.ceil(g.e * ANALYSIS_RATE)));
    const out = new Float32Array(parts.reduce((n, q) => n + q.length, 0));
    let o = 0;
    for (const q of parts) { out.set(q, o); o += q.length; }
    // Real time ↔ speech-only time.
    const starts: number[] = [];
    let acc = 0;
    for (const g of segs) { starts.push(acc); acc += g.e - g.s; }
    const toSqueezed = (t: number) => {
      for (let k = segs.length - 1; k >= 0; k--) if (t >= segs[k].s) return starts[k] + Math.min(t - segs[k].s, segs[k].e - segs[k].s);
      return 0;
    };
    const toReal = (c: number) => {
      for (let k = segs.length - 1; k >= 0; k--) if (c >= starts[k]) return segs[k].s + Math.min(c - starts[k], segs[k].e - segs[k].s);
      return segs[0]?.s ?? 0;
    };
    return { samples: out, toSqueezed, toReal, length: acc };
  };
  const mSq = squeeze(model, mSegs.length ? mSegs : [mSpan]), lSq = squeeze(learner, lSegs);
  const { map, cost } = dtwAlign(logMel(mSq.samples), logMel(lSq.samples));
  // Syllables decide only together with a middling alignment: tones and other
  // clean signals can give odd syllable counts while matching the model closely.
  const sylOff = sylRatio < RULES.syllables[0] || sylRatio > RULES.syllables[1];
  if (cost > RULES.mismatchCost || (sylOff && cost > RULES.sylCost) || tempo > 2.5) {
    return { ...empty, tempo, wpmModel, wpmLearner, comments: [{ kind: 'mismatch' }] };
  }
  const frameOf = (c: number) => Math.max(0, Math.min(map.length - 1, Math.round((c * 1000) / HOP_MS)));
  const toLearner = (t: number) => lSq.toReal((map[frameOf(mSq.toSqueezed(t))] * HOP_MS) / 1000);
  // The model time that matches a point of the learner's speech-only time (the inverse of the map).
  const toModel = (c: number) => {
    const target = Math.round((c * 1000) / HOP_MS);
    let f = 0;
    while (f < map.length - 1 && map[f] < target) f++;
    return mSq.toReal((f * HOP_MS) / 1000);
  };

  const timed: WordTiming[] = words.map((w) => {
    const a = toLearner(w.s), b = Math.max(toLearner(w.e), a);
    const model = Math.max(0.01, w.e - w.s), learner = b - a;
    return { w: w.w, model, learner, relative: learner / model / tempo, at: a };
  });

  // Pauses: gaps between voiced segments of the recording, placed by where
  // they fall in the model phrase. At a model boundary (within the window)
  // the pause is chunking; near another gap between words it splits a
  // phrase; inside a word it is a pause in the word.
  const bounds = new Set(modelBoundaries(words));
  const pauses: PauseNote[] = [];
  for (let i = 1; i < lSegs.length; i++) {
    const s = lSegs[i - 1].e, e = lSegs[i].s, ms = (e - s) * 1000;
    if (ms < RULES.pauseMs) continue;
    const tm = toModel(lSq.toSqueezed(s));
    const gapMid = (k: number) => (words[k].e + words[k + 1].s) / 2;
    const near = (k: number) => Math.abs(gapMid(k) - tm) <= RULES.boundaryWindow + (words[k + 1].s - words[k].e) / 2;
    const atBoundary = [...bounds].filter(near).sort((x, y) => Math.abs(gapMid(x) - tm) - Math.abs(gapMid(y) - tm))[0];
    if (atBoundary !== undefined) { pauses.push({ after: atBoundary, at: s, ms: Math.round(ms), kind: 'boundary' }); continue; }
    let after = -1, best = Infinity;
    for (let k = 0; k < words.length - 1; k++) { const d = Math.abs(gapMid(k) - tm); if (d < best) { best = d; after = k; } }
    const inWord = words.findIndex((w) => tm > w.s + 0.06 && tm < w.e - 0.06);
    if (inWord >= 0 && best > 0.08) pauses.push({ after: inWord, at: s, ms: Math.round(ms), kind: 'word' });
    else pauses.push({ after, at: s, ms: Math.round(ms), kind: 'phrase' });
  }
  const paused = new Set(pauses.filter((p) => p.kind === 'boundary').map((p) => p.after));
  // Only the clear boundaries of the model (a gap of 150 ms or more) count as missed.
  const missed = [...bounds].filter((i) => words[i + 1].s - words[i].e >= 0.15 && !paused.has(i));

  const comments: Comment[] = [];
  if (tempo > RULES.slow) comments.push({ kind: 'tempo', ratio: tempo, dir: 'slow' });
  else if (tempo < RULES.fast) comments.push({ kind: 'tempo', ratio: tempo, dir: 'fast' });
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
  // The debrief starts with what worked, then at most two remarks, the most useful first.
  const clearBounds = [...bounds].filter((i) => words[i + 1].s - words[i].e >= 0.15);
  const good: Comment[] = [];
  if (clearBounds.length && !missed.length && !pauses.some((p) => p.kind !== 'boundary')) good.push({ kind: 'chunking-ok', boundaries: clearBounds.length });
  if (tempo <= RULES.slow && tempo >= RULES.fast) good.push({ kind: 'tempo-ok' });
  if (!comments.length) return { tempo, wpmModel, wpmLearner, words: timed, pauses, missed, comments: [...good.filter((c) => c.kind === 'chunking-ok'), { kind: 'all-clear' }] };
  const rank = (c: Comment) => ['pause-inside', 'pause-missed', 'pause-in-word', 'tempo', 'stretched', 'rushed'].indexOf(c.kind);
  comments.sort((x, y) => rank(x) - rank(y));
  return { tempo, wpmModel, wpmLearner, words: timed, pauses, missed, comments: [good[0] ?? { kind: 'whole' }, ...comments.slice(0, 2)] };
}

const clean = (w: string) => w.replace(/[^\p{L}\p{N}'’-]+/gu, '');

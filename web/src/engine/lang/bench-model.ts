// Pure parts of the speech benchmark page: word error rate and the summary
// of a run. Tested in tests/lang-grade.test.ts.

import { normalise } from './grade';

/** Words for WER: lowercase, punctuation removed, numbers kept. */
export function werWords(s: string): string[] {
  return normalise(s).replace(/[^\p{L}\p{N}' ]+/gu, ' ').split(/\s+/).filter(Boolean);
}

/** Word error rate: (substitutions + deletions + insertions) / reference words. */
export function wer(reference: string, hypothesis: string): number {
  const r = werWords(reference), hy = werWords(hypothesis);
  if (!r.length) return hy.length ? 1 : 0;
  let prev = Array.from({ length: hy.length + 1 }, (_, j) => j);
  for (let i = 1; i <= r.length; i++) {
    const cur = [i];
    for (let j = 1; j <= hy.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (r[i - 1] === hy[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[hy.length] / r.length;
}

export interface ClipRun {
  clip: string;
  audioSeconds: number;
  ms: number;
  text: string;
  wer: number;
}

export interface BenchRun {
  model: string;
  device: 'webgpu' | 'wasm';
  dtype: string;
  loadMs: number;
  clips: ClipRun[];
  /** JS heap after the run, MB, where the browser reports it. */
  heapMb?: number;
  error?: string;
}

/** Real-time factor (processing time over audio time; below 1 is faster than real time) and mean WER, first clip excluded as warm-up when there are more. */
export function summarise(run: BenchRun): { rtf: number; wer: number; clips: number } {
  const c = run.clips.length > 1 ? run.clips.slice(1) : run.clips;
  const audio = c.reduce((s, x) => s + x.audioSeconds, 0);
  const ms = c.reduce((s, x) => s + x.ms, 0);
  return { rtf: audio ? ms / 1000 / audio : 0, wer: c.length ? c.reduce((s, x) => s + x.wer, 0) / c.length : 0, clips: c.length };
}

// Seeds of checks for the model engines (machine, tm, lambda): the learner's
// id kept in this browser (shared with the code and proof engines), the task
// and the attempt number, so a repeated check of one attempt sees the same
// generated cases and a new attempt sees new ones.

import { attemptSeed, hash32, makeRng, type Rng } from '../code/rng';

const LEARNER_KEY = 'dt.learner.v1';

export function learnerId(): string {
  try {
    let id = localStorage.getItem(LEARNER_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2, 12);
      localStorage.setItem(LEARNER_KEY, id);
    }
    return id;
  } catch {
    return 'anonymous';
  }
}

export function nextSeed(engine: string, task: string): string {
  let n = 1;
  try {
    const k = `dt.${engine}.attempt.${task}`;
    n = Number(localStorage.getItem(k) ?? '0') + 1;
    localStorage.setItem(k, String(n));
  } catch {
    /* private mode: every check is attempt 1 */
  }
  return attemptSeed(learnerId(), task, n);
}

export function rngFor(seed: string, salt: string | number): Rng {
  return makeRng(hash32(`${seed}/${salt}`));
}

export type { Rng };

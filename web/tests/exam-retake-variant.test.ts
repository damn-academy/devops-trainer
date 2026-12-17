// A retake gets another variant of names (engine/quiz/exam.ts retakeSeed):
// every pool of real tasks changes from the last attempt whose seed is kept,
// and the seed goes into the progress log with the result.

import { describe, expect, it } from 'vitest';
import { bi } from '../src/core/i18n';
import type { Exam, ExamTask } from '../src/core/types';
import { pickTasks, retakeSeed } from '../src/engine/quiz/exam';
import { replay } from '../src/core/progress';

const real = (id: string, pool: string): ExamTask => ({ id, pool, weight: 25, kind: 'real', real: { prompt: bi(id, id), concepts: [], goals: [] } }) as unknown as ExamTask;
const exam: Exam = {
  id: 'test.exam',
  block: 'test',
  title: bi('Экзамен', 'Exam'),
  intro: bi('', ''),
  pass: 0.7,
  allowedDocs: [],
  tasks: [real('pg-billing', 'pg'), real('pg-ledger', 'pg'), real('kafka-a', 'kafka'), real('kafka-b', 'kafka'), real('vm-a', 'vm'), real('vm-b', 'vm'), real('vm-c', 'vm'), real('web-a', 'web'), real('web-b', 'web')],
};

describe('retake with another variant of names', () => {
  it('a first attempt takes the fresh seed as it is', () => {
    expect(retakeSeed(exam, [], () => 'abc')).toBe('abc');
    expect(retakeSeed(exam, [{ mode: 'training', seed: 'x' }], () => 'abc')).toBe('abc');
  });

  it('a retake changes every pool of real tasks from the last exam attempt', () => {
    let n = 0;
    const fresh = () => `s${n++}`;
    for (const last of ['a', 'b', 'c', 'retake-7', 'zz']) {
      const seed = retakeSeed(exam, [{ mode: 'exam', seed: 'old' }, { mode: 'exam', seed: last }], fresh);
      const before = new Map(pickTasks(exam, last).map((t) => [t.pool, t.id]));
      for (const t of pickTasks(exam, seed)) expect(t.id, `${last} → ${seed}`).not.toBe(before.get(t.pool));
    }
  });

  it('keeps the seed of an attempt in the progress log', () => {
    const p = replay([{ kind: 'exam.result', exam: 'test.exam', mode: 'exam', score: 0.5, passed: false, seed: 'q1', t: '2026-12-17T00:00:00.000Z' } as never]);
    expect(p.exams['test.exam'][0]).toMatchObject({ seed: 'q1', passed: false });
  });
});

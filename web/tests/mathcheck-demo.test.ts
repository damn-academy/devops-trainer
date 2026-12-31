// The tasks of the mathcheck showcase (blocks/mathcheck-demo): every correct
// form of each answer passes, every wrong answer and near miss fails, known
// mistakes get their explanation, and the block is hidden and complete in
// both languages.

import { describe, expect, it } from 'vitest';
import demo from '../src/blocks/mathcheck-demo';
import { ANTI_TASK, DEMO_TASKS, LOG_TASK } from '../src/blocks/mathcheck-demo/tasks';
import { checkAnswer } from '../src/engine/mathcheck/check';
import type { Bi } from '../src/core/i18n';

describe.each(DEMO_TASKS.map((x) => [x.id, x] as const))('task %s', (_id, task) => {
  it.each(task.right)('accepts %s', async (answer) => {
    const r = await checkAnswer(task.spec, answer);
    expect(r, JSON.stringify(r)).toMatchObject({ pass: true });
  });
  it.each(task.wrong)('rejects %s', async (answer) => {
    const r = await checkAnswer(task.spec, answer);
    expect(r.pass, answer).toBe(false);
    expect(r.taskError, answer).toBeUndefined();
    expect(r.why, answer).toBeDefined();
  });
});

describe('known mistakes', () => {
  it('2·ln x for ln(x²) gets the explanation about negative x', async () => {
    const r = await checkAnswer(LOG_TASK.spec, '2 ln(x)');
    expect(r.mistake).toBe('two-ln');
  });
  it('the product of antiderivatives is recognised', async () => {
    const r = await checkAnswer(ANTI_TASK.spec, 'x^2/2 * e^x + C');
    expect(r.mistake).toBe('no-parts');
  });
});

const both = (b: Bi | undefined) => !!b && !!b.ru && !!b.en;

describe('mathcheck-demo block', () => {
  it('is hidden, has one lesson, and every text is in both languages', () => {
    const block = demo.blocks?.[0];
    expect(block?.id).toBe('mathcheck-demo');
    expect(block?.hidden).toBe(true);
    const lesson = demo.lessons?.[0];
    expect(lesson?.block).toBe('mathcheck-demo');
    expect(both(lesson?.title)).toBe(true);
    for (const s of lesson?.sections ?? []) {
      if (s.kind === 'text') expect(both(s.body), s.id).toBe(true);
      if (s.kind === 'widget') expect(['mathcheck', 'formula'], s.id).toContain(s.widget);
      if (s.kind === 'widget' && s.widget === 'mathcheck') expect(both((s.props as { prompt: Bi }).prompt), s.id).toBe(true);
    }
    expect(lesson?.sections.some((s) => s.kind === 'text' && s.role === 'howto')).toBe(true);
    expect(lesson?.sections.some((s) => s.kind === 'quiz')).toBe(true);
  });
});

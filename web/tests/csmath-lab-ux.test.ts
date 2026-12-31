// The lab «Когда заполнится хранилище» (csmath.m00.lab-growth) after the
// beginner UX round of 31.12.2026 (foundations/math/reviews/ux-2026-12-31.ru.md,
// findings 8, 9, 14, 15 and 22): starters that run and print, a formula starter
// with math.log, a lesson text that derives the formula, check notes in both
// languages, an endless loop reported in seconds, and the code engine's
// explanations of the errors a beginner meets here.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LAB_LESSON } from '../src/blocks/csmath/m00/practice';
import { LAB_FORMULA_BEGINNER, LAB_FORMULA_EXPERIENCED, LAB_LOOP_BEGINNER, LAB_LOOP_EXPERIENCED } from '../src/blocks/csmath/m00/tasks';
import { starters, taskOf } from '../src/blocks/csmath/shared';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';

const LAB = [LAB_LOOP_BEGINNER, LAB_LOOP_EXPERIENCED, LAB_FORMULA_BEGINNER, LAB_FORMULA_EXPERIENCED];
const lesson = () => LAB_LESSON;
const texts = () => lesson().sections.flatMap((s) => ('body' in s && s.body ? [s.body.ru, s.body.en] : []));

describe('lab starters and text', () => {
  it('every starter ends with a print call of its function, so «Запустить» never prints nothing', () => {
    for (const t of LAB) for (const st of starters(t)) expect(st.trimEnd(), t.id).toMatch(/\nprint\(months_(to_fill|formula)\(1\.2, 10, 0\.08\)\)$/);
  });

  it('the formula starter imports math and names math.log, never a bare log', () => {
    for (const st of starters(LAB_FORMULA_BEGINNER)) {
      expect(st).toMatch(/^import math/);
      expect(st).toContain('math.log(');
      expect(st).not.toMatch(/(^|[^.\w])log\(/m);
    }
  });

  it('starter lines are short enough for a phone screen', () => {
    for (const t of LAB) for (const st of starters(t)) for (const line of st.split('\n')) expect(line.length, `${t.id}: ${line}`).toBeLessThanOrEqual(38);
  });

  it('the lesson derives the formula through the logarithm of a power and ties ln to math.log', () => {
    const f = lesson().sections.find((s) => s.id === 'formula')!;
    const body = 'body' in f && f.body ? f.body : { ru: '', en: '' };
    expect(body.ru).toContain('\\ln(a^n) = n \\ln a');
    expect(body.ru).toContain('`math.log`');
    expect(body.ru).toContain('`import math`');
    expect(body.en).toContain('\\ln(a^n) = n \\ln a');
    expect(lesson().math).toBe(true);
  });

  it('the lab text names lessons by title, not by internal numbers', () => {
    for (const s of texts()) expect(s).not.toMatch(/(урок|lesson) 0\.\d/i);
  });
});

describe('lab check on real Python', () => {
  let R: NodeRunner;
  beforeAll(async () => {
    R = createNodeRunner();
    await R.adapter('python');
  }, 60_000);
  afterAll(async () => {
    await R.close();
  });

  it('a wrong answer is explained in both languages by the lab checker', async () => {
    const r = await R.check(taskOf(LAB_LOOP_BEGINNER)!, LAB_LOOP_BEGINNER.fail![2], 'lab-seed');
    const c = r.tests[0].cases.find((x) => !x.pass)!;
    expect(c.say?.ru).toMatch(/^Эталон насчитал месяцев: \d+, а функция вернула \d+\.$/);
    expect(c.say?.en).toMatch(/^The reference counted \d+ months, but the function returned \d+\.$/);
    expect(c.note).toBeUndefined();
  }, 60_000);

  it('an endless loop ends the check after one call limit, not after 40 seconds', async () => {
    const t0 = Date.now();
    const r = await R.check(taskOf(LAB_LOOP_BEGINNER)!, LAB_LOOP_BEGINNER.fail![0], 'lab-seed');
    expect(Date.now() - t0).toBeLessThan(10_000);
    expect(r.pass).toBe(false);
    expect(r.timedOut).toBe(true);
    expect(r.tests[0].cases.some((c) => c.error?.type === 'TimeLimit')).toBe(true);
  }, 60_000);
});

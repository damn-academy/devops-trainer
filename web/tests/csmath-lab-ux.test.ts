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
import { setLang } from '../src/core/i18n';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';
import { explain } from '../src/engine/code/errors';
import { ruleLine } from '../src/engine/code/report-view';
import { ellipsisLine, onlyDefines } from '../src/engine/code/widget';

const FORMULA_BARE_LOG = 'import math\n\ndef months_formula(used, total, rate):\n    x = log(total / used) / log(1 + rate)\n    return math.ceil(x)\n\nprint(months_formula(1.2, 10, 0.08))\n';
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
      expect(st).toContain('# math.log');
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

describe('code engine explanations met in the lab', () => {
  it('a name of the math module used without the module says to write math.name and import math', () => {
    const e = explain({ type: 'NameError', message: "name 'log' is not defined", name: 'log', line: 6 }, 'python');
    expect(e.ru).toContain('`math.log`');
    expect(e.ru).toContain('`import math`');
    expect(e.en).toContain('`math.log`');
    const ln = explain({ type: 'NameError', message: "name 'ln' is not defined", name: 'ln', line: 6 }, 'python');
    expect(ln.ru).toContain('`math.log(...)` вместо `ln(...)`');
    // Any other unknown name keeps the general explanation.
    expect(explain({ type: 'NameError', message: "name 'totl' is not defined", name: 'totl', line: 2 }, 'python').ru).toContain('опечатка');
  });

  it('a fraction written with a comma is explained as a decimal comma, not as a missing colon', () => {
    const e = explain({ type: 'SyntaxError', message: 'leading zeros in decimal integer literals are not permitted; use an 0o prefix for octal integers', line: 10 }, 'python');
    expect(e.ru).toContain('`0.08`, а не `0,08`');
    expect(e.ru).not.toContain('двоеточ');
    expect(e.en).toContain('`0.08`, not `0,08`');
    const args = explain({ type: 'TypeError', message: 'months_to_fill() takes 3 positional arguments but 5 were given', line: 10 }, 'python');
    expect(args.ru).toContain('ждёт 3, а получила 5');
    expect(args.ru).toContain('`1.2`, а не `1,2`');
  });

  it('the ... gap of a starter is named as a gap to fill in', () => {
    const e = explain({ type: 'TypeError', message: "unsupported operand type(s) for /: 'ellipsis' and 'ellipsis'", line: 8 }, 'python');
    expect(e.ru).toContain('многоточие `...`');
    // The run panel points at the gap, not at the line where Python used its value.
    expect(ellipsisLine(starters(LAB_LOOP_BEGINNER)[0])).toBe(6);
    expect(ellipsisLine(starters(LAB_FORMULA_BEGINNER)[0])).toBe(7);
    expect(ellipsisLine('x = 1  # ...\n')).toBeNull();
  });

  it('a structure rule reads as a whole sentence that cannot be taken for its opposite', () => {
    setLang('ru');
    expect(ruleLine({ rule: 'loop in months_formula', must: false, holds: false })).toBe('Цикла в коде нет (в функции `months_formula`), так и нужно.');
    expect(ruleLine({ rule: 'recursion in months_formula', must: false, holds: false })).toBe('Функция не вызывает саму себя (в функции `months_formula`), так и нужно.');
    expect(ruleLine({ rule: 'loop in months_formula', must: false, holds: true })).toBe('В коде есть цикл (в функции `months_formula`), а здесь это запрещено');
    expect(ruleLine({ rule: 'call:sorted', must: true, holds: false })).toBe('Не выполнено требование: вызывается `sorted`.');
    setLang('en');
    expect(ruleLine({ rule: 'loop in months_formula', must: false, holds: false })).toBe('The code has no loop (in the function `months_formula`), as required.');
    setLang('ru');
  });

  it('a run of a program that only defines a function names the missing call', () => {
    expect(onlyDefines('import math\n\ndef months_formula(used, total, rate):\n    return 0\n')).toBe('months_formula');
    expect(onlyDefines('def f(x):\n    return x\n\nprint(f(1))\n')).toBeNull();
    expect(onlyDefines('x = 1\n')).toBeNull();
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

  it('the errors of the lab come from real Python with the messages the explanations expect', async () => {
    const comma = await R.run({ lang: 'python', src: LAB_LOOP_BEGINNER.pass![0] + 'print(months_to_fill(1,2, 10, 0,08))\n' });
    expect(comma.error?.type).toBe('SyntaxError');
    expect(explain(comma.error!, 'python').ru).toContain('через запятую');
    const comma2 = await R.run({ lang: 'python', src: LAB_LOOP_BEGINNER.pass![0] + 'print(months_to_fill(1,2, 10, 0,5))\n' });
    expect(explain(comma2.error!, 'python').ru).toContain('ждёт 3, а получила 5');
    const bare = await R.run({ lang: 'python', src: FORMULA_BARE_LOG });
    expect(bare.error?.type).toBe('NameError');
    expect(explain(bare.error!, 'python').ru).toContain('`math.log`');
    for (const st of starters(LAB_FORMULA_BEGINNER)) {
      const r = await R.run({ lang: 'python', src: st });
      expect(explain(r.error!, 'python').ru).toContain('многоточие');
    }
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

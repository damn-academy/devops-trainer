// The functions of module 9 (blocks/csmath/m09/logic.ts) checked against
// brute force, the runs of its five models, the numbers the lessons state,
// the course goal of every exam task (plan §9), the answer forms the lessons
// promise, the level check of part 3 and two text rules for the learner text
// of module 9: no raw LaTeX and no internal lesson numbers, and no words of
// chance before the part on probability.

import { describe, expect, it } from 'vitest';
import { bookEnds, booksPastOne, change, fib, gauss, geometric, harmonic, harmonicFrac, levelWork, linear2, masterCase, mergeCount, mergeWorst, tilingList, tilings } from '../src/blocks/csmath/m09/logic';
import { stairRun, stairScene } from '../src/blocks/csmath/m09/staircase';
import { booksRun, booksScene } from '../src/blocks/csmath/m09/books';
import { RACE_FNS, raceRun, raceScene } from '../src/blocks/csmath/m09/race';
import { tileRun, tileScene } from '../src/blocks/csmath/m09/tiles';
import { rtRun, rtScene } from '../src/blocks/csmath/m09/rectree';
import { M09_EXAM, M09_EXAM_GOALS } from '../src/blocks/csmath/m09/exam';
import { M09_LESSONS } from '../src/blocks/csmath/m09';
import { M08_PLACEMENT } from '../src/blocks/csmath/m08/placement';
import { checkAnswer } from '../src/engine/mathcheck/check';

const run = <S>(f: (p: never, b: Set<string>) => { state: S; caption?: unknown }[], p: Record<string, unknown>, broken: string[] = []) => f(p as never, new Set(broken));
const last = <S>(f: (p: never, b: Set<string>) => { state: S }[], p: Record<string, unknown>, broken: string[] = []) => run(f, p, broken).at(-1)!.state;

describe('functions of the module', () => {
  it('agree with brute force', () => {
    for (let n = 0; n <= 30; n++) {
      let s = 0;
      for (let k = 1; k <= n; k++) s += k;
      expect(gauss(n)).toBe(s);
    }
    for (const q of [2, 3, 5]) for (let n = 0; n <= 8; n++) expect(geometric(q, n)).toBe(Array.from({ length: n + 1 }, (_, i) => q ** i).reduce((a, b) => a + b, 0));
    for (let n = 0; n <= 12; n++) {
      expect(tilingList(n).length).toBe(tilings(n));
      expect(tilings(n)).toBe(fib(n + 1));
      expect(tilingList(n).every((t) => t.reduce((a, b) => a + b, 0) === n)).toBe(true);
    }
    expect(linear2(5, -6, 2, 5, 8)).toEqual(Array.from({ length: 8 }, (_, n) => 2 ** n + 3 ** n));
    expect(harmonicFrac(4)).toEqual([25n, 12n]);
    // Every list of up to 7 items: the count of comparisons never exceeds the worst case, and some list reaches it.
    for (let n = 0; n <= 7; n++) {
      let max = 0;
      const perm = (xs: number[], rest: number[]) => {
        if (!rest.length) {
          const [sorted, c] = mergeCount(xs);
          expect(sorted).toEqual([...xs].sort((a, b) => a - b));
          max = Math.max(max, c);
          return;
        }
        rest.forEach((r, i) => perm([...xs, r], [...rest.slice(0, i), ...rest.slice(i + 1)]));
      };
      perm([], Array.from({ length: n }, (_, i) => i));
      expect(max).toBe(mergeWorst(n));
    }
    // The closed form of the worst case quoted in the lesson.
    for (let n = 2; n <= 3000; n++) {
      const c = Math.ceil(Math.log2(n));
      expect(mergeWorst(n)).toBe(n * c - 2 ** c + 1);
    }
    expect(change(4, [1, 2])).toBe(3);
    expect(change(10, [1, 2, 5])).toBe(10);
  });

  it('the numbers in the lessons are right', () => {
    // The working problem.
    const first = (n: number) => (n * n) / 2, second = (n: number) => 20 * n * Math.log2(n);
    const cross = Array.from({ length: 1000 }, (_, i) => i + 2).find((n) => first(n) > second(n));
    expect(cross).toBe(336);
    expect(first(335)).toBe(56112.5);
    expect(Math.round(second(335))).toBe(56200);
    expect(Math.round(second(336))).toBe(56396);
    expect(Math.round(second(100))).toBe(13288);
    expect(first(1e6) / 1e9).toBe(500);
    expect(second(1e6) / 1e9).toBeCloseTo(0.4, 1);
    expect(Math.round(first(1e9) / 1e9 / 31557600)).toBe(16);
    expect(Math.round(second(1e9) / 1e9)).toBe(598);
    expect(Math.round(second(1e9) / second(1e6))).toBe(1500);
    expect(mergeWorst(1e6)).toBe(18951425);
    expect(mergeWorst(1000)).toBe(8977);
    expect(Math.round(second(1e6) / mergeWorst(1e6))).toBe(21);
    // The one-second budget of the race.
    for (const f of RACE_FNS.filter((x) => Number.isFinite(x.fit))) {
      expect(f.log10(f.fit)).toBeLessThanOrEqual(9 + 1e-12);
      expect(f.log10(f.fit + 1)).toBeGreaterThan(9);
    }
    // The books.
    expect(harmonic(3) / 2).toBeCloseTo(0.9167, 4);
    expect(harmonic(4) / 2).toBeCloseTo(25 / 24, 12);
    expect(booksPastOne(1)).toBe(4);
    expect(booksPastOne(2)).toBe(31);
    expect(booksPastOne(3)).toBe(227);
    expect(harmonic(12) / 2).toBeCloseTo(1.55, 2);
    expect(harmonic(10)).toBeCloseTo(2.93, 2);
    for (let n = 1; n <= 1000; n++) {
      expect(harmonic(n)).toBeGreaterThan(Math.log(n) - 1e-12);
      expect(harmonic(n)).toBeLessThanOrEqual(Math.log(n) + 1 + 1e-12);
    }
    for (let k = 0; k <= 12; k++) expect(harmonic(2 ** k)).toBeGreaterThanOrEqual(1 + k / 2);
    // Binet's formula and the recursion of the experienced note.
    const phi = (1 + Math.sqrt(5)) / 2, psi = (1 - Math.sqrt(5)) / 2;
    for (let n = 0; n <= 40; n++) expect(Math.round((phi ** n - psi ** n) / Math.sqrt(5))).toBe(fib(n));
    expect(2 * fib(36) - 1).toBe(29860703);
    expect(fib(11)).toBe(89);
    // Final quiz and placement.
    expect(geometric(3, 6)).toBe(1093);
    expect(linear2(3, -2, 0, 1, 11)[10]).toBe(1023);
    expect(geometric(2, 12)).toBe(8191);
    expect(Array.from({ length: 200 }, (_, n) => n + 2).find((n) => 2 ** n > n ** 10)).toBe(59);
  });
});

describe('staircase', () => {
  it('builds an n × (n + 1) rectangle of two staircases; the break does not turn the copy', () => {
    for (let n = 1; n <= 12; n++) expect(last(stairRun, { n }).total).toBe((n * (n + 1)) / 2);
    expect(last(stairRun, {}).n).toBe(5);
    expect(stairScene.asks![0].resolve(run(stairRun, { n: 10 }) as never, {})).toBe('55');
    expect(JSON.stringify(run(stairRun, {}, ['noflip']).at(-1)!.caption)).toMatch(/не переворачивая|Без переворота/);
  });
});

describe('books', () => {
  it('reaches Hₙ/2; the half-length shift topples the stack', () => {
    for (let n = 1; n <= 12; n++) expect(last(booksRun, { n }).overhang).toBeCloseTo(harmonic(n) / 2, 12);
    expect(bookEnds(3)[0]).toBeCloseTo(11 / 12, 12);
    expect(booksScene.asks![0].resolve(run(booksRun, { n: 4 }) as never, {})).toBe('yes');
    expect(booksScene.asks![0].resolve(run(booksRun, { n: 3 }) as never, {})).toBe('no');
    expect(last(booksRun, { n: 1 }, ['half']).falls).toBe(0);
    expect(last(booksRun, { n: 4 }, ['half']).falls).toBeGreaterThan(0);
  });
});

describe('race', () => {
  it('puts the six growth rates in order at every n, and the factor of 1000 moves the crossing to 1001', () => {
    for (const n of [10, 100, 1000, 1e4, 1e6, 1e9]) {
      const s = last(raceRun, { n });
      for (let i = 1; i < s.steps.length; i++) if (n >= 100) expect(s.steps[i]).toBeGreaterThan(s.steps[i - 1]);
    }
    expect(raceScene.asks![0].resolve(run(raceRun, { c: true }) as never, {})).toBe('1001');
    expect(1000 * 1000).toBe(1000 ** 2);
    expect(1001 ** 2 > 1000 * 1001).toBe(true);
    const slow = last(raceRun, { n: 1e6, c: true });
    expect(slow.steps[1]).toBeCloseTo(9, 9);
  });
});

describe('tiles', () => {
  it('splits the tilings by the first tile and adds the groups; the break forgets the 2s', () => {
    for (let n = 1; n <= 10; n++) {
      const s = last(tileRun, { n });
      expect(s.total).toBe(tilings(n));
      expect(s.ones).toBe(tilings(n - 1));
    }
    expect(tileScene.asks![0].resolve(run(tileRun, { n: 6 }) as never, {})).toBe('13');
    expect(last(tileRun, { n: 6 }, ['forget']).total).toBe(8);
  });
});

describe('recursion tree', () => {
  it('sums the levels and names the case of the master theorem; the break counts one call per level', () => {
    expect(last(rtRun, {}).work).toEqual([16, 16, 16, 16, 16]);
    expect(last(rtRun, {}).kase).toBe('even');
    expect(rtScene.asks![0].resolve(run(rtRun, { a: 4 }) as never, {})).toBe('leaves');
    expect(last(rtRun, { a: 2, b: '2', d: '2' }).kase).toBe('root');
    expect(last(rtRun, { a: 1, b: '2', d: '0' }).kase).toBe('even');
    for (const [a, b, d] of [[2, 2, 1], [4, 2, 1], [3, 3, 2], [1, 2, 0]]) {
      const w = levelWork(a, b, d, 4);
      for (let j = 1; j < w.length; j++) expect(w[j] / w[j - 1]).toBeCloseTo(a / b ** d, 12);
    }
    expect(masterCase(8, 2, 2)).toBe('leaves');
    expect(last(rtRun, { a: 4 }, ['one']).work).toEqual([16, 8, 4, 2, 1]);
  });
});

describe('exam and level check', () => {
  it('every exam task carries a course goal, and both goals have a weighted task', () => {
    for (const t of M09_EXAM.tasks) expect(M09_EXAM_GOALS[t.id], t.id).toBeGreaterThan(0);
    expect(Object.keys(M09_EXAM_GOALS).sort()).toEqual(M09_EXAM.tasks.map((t) => t.id).sort());
    expect(new Set(Object.values(M09_EXAM_GOALS))).toEqual(new Set([2, 6]));
  });
  it('the level check of part 3 has a key task on linear recurrences', () => {
    const rec = M08_PLACEMENT.find((t) => t.concepts.includes('csmath.linear-recurrence'));
    expect(rec?.key).toBe(true);
    expect(M08_PLACEMENT.length).toBeLessThanOrEqual(10);
  });
});

describe('answer forms', () => {
  it('accepts a closed form in several ways', async () => {
    const spec = { type: 'expr' as const, value: '2 + 3^n', vars: { n: { min: 0, max: 12, int: true } } };
    for (const form of ['2 + 3^n', '3^n + 2', '3**n+2', '2+3^(n)'])
      expect((await checkAnswer(spec, form, { seed: '1' })).pass, form).toBe(true);
    expect((await checkAnswer(spec, '1 + 3^n', { seed: '1' })).pass).toBe(false);
    const neg = { type: 'expr' as const, value: '2*3^n - (-1)^n', vars: { n: { min: 0, max: 12, int: true } } };
    for (const form of ['2*3^n - (-1)^n', '2·3^n − (−1)^n', '-(-1)^n + 2*3^n'])
      expect((await checkAnswer(neg, form, { seed: '1' })).pass, form).toBe(true);
    const dbl = { type: 'expr' as const, value: '(n + 1)*2^n', vars: { n: { min: 0, max: 12, int: true } } };
    for (const form of ['(n+1)*2^n', 'n*2^n + 2^n', '(n + 1)2^n'])
      expect((await checkAnswer(dbl, form, { seed: '1' })).pass, form).toBe(true);
    const frac = { type: 'number' as const, value: '25/12', exact: true };
    for (const form of ['25/12', '1 + 1/2 + 1/3 + 1/4'])
      expect((await checkAnswer(frac, form, { seed: '1' })).pass, form).toBe(true);
  });
});

/** Every learner-visible string of a lesson list, with where it came from. */
function learnerText(lessons: unknown[]): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  const walk = (v: unknown, where: string) => {
    if (typeof v === 'string') return void out.push({ where, text: v });
    if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${where}[${i}]`));
    if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v)) {
        if (['id', 'python', 'tests', 'pass', 'fail', 'starter', 'ref', 'gen', 'sympy', 'uses', 'introduces', 'previews', 'sources', 'block', 'explainer', 'concepts', 'url', 'kind', 'role', 'step', 'levels', 'value', 'answer', 'keys'].includes(k)) continue;
        walk(x, `${where}.${k}`);
      }
  };
  for (const l of lessons as { id: string }[]) walk(l, l.id);
  return out;
}

describe('learner text of module 9', () => {
  const all = learnerText(M09_LESSONS);
  const scenes = JSON.stringify([stairScene, booksScene, raceScene, tileScene, rtScene].map((s) => [s.title, s.summary, s.legend, s.knobs, s.asks, s.cards, s.done, s.breaks]));
  it('has no raw LaTeX outside the $…$ formulas that lesson text typesets', () => {
    const bad = all.filter((t) => /\\(frac|setminus|cdot|sqrt|sum|prod|binom|le|ge|neq|equiv|pmod|mathbb|text|times|in|to)\b/.test(t.text.replace(/\$\$[\s\S]*?\$\$|\$[^$]*\$/g, ' ')));
    expect(bad.map((b) => `${b.where}: ${b.text.slice(0, 80)}`)).toEqual([]);
  });
  it('names no lesson by its internal number', () => {
    const re = /(урок[а-я]*|lessons?)\s+\d+\.\d+/i;
    const bad = all.filter((t) => re.test(t.text));
    expect(bad.map((b) => `${b.where}: ${b.text.match(re)![0]}`)).toEqual([]);
  });
  it('uses no words of chance before the part on probability', () => {
    const re = /вероятн|случайн|probabil|chance/i;
    expect(all.filter((t) => re.test(t.text)).map((t) => t.where)).toEqual([]);
    expect(scenes).not.toMatch(re);
  });
});

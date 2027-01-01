// The counting functions of module 8 (blocks/csmath/m08/logic.ts), the runs
// of its five models, the facts the lessons state, the course goal of every
// exam task (plan §9), the answer forms the lessons promise, and two text
// rules for the learner text of modules 5–8: no raw LaTeX and no internal
// lesson numbers.

import { describe, expect, it } from 'vitest';
import { arrangements, binom, combinations, derangements, distributions, galtonCounts, orderings, passwords, starsBars, starsBarsAtLeast, surjections, treeLeaves } from '../src/blocks/csmath/m08/logic';
import { treeRun } from '../src/blocks/csmath/m08/tree';
import { seatRun } from '../src/blocks/csmath/m08/seating';
import { galtonRun } from '../src/blocks/csmath/m08/galton';
import { boxCounts, starsParams, starsRun, starsScene } from '../src/blocks/csmath/m08/stars';
import { timesCounted, vennRun, vennSizes, vennScene } from '../src/blocks/csmath/m08/venn';
import { M08_EXAM, M08_EXAM_GOALS } from '../src/blocks/csmath/m08/exam';
import { M05_LESSONS } from '../src/blocks/csmath/m05';
import { M06_LESSONS } from '../src/blocks/csmath/m06';
import { M07_LESSONS } from '../src/blocks/csmath/m07';
import { M08_LESSONS } from '../src/blocks/csmath/m08';
import { checkAnswer } from '../src/engine/mathcheck/check';

const run = <S>(f: (p: never, b: Set<string>) => { state: S; caption?: unknown }[], p: Record<string, unknown>, broken: string[] = []) => f(p as never, new Set(broken));
const last = <S>(f: (p: never, b: Set<string>) => { state: S }[], p: Record<string, unknown>, broken: string[] = []) => run(f, p, broken).at(-1)!.state;

describe('counting functions', () => {
  it('agree with brute force on small cases', () => {
    for (let n = 0; n <= 8; n++)
      for (let k = 0; k <= n; k++) {
        expect(combinations(n, k).length).toBe(binom(n, k));
        expect(orderings(n, k).length).toBe(arrangements(n, k));
      }
    for (let n = 0; n <= 7; n++) for (let k = 1; k <= 4; k++) expect(distributions(n, k).length).toBe(starsBars(n, k));
    for (let n = 1; n <= 7; n++) {
      const perms = orderings(n, n);
      expect(perms.filter((p) => p.every((v, i) => v !== i)).length).toBe(derangements(n));
    }
    for (let n = 1; n <= 7; n++) {
      let onto = 0;
      for (let code = 0; code < 3 ** n; code++) {
        const seen = new Set<number>();
        let c = code;
        for (let i = 0; i < n; i++) { seen.add(c % 3); c = Math.floor(c / 3); }
        if (seen.size === 3) onto++;
      }
      expect(surjections(n, 3)).toBe(onto);
    }
    // Passwords over a small alphabet: 2 letters, 1 digit, 1 sign.
    for (let L = 1; L <= 6; L++) {
      let fit = 0;
      for (let code = 0; code < 4 ** L; code++) {
        let c = code, d = false, s = false;
        for (let i = 0; i < L; i++) { const x = c % 4; if (x === 2) d = true; if (x === 3) s = true; c = Math.floor(c / 4); }
        if (d && s) fit++;
      }
      expect(passwords(L, 2, 1, 1)).toBe(BigInt(fit));
    }
    expect(starsBarsAtLeast(9, 3, 1)).toBe(28);
    expect(galtonCounts(5)[5]).toEqual([1, 5, 10, 10, 5, 1]);
  });

  it('the numbers in the lessons are right', () => {
    expect(94n ** 10n).toBe(53861511409489970176n);
    expect(94n ** 10n - 84n ** 10n).toBe(36371388532891878400n);
    expect(passwords(10)).toBe(35676644272972595200n);
    const year = 365.25 * 24 * 3600 * 1e10;
    expect(Math.round(Number(94n ** 10n) / year)).toBe(171);
    expect(Math.round(Number(passwords(10)) / year)).toBe(113);
    expect(100n * 94n ** 9n > 94n ** 10n).toBe(true);
    expect(10 ** 4 + 10 ** 6).toBe(1010000);
    expect(arrangements(10, 3)).toBe(720);
    expect(binom(10, 3)).toBe(120);
    expect(binom(8, 2)).toBe(28);
    expect(arrangements(12, 4) / 24).toBe(495);
    expect(binom(5, 2) * 8).toBe(80);
    expect(binom(7, 2)).toBe(21);
    expect(binom(9, 3)).toBe(84);
    expect(binom(12, 2)).toBe(66);
    expect(binom(13, 3)).toBe(286);
    expect(3 ** 5).toBe(243);
    expect(derangements(4)).toBe(9);
    expect(binom(7, 4)).toBe(35);
    expect(10 ** 4 - 9 ** 4).toBe(3439);
    expect(26 ** 3 - 20 ** 3).toBe(9576);
    expect(1023 > 945).toBe(true);
    expect([90, 91, 92, 93, 94, 95, 96, 97, 98, 99].reduce((a, b) => a + b, 0)).toBe(945);
    expect(25 > 2 * 12).toBe(true);
    // The Venn model of the lesson: numbers 1…30 and the divisors 2, 3, 5.
    expect(15 + 10 + 6 - 5 - 3 - 2 + 1).toBe(22);
  });
});

describe('choice tree', () => {
  it('counts the product with equal branches and fewer leaves when the choice depends on the past', () => {
    expect(last(treeRun, {}).leaves).toBe(12);
    expect(last(treeRun, { dep: true }).leaves).toBe(10);
    for (const n1 of [1, 2, 3, 4]) {
      expect(last(treeRun, { n1, dep: true, k: '2' }).leaves).toBe((n1 * (n1 + 1)) / 2);
      expect(treeLeaves([n1, n1, n1], true)).toBe(binom(n1 + 2, 3));
    }
    const broken = last(treeRun, { dep: true }, ['product']);
    expect(broken.product).toBe(27);
    expect(broken.leaves).not.toBe(broken.product);
  });
});

describe('seating', () => {
  it('lays out n·(n − 1)·… seatings and glues them into C(n, k) stacks; the break glues by k', () => {
    for (let n = 2; n <= 6; n++)
      for (let k = 1; k <= Math.min(n, 4); k++) {
        const s = last(seatRun, { n, k, unordered: true });
        expect(s.seatings).toBe(arrangements(n, k));
        expect(s.committees).toBe(binom(n, k));
      }
    expect(last(seatRun, {}).seatings).toBe(12);
    expect(last(seatRun, { unordered: true }).committees).toBe(6);
    expect(last(seatRun, { n: 5, k: 3, unordered: true }, ['byk']).committees).toBe(20);
  });
  it('the opening run does not show the stack count the question asks about', () => {
    expect(run(seatRun, {}).some((f) => (f.state as { stacks: boolean }).stacks)).toBe(false);
  });
});

describe('Galton board', () => {
  it('writes Pascal’s triangle and C(rows, cell) paths; the break writes sums of three', () => {
    const s = last(galtonRun, { rows: 6, cell: 2 });
    for (let r = 0; r <= 6; r++) expect(s.counts[r]).toEqual(Array.from({ length: r + 1 }, (_, k) => binom(r, k)));
    expect(s.counts[6][2]).toBe(15);
    const opening = last(galtonRun, {});
    expect(opening.counts[4]).toEqual([1, 4, 6, 4, 1]);
    expect(opening.counts.length).toBe(5);
    const b = last(galtonRun, { rows: 3 }, ['straight']);
    expect(b.counts[2]).toEqual([1, 2, 3, 2, 1]);
  });
  it('speaks of paths, not of chance', () => {
    const text = JSON.stringify(run(galtonRun, { rows: 5 }));
    expect(text).not.toMatch(/вероятн|случайн|probabil|random|chance/i);
  });
});

describe('stars and bars', () => {
  it('signs every arrangement with box counts and counts C(n + k − 1, k − 1); distinct bars multiply by (k − 1)!', () => {
    expect(starsParams({ bars: starsScene.knobs.find((k) => k.id === 'bars')!.default }).bars).toEqual([2, 4]);
    expect(boxCounts(5, 3, [2, 4])).toEqual([2, 1, 2]);
    for (let n = 1; n <= 8; n++) for (let k = 2; k <= 4; k++) expect(last(starsRun, { n, k }).total).toBe(starsBars(n, k));
    expect(last(starsRun, { n: 5, k: 4 }).total).toBe(56);
    expect(last(starsRun, { n: 5, k: 4 }, ['labeled']).total).toBe(56 * 6);
    const moved = starsScene.actions!.find((a) => a.id === 'b1r')!.apply({ n: 5, k: 3, bars: '2,4' });
    expect(boxCounts(5, 3, starsParams(moved).bars)).toEqual([3, 0, 2]);
  });
});

describe('Venn counter', () => {
  it('counts each region m − C(m, 2) + C(m, 3) times and reaches the union in three steps', () => {
    expect([1, 2, 3].map((m) => timesCounted(m, 3))).toEqual([1, 1, 1]);
    expect(timesCounted(3, 2)).toBe(0);
    for (const N of [30, 60, 100]) {
      const s = last(vennRun, { N: String(N), stage: 3 });
      let brute = 0;
      for (let x = 1; x <= N; x++) if (x % 2 === 0 || x % 3 === 0 || x % 5 === 0) brute++;
      expect(s.union).toBe(brute);
      expect(s.sum).toBe(brute);
    }
    expect(vennSizes(30).abc).toBe(1);
    expect(last(vennRun, {}).sum).toBe(31);
    const forgot = last(vennRun, { stage: 3 }, ['forget']);
    expect(forgot.stage).toBe(2);
    expect(forgot.sum).toBe(21);
    expect(vennScene.asks![0].resolve(run(vennRun, { stage: 2 }) as never, {})).toBe('0');
  });
});

describe('exam goals', () => {
  it('every exam task carries a course goal, and both goals have a weighted task', () => {
    for (const t of M08_EXAM.tasks) expect(M08_EXAM_GOALS[t.id], t.id).toBeGreaterThan(0);
    expect(Object.keys(M08_EXAM_GOALS).sort()).toEqual(M08_EXAM.tasks.map((t) => t.id).sort());
    expect(new Set(Object.values(M08_EXAM_GOALS))).toEqual(new Set([2, 6]));
  });
});

describe('answer forms', () => {
  it('accepts a number, an expression with ^ or **, and through C(n, k)', async () => {
    const big = { type: 'number' as const, value: '94^10 - 84^10 - 62^10 + 52^10', exact: true };
    for (const form of ['94^10 - 84^10 - 62^10 + 52^10', '94**10-84**10-62**10+52**10', '35676644272972595200'])
      expect((await checkAnswer(big, form, { seed: '1' })).pass, form).toBe(true);
    expect((await checkAnswer(big, '94^10 - 84^10 - 62^10', { seed: '1' })).pass).toBe(false);
    const c = { type: 'number' as const, value: '120', exact: true };
    for (const form of ['120', 'C(10, 3)', 'C(10,3)', '10*9*8/6', '10!/(3!*7!)'])
      expect((await checkAnswer(c, form, { seed: '1' })).pass, form).toBe(true);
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

describe('learner text of modules 5–8', () => {
  const lessons = [...M05_LESSONS, ...M06_LESSONS, ...M07_LESSONS, ...M08_LESSONS];
  const all = learnerText(lessons);
  it('has no raw LaTeX outside the $…$ formulas that lesson text typesets', () => {
    const bad = all.filter((t) => /\\(frac|setminus|cdot|sqrt|sum|prod|binom|le|ge|neq|equiv|pmod|mathbb|text|times|in|to)\b/.test(t.text.replace(/\$\$[\s\S]*?\$\$|\$[^$]*\$/g, ' ')));
    expect(bad.map((b) => `${b.where}: ${b.text.slice(0, 80)}`)).toEqual([]);
  });
  it('names no lesson by its internal number', () => {
    const re = /(урок[а-я]*|lessons?)\s+\d+\.\d+/i;
    const bad = all.filter((t) => re.test(t.text));
    expect(bad.map((b) => `${b.where}: ${b.text.match(re)![0]}`)).toEqual([]);
  });
});

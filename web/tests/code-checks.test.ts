// Every check type of the runner, in Python and in JavaScript: the reference
// solution passes, an alternative correct solution written another way
// passes (ПРА-4), and typical wrong solutions fail (ПРА-5). Runs in the Node
// twin, the same orchestrator the learner's tab uses.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';
import type { CheckReport, CodeTask, LangId, TestSpec } from '../src/engine/code/types';

let R: NodeRunner;
beforeAll(async () => {
  R = createNodeRunner();
  await R.adapter('python');
}, 60_000);
afterAll(async () => R.close());

const task = (lang: LangId, tests: TestSpec[]): CodeTask => ({ id: `t-${lang}`, lang, tests });
const check = (t: CodeTask, src: string, exam = false): Promise<CheckReport> => R.check(t, src, 'seed-1', exam);

interface Case {
  name: string;
  task: CodeTask;
  pass: string[];
  fail: string[];
}

const cases: Case[] = [
  // ── values ──
  {
    name: 'values · python',
    task: task('python', [{ kind: 'values', id: 'v', fn: 'digit_sum', cases: [{ args: [0], expect: 0 }, { args: [7], expect: 7 }, { args: [1234], expect: 10 }, { args: [99999], expect: 45, hidden: true }] }]),
    pass: ['def digit_sum(n):\n    return sum(int(c) for c in str(n))', 'def digit_sum(n):\n    s = 0\n    while n:\n        s += n % 10\n        n //= 10\n    return s'],
    fail: ['def digit_sum(n):\n    return n % 10', 'def digit_sum(n):\n    return str(sum(int(c) for c in str(n)))', '', 'def digit_sum(n)\n    return 0'],
  },
  {
    name: 'values · javascript',
    task: task('javascript', [{ kind: 'values', id: 'v', fn: 'digitSum', cases: [{ args: [0], expect: 0 }, { args: [7], expect: 7 }, { args: [1234], expect: 10 }] }]),
    pass: ['function digitSum(n) {\n  return [...String(n)].reduce((s, c) => s + Number(c), 0)\n}', 'const digitSum = (n) => {\n  let s = 0\n  while (n > 0) { s += n % 10; n = Math.floor(n / 10) }\n  return s\n}'],
    fail: ['function digitSum(n) { return n % 10 }', 'function digitSum(n) { return String(n).length }', ''],
  },
  {
    name: 'values · typescript',
    task: task('typescript', [{ kind: 'values', id: 'v', fn: 'mean', cases: [{ args: [[1, 2]], expect: 1.5 }, { args: [[0.1, 0.2]], expect: 0.15 }], compare: { close: { rel: 1e-9 } } }]),
    pass: ['function mean(xs: number[]): number {\n  return xs.reduce((a, b) => a + b, 0) / xs.length\n}', 'export const mean = (xs: number[]): number => { let s = 0; for (const x of xs) s += x; return s / xs.length }'],
    fail: ['function mean(xs: number[]): number { return xs[0] }'],
  },
  // ── io ──
  {
    name: 'io · python',
    task: task('python', [{ kind: 'io', id: 'io', cases: [{ stdin: ['Ada', '36'], expect: 'Hello, Ada!\nNext year you will be 37.' }, { stdin: ['Bo', '0'], expect: 'Hello, Bo!\nNext year you will be 1.' }] }]),
    pass: ['name = input()\nage = int(input())\nprint(f"Hello, {name}!")\nprint(f"Next year you will be {age + 1}.")', 'n, a = input(), input()\nprint("Hello, " + n + "!")\nprint("Next year you will be", str(int(a) + 1) + ".")'],
    fail: ['name = input()\nage = int(input())\nprint(f"Hello, {name}!")\nprint(f"Next year you will be {age}.")', 'print("Hello, Ada!")\nprint("Next year you will be 37.")'],
  },
  {
    name: 'io · javascript',
    task: task('javascript', [{ kind: 'io', id: 'io', mode: 'numbers', tol: 1e-6, cases: [{ stdin: ['3'], expect: '9.42477796' }, { stdin: ['1'], expect: '3.14159265' }] }]),
    pass: ['const r = Number(input())\nconsole.log(Math.PI * r)', 'console.log((2 * Math.acos(0) * Number(prompt())).toFixed(8))'],
    fail: ['const r = Number(input())\nconsole.log(3.14 * r)', 'console.log(Math.PI)'],
  },
  // ── property with shrinking ──
  {
    name: 'property · python',
    task: task('python', [{ kind: 'property', id: 'p', fn: 'dedupe', ref: 'def dedupe(xs):\n    return list(dict.fromkeys(xs))', gen: 'def gen(rng, i):\n    return [[rng.randint(0, 5) for _ in range(rng.randint(0, 12))]]', count: 80 }]),
    pass: ['def dedupe(xs):\n    seen = set()\n    out = []\n    for x in xs:\n        if x not in seen:\n            seen.add(x)\n            out.append(x)\n    return out', 'def dedupe(xs):\n    return [x for i, x in enumerate(xs) if x not in xs[:i]]'],
    fail: ['def dedupe(xs):\n    return sorted(set(xs))', 'def dedupe(xs):\n    return xs', 'def dedupe(xs):\n    return [x for i, x in enumerate(xs) if i == 0 or x != xs[i - 1]]'],
  },
  {
    name: 'property · javascript',
    task: task('javascript', [{ kind: 'property', id: 'p', fn: 'dedupe', ref: 'function dedupe(xs) { return [...new Set(xs)] }', gen: 'function gen(rng, i) { return [rng.ints(rng.int(0, 12), 0, 5)] }', count: 80 }]),
    pass: ['function dedupe(xs) { return xs.filter((x, i) => xs.indexOf(x) === i) }', 'function dedupe(xs) {\n  const out = []\n  for (const x of xs) if (!out.includes(x)) out.push(x)\n  return out\n}'],
    fail: ['function dedupe(xs) { return [...new Set(xs)].sort() }', 'function dedupe(xs) { return xs.filter((x, i) => i === 0 || x !== xs[i - 1]) }'],
  },
  // ── counterexample ──
  {
    name: 'counterexample · python',
    task: task('python', [{ kind: 'counterexample', id: 'c', fn: 'counterexample', target: 'biggest', buggy: 'def biggest(xs):\n    m = 0\n    for x in xs:\n        if x > m:\n            m = x\n    return m', ref: 'def biggest(xs):\n    return max(xs)', valid: 'def valid(xs):\n    return len(xs) > 0', maxSize: 6 }]),
    pass: ['def counterexample():\n    return [[-3]]', 'def counterexample():\n    return ([-1, -2],)'],
    fail: ['def counterexample():\n    return [[1, 2, 3]]', 'def counterexample():\n    return [[]]', 'def counterexample():\n    return [[-1] * 50]'],
  },
  {
    name: 'counterexample · javascript',
    task: task('javascript', [{ kind: 'counterexample', id: 'c', fn: 'counterexample', target: 'biggest', buggy: 'function biggest(xs) { let m = 0; for (const x of xs) if (x > m) m = x; return m }', ref: 'function biggest(xs) { return Math.max(...xs) }', valid: 'function valid(xs) { return xs.length > 0 }', maxSize: 6 }]),
    pass: ['function counterexample() { return [[-7]] }', 'const counterexample = () => [[-1, -9]]'],
    fail: ['function counterexample() { return [[4, 5]] }', 'function counterexample() { return [[]] }'],
  },
  // ── structure ──
  {
    name: 'structure · python',
    task: task('python', [
      { kind: 'structure', id: 's', rules: [{ rule: 'recursion', fn: 'fact' }, { rule: 'loop', must: false }, { rule: { call: 'math.factorial' }, must: false }] },
      { kind: 'values', id: 'v', fn: 'fact', cases: [{ args: [0], expect: 1 }, { args: [5], expect: 120 }] },
    ]),
    pass: ['def fact(n):\n    if n == 0:\n        return 1\n    return n * fact(n - 1)', 'def fact(n):\n    return 1 if n < 2 else n * fact(n - 1)'],
    fail: ['def fact(n):\n    r = 1\n    for i in range(2, n + 1):\n        r *= i\n    return r', 'import math\ndef fact(n):\n    return math.factorial(n) if n > 100 else (1 if n < 2 else n * fact(n - 1))', 'from math import factorial\ndef fact(n):\n    return factorial(n) if n > 100 else (1 if n < 2 else n * fact(n - 1))'],
  },
  {
    name: 'structure · javascript',
    task: task('javascript', [
      { kind: 'structure', id: 's', rules: [{ rule: 'recursion', fn: 'fact' }, { rule: 'loop', must: false }] },
      { kind: 'values', id: 'v', fn: 'fact', cases: [{ args: [0], expect: 1 }, { args: [5], expect: 120 }] },
    ]),
    pass: ['function fact(n) { return n < 2 ? 1 : n * fact(n - 1) }', 'const fact = (n) => {\n  if (n === 0) return 1\n  return n * fact(n - 1)\n}'],
    fail: ['function fact(n) { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r }'],
  },
  // ── growth ──
  {
    name: 'growth · python',
    task: task('python', [
      { kind: 'values', id: 'v', fn: 'has_dup', cases: [{ args: [[1, 2, 3]], expect: false }, { args: [[1, 2, 1]], expect: true }, { args: [[]], expect: false }] },
      { kind: 'growth', id: 'g', fn: 'has_dup', max: 'n', sizes: [100, 200, 400, 800], gen: 'def gen(rng, n):\n    return [list(range(n))]' },
    ]),
    pass: ['def has_dup(xs):\n    seen = set()\n    for x in xs:\n        if x in seen:\n            return True\n        seen.add(x)\n    return False', 'def has_dup(xs):\n    return len(set(xs)) != len(xs)'],
    fail: ['def has_dup(xs):\n    for i in range(len(xs)):\n        for j in range(i + 1, len(xs)):\n            if xs[i] == xs[j]:\n                return True\n    return False', 'def has_dup(xs):\n    return any(x == y for i, x in enumerate(xs) for y in xs[i + 1:])'],
  },
  {
    name: 'growth · javascript',
    task: task('javascript', [
      { kind: 'values', id: 'v', fn: 'hasDup', cases: [{ args: [[1, 2, 3]], expect: false }, { args: [[1, 2, 1]], expect: true }] },
      { kind: 'growth', id: 'g', fn: 'hasDup', max: 'n', sizes: [100, 200, 400, 800], gen: 'function gen(rng, n) { return [Array.from({ length: n }, (_, i) => i)] }' },
    ]),
    pass: ['function hasDup(xs) { return new Set(xs).size !== xs.length }', 'function hasDup(xs) {\n  const seen = new Set()\n  for (const x of xs) { if (seen.has(x)) return true; seen.add(x) }\n  return false\n}'],
    fail: ['function hasDup(xs) {\n  for (let i = 0; i < xs.length; i++)\n    for (let j = i + 1; j < xs.length; j++)\n      if (xs[i] === xs[j]) return true\n  return false\n}'],
  },
  // ── mutation ──
  {
    name: 'mutation · python',
    task: task('python', [
      {
        kind: 'mutation',
        id: 'm',
        fn: 'test_leap',
        target: 'is_leap',
        ref: 'def is_leap(y):\n    return y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)',
        mutants: ['def is_leap(y):\n    return y % 4 == 0', 'def is_leap(y):\n    return y % 4 == 0 and y % 100 != 0'],
        auto: 4,
        gen: 'def gen(rng, i):\n    return [rng.randint(1, 3000)]',
      },
    ]),
    pass: ['def test_leap(f):\n    assert f(2024)\n    assert not f(2023)\n    assert not f(1900)\n    assert f(2000)', 'def test_leap(f):\n    for y, want in [(1996, True), (1997, False), (2100, False), (2400, True), (1600, True), (1800, False)]:\n        if f(y) != want:\n            raise AssertionError(y)'],
    fail: ['def test_leap(f):\n    assert f(2024)', 'def test_leap(f):\n    assert f(2023)', 'def test_leap(f):\n    pass'],
  },
  {
    name: 'mutation · javascript',
    task: task('javascript', [
      {
        kind: 'mutation',
        id: 'm',
        fn: 'testLeap',
        target: 'isLeap',
        ref: 'function isLeap(y) { return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) }',
        mutants: ['function isLeap(y) { return y % 4 === 0 }', 'function isLeap(y) { return y % 4 === 0 && y % 100 !== 0 }'],
        auto: 4,
        gen: 'function gen(rng, i) { return [rng.int(1, 3000)] }',
      },
    ]),
    pass: ['function testLeap(f) {\n  if (!f(2024) || f(2023) || f(1900) || !f(2000)) throw new Error("wrong")\n}', 'function testLeap(f) {\n  const cases = [[1996, true], [1997, false], [2100, false], [2400, true]]\n  for (const [y, w] of cases) if (f(y) !== w) throw new Error(`year ${y}`)\n}'],
    fail: ['function testLeap(f) { if (!f(2024)) throw new Error("x") }', 'function testLeap(f) {}'],
  },
];

describe.each(cases)('$name', (c) => {
  it.each(c.pass.map((src, i) => [i, src]))('correct solution %i passes', async (_i, src) => {
    const r = await check(c.task, src as string);
    expect(r.tests.filter((t) => !t.pass).map((t) => ({ id: t.id, cases: t.cases.filter((x) => !x.pass), error: t.error, growth: t.growth, mutants: t.mutants, counter: t.counter, rules: t.rules }))).toEqual([]);
    expect(r.pass).toBe(true);
  });
  it.each(c.fail.map((src, i) => [i, src]))('wrong solution %i fails', async (_i, src) => {
    const r = await check(c.task, src as string);
    expect(r.pass).toBe(false);
    // The failure is the learner's, never a broken task.
    expect(r.tests.filter((t) => t.error?.type === 'TaskError')).toEqual([]);
    if (process.env.CODE_DEBUG) console.log(c.name, JSON.stringify(r.tests.filter((t) => !t.pass).map((t) => [t.id, t.error?.type ?? t.cases.find((x) => !x.pass), t.growth?.exponent, t.mutants && [t.mutants.killed, t.mutants.total], t.counter])));
  });
});

describe('details of the reports', () => {
  it('a property failure is shrunk to a minimal input', async () => {
    const r = await check(cases[5].task, 'def dedupe(xs):\n    return sorted(set(xs))');
    const p = r.tests[0];
    expect(p.minimal).toBeDefined();
    // The smallest list on which sorting changes the order of first appearances has two elements.
    expect(p.minimal!.args).toMatch(/^\[\d, \d\]$/);
  });

  it('hidden cases carry no data, and an exam hides the expected value', async () => {
    const r = await check(cases[0].task, 'def digit_sum(n):\n    return n % 10');
    const hidden = r.tests[0].cases[3];
    expect(hidden).toEqual({ pass: false, hidden: true });
    const ex = await check(cases[0].task, 'def digit_sum(n):\n    return n % 10', true);
    const shown = ex.tests[0].cases[2];
    expect(shown.args).toBe('1234');
    expect(shown.expect).toBeUndefined();
    expect(shown.got).toBeUndefined();
  });

  it('growth reports operations and the exponent', async () => {
    const r = await check(cases[11].task, 'def has_dup(xs):\n    for i in range(len(xs)):\n        for j in range(i + 1, len(xs)):\n            if xs[i] == xs[j]:\n                return True\n    return False');
    const g = r.tests[1].growth!;
    expect(g.exponent).toBeGreaterThan(1.8);
    expect(g.ops[3]).toBeGreaterThan(g.ops[0] * 30);
  });

  it('mutation reports the survivors of weak tests', async () => {
    const r = await check(cases[13].task, 'def test_leap(f):\n    assert f(2024)');
    const m = r.tests[0].mutants!;
    expect(m.refPass).toBe(true);
    expect(m.total).toBeGreaterThanOrEqual(3);
    expect(m.survivors.length).toBeGreaterThan(0);
  });

  it("an author's checker accepts any valid answer and its note is shown", async () => {
    const t = task('python', [{ kind: 'values', id: 'v', fn: 'pair', cases: [{ args: [10], expect: null }, { args: [7], expect: null }], compare: { checker: 'def check(args, got, expected):\n    n = args[0]\n    if not (isinstance(got, (list, tuple)) and len(got) == 2):\n        return "two numbers expected"\n    return got[0] + got[1] == n and got[0] > 0 and got[1] > 0' } }]);
    expect((await check(t, 'def pair(n):\n    return [1, n - 1]')).pass).toBe(true);
    expect((await check(t, 'def pair(n):\n    return (n // 2, n - n // 2)')).pass).toBe(true);
    const bad = await check(t, 'def pair(n):\n    return n');
    expect(bad.pass).toBe(false);
    expect(bad.tests[0].cases[0].note).toBe('two numbers expected');
  });

  it('a JavaScript generator feeds a Python solution and a Python reference', async () => {
    const t = task('python', [{ kind: 'property', id: 'p', fn: 'rev', ref: 'def rev(s):\n    return s[::-1]', gen: { lang: 'javascript', src: 'function gen(rng, i) { return [rng.str(rng.int(0, 8), "abc")] }' }, count: 30 }]);
    expect((await check(t, 'def rev(s):\n    return "".join(reversed(s))')).pass).toBe(true);
    expect((await check(t, 'def rev(s):\n    return s')).pass).toBe(false);
  });

  it('a broken task is reported as a task error, not as the learner\'s mistake', async () => {
    const t = task('python', [{ kind: 'property', id: 'p', fn: 'f', ref: 'def f(x):\n    return x', gen: 'def gen(rng, i):\n    raise ValueError("oops")' }]);
    const r = await check(t, 'def f(x):\n    return x');
    expect(r.tests[0].error?.type).toBe('TaskError');
  });

  it('the same seed gives the same inputs, another seed other inputs', async () => {
    const t = task('python', [{ kind: 'property', id: 'p', fn: 'f', ref: 'def f(x):\n    return x', gen: 'def gen(rng, i):\n    return [rng.randint(0, 10**9)]', count: 3 }]);
    const a = await R.check(t, 'def f(x):\n    return x', 's1');
    const b = await R.check(t, 'def f(x):\n    return x', 's1');
    const c = await R.check(t, 'def f(x):\n    return x', 's2');
    expect(a.tests[0].cases.map((x) => x.args)).toEqual(b.tests[0].cases.map((x) => x.args));
    expect(a.tests[0].cases.map((x) => x.args)).not.toEqual(c.tests[0].cases.map((x) => x.args));
  });
});

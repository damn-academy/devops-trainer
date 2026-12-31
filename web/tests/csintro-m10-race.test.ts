// Module 10 of csintro: every checked task of the module on real Python, the
// race log of the runner layer replayed on a lane, and the counts the
// lessons and models state.
import { appendFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { taskOf } from '../src/blocks/csintro/shared';
import { M10_TASK_LIST } from '../src/blocks/csintro/m10/tasks';
import { ALGOS, ORDERS, events, makeLane, sortedNow, startValues, stepLane, totals } from '../src/blocks/csintro/m10/models/race-core';
import { mergeCount } from '../src/blocks/csintro/m10/models/mergetree';
import { quickCount } from '../src/blocks/csintro/m10/models/pivot';
import { decisionRun, depth, leaves } from '../src/blocks/csintro/m10/models/decision';
import { RACE_CAP, type RaceLog } from '../src/blocks/csintro/m10/race-layer';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';

const replay = (algo: Parameters<typeof events>[0], v: number[]) => {
  const l = makeLane({ id: algo, gen: events(algo, v) }, v);
  while (stepLane(l));
  return l;
};

describe('the race model', () => {
  it('every built-in sort ends sorted on every order and size', () => {
    for (const a of ALGOS) for (const o of ORDERS) for (const n of [8, 32, 100, 500]) expect(sortedNow(replay(a, startValues(n, o))), `${a} ${o} ${n}`).toBe(true);
    for (const a of ['merge', 'quick', 'counting'] as const) for (const o of ORDERS) expect(sortedNow(replay(a, startValues(2000, o))), `${a} ${o} 2000`).toBe(true);
  });

  it('the counts the lessons state', () => {
    const r16 = startValues(16, 'random');
    expect(totals('selection', r16).cmp).toBe(120);
    expect(totals('selection', startValues(8, 'random')).cmp).toBe(28);
    expect(totals('quick-first', startValues(16, 'nearly').slice().sort((a, b) => a - b)).cmp).toBe(120);
    expect(totals('insertion', startValues(2000, 'nearly')).cmp).toBeLessThan(3 * 2000);
    expect(totals('insertion', startValues(2000, 'reversed')).cmp).toBe((2000 * 1999) / 2);
    expect(totals('merge', startValues(4096, 'random')).cmp).toBeLessThanOrEqual(4096 * 12);
    expect(totals('counting', startValues(500, 'equal')).cmp).toBe(0);
    expect(quickCount(Array.from({ length: 16 }, (_, i) => i), 'first')).toBe(120);
    expect(quickCount(Array.from({ length: 2000 }, (_, i) => i), 'middle')).toBeLessThan(60000);
    expect(quickCount(Array.from({ length: 2000 }, (_, i) => i), 'first')).toBe(1999000);
    expect(mergeCount([38, 27, 43, 3, 9, 82, 10, 15])).toBeLessThanOrEqual(24);
    // lesson 10.1: nearly sorted 100 — insertion a little over a hundred, selection 4950; reversed — equal comparisons, more moves
    const n100 = startValues(100, 'nearly');
    const ins100 = totals('insertion', n100).cmp;
    expect(ins100).toBeGreaterThan(99);
    expect(ins100).toBeLessThan(200);
    expect(totals('selection', n100).cmp).toBe(4950);
    const r100 = startValues(100, 'reversed');
    expect(totals('insertion', r100).cmp).toBe(totals('selection', r100).cmp);
    expect(totals('insertion', r100).mov).toBeGreaterThan(totals('selection', r100).mov);
    // lesson 10.2: random 2000 — merge about 20 000, insertion about a million; nearly 2000 — insertion about 2000
    const r2000 = startValues(2000, 'random');
    expect(Math.abs(totals('merge', r2000).cmp - 20000)).toBeLessThan(2500);
    expect(Math.abs(totals('insertion', r2000).cmp - 1_000_000)).toBeLessThan(100_000);
    expect(Math.abs(totals('insertion', startValues(2000, 'nearly')).cmp - 2000)).toBeLessThan(400);
    // lesson 10.3: random 500 — the three lanes close; nearly — the first pivot falls behind
    const r500 = startValues(500, 'random');
    const ticks = (['quick', 'quick-first', 'merge'] as const).map((a) => totals(a, r500)).map((x) => x.cmp + x.mov);
    expect(Math.max(...ticks) / Math.min(...ticks)).toBeLessThan(2);
    const nearly500 = startValues(500, 'nearly');
    expect(totals('quick-first', nearly500).cmp).toBeGreaterThan(10 * totals('quick', nearly500).cmp);
  });

  it('the decision tree has six leaves and depth 3, the cut one four leaves and a wrong answer', () => {
    const full = decisionRun({ order: 'cab' }, new Set());
    const cut = decisionRun({ order: 'cab' }, new Set(['depth2']));
    expect(leaves(full[0].state.nodes)).toBe(6);
    expect(depth(full[0].state.nodes)).toBe(3);
    expect(leaves(cut[0].state.nodes)).toBe(4);
    expect(full[full.length - 1].state.answer).toBe('cab');
    expect(cut[cut.length - 1].state.answer).not.toBe('cab');
    expect(Math.log2(6)).toBeCloseTo(2.585, 3);
  });
});

describe('module 10 on real Python', () => {
  let R: NodeRunner;
  beforeAll(async () => {
    R = createNodeRunner();
    await R.adapter('python');
  }, 60_000);
  afterAll(async () => {
    await R.close();
  });

  const race = async (src: string, fn: string, values: number[]) => {
    const r = await R.run({ lang: 'python', src: `${src}\n\nimport csintro_race\ncsintro_race.race(${fn}, ${JSON.stringify(values)})\n`, layers: ['csintro.race'], limits: { timeMs: 30_000 } });
    return { r, log: (r.extra?.['csintro.race'] ?? null) as RaceLog | null };
  };

  it('the race layer logs an in-place sort and the lane replays it to a sorted row', async () => {
    const values = startValues(100, 'random');
    const src = 'def insertion_sort(xs):\n    for i in range(1, len(xs)):\n        x = xs[i]\n        j = i - 1\n        while j >= 0 and x < xs[j]:\n            xs[j + 1] = xs[j]\n            j = j - 1\n        xs[j + 1] = x\n';
    const { r, log } = await race(src, 'insertion_sort', values);
    expect(r.ok, JSON.stringify(r.error)).toBe(true);
    expect(log?.summary.ok).toBe(true);
    expect(log?.summary.fresh).toBe(false);
    expect(log!.summary.cmp).toBe(totals('insertion', values).cmp);
    const l = makeLane({ id: 'mine', list: log!.events }, values);
    while (stepLane(l));
    expect(sortedNow(l)).toBe(true);
  }, 120_000);

  it('a sort that returns a new list is replayed too, and a long log is cut at the cap', async () => {
    const values = startValues(500, 'random');
    const src = 'def merge_sort(xs):\n    if len(xs) <= 1:\n        return xs\n    m = len(xs) // 2\n    a, b = merge_sort(xs[:m]), merge_sort(xs[m:])\n    out = []\n    i = j = 0\n    while i < len(a) and j < len(b):\n        if b[j] < a[i]:\n            out.append(b[j]); j += 1\n        else:\n            out.append(a[i]); i += 1\n    return out + a[i:] + b[j:]\n';
    const { log } = await race(src, 'merge_sort', values);
    expect(log?.summary.fresh).toBe(true);
    const l = makeLane({ id: 'mine', list: log!.events }, values);
    while (stepLane(l));
    expect(sortedNow(l)).toBe(true);
    const sel = 'def s(xs):\n    for i in range(len(xs) - 1):\n        m = i\n        for j in range(i + 1, len(xs)):\n            if xs[j] < xs[m]:\n                m = j\n        xs[i], xs[m] = xs[m], xs[i]\n';
    const big = await race(sel, 's', startValues(1000, 'random'));
    expect(big.log?.summary.cut).toBe(true);
    expect(big.log!.events.length / 3).toBe(RACE_CAP);
    expect(big.log!.summary.cmp).toBe(499500);
  }, 180_000);

  for (const t of M10_TASK_LIST) {
    const task = taskOf(t);
    if (!task) continue;
    it(t.id, async () => {
      const issues: string[] = [];
      for (const [i, src] of (t.pass ?? []).entries()) {
        const r = await R.check(task, src, 'csintro-seed');
        if (!r.pass) issues.push(`reference ${i}: ${JSON.stringify(r.tests.filter((x) => !x.pass).map((x) => [x.id, x.error, x.cases.find((c) => !c.pass)]))}`);
        if (process.env.CS_DEBUG) appendFileSync(process.env.CS_DEBUG, `${t.id} pass ${i} ${JSON.stringify(r.tests.map((x) => [x.id, x.cases[0]?.say]))}\n`);
      }
      for (const [i, src] of (t.fail ?? []).entries()) {
        const r = await R.check(task, src, 'csintro-seed');
        if (process.env.CS_DEBUG) appendFileSync(process.env.CS_DEBUG, `${t.id} wrong ${i} ${JSON.stringify(r.tests.filter((x) => !x.pass).map((x) => [x.id, x.error?.type, x.cases.find((c) => !c.pass)?.say])).slice(0, 500)}\n`);
        if (r.pass) issues.push(`wrong ${i} passes`);
        if (r.tests.some((x) => x.error?.type === 'TaskError')) issues.push(`wrong ${i} breaks the task: ${JSON.stringify(r.tests.map((x) => x.error))}`);
      }
      expect(issues.join('\n')).toBe('');
    }, 300_000);
  }
});

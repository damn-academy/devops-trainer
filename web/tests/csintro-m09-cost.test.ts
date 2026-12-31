// Module 9 of csintro: every checked task of the module on real Python, and
// the counts the lessons state, measured by the cost layer.
import { appendFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { taskOf } from '../src/blocks/csintro/shared';
import { FIND_LINEAR, M09_TASK_LIST, MEASURE_FIND_CASES, SIX_FUNCTIONS, SIX_PROPS } from '../src/blocks/csintro/m09/tasks';
import { FRAGMENTS } from '../src/blocks/csintro/m09/final';
import type { GrowthTest } from '../src/engine/code/types';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';

describe('module 9 tasks on real Python', () => {
  let R: NodeRunner;
  beforeAll(async () => {
    R = createNodeRunner();
    await R.adapter('python');
  }, 60_000);
  afterAll(async () => {
    await R.close();
  });

  for (const t of M09_TASK_LIST) {
    const task = taskOf(t);
    if (!task) continue;
    it(t.id, async () => {
      const issues: string[] = [];
      for (const [i, src] of (t.pass ?? []).entries()) {
        const r = await R.check(task, src, 'csintro-seed');
        if (!r.pass) issues.push(`reference ${i}: ${JSON.stringify(r.tests.filter((x) => !x.pass).map((x) => [x.id, x.error, x.cases.find((c) => !c.pass)]))}`);
      }
      for (const [i, src] of (t.fail ?? []).entries()) {
        const r = await R.check(task, src, 'csintro-seed');
        if (process.env.CS_DEBUG) appendFileSync(process.env.CS_DEBUG, [t.id, 'wrong', i, JSON.stringify(r.tests.filter((x) => !x.pass).map((x) => [x.id, x.error?.type, x.error?.message?.slice(0, 160), x.cases.find((c) => !c.pass)?.say])).slice(0, 600)].join(' ') + '\n');
        if (r.pass) issues.push(`wrong ${i} passes`);
        if (r.tests.some((x) => x.error?.type === 'TaskError')) issues.push(`wrong ${i} breaks the task: ${JSON.stringify(r.tests.map((x) => x.error))}`);
      }
      expect(issues.join('\n')).toBe('');
    }, 300_000);
  }

  const growth = async (src: string, fn: string, gen: string, sizes: number[], max: GrowthTest['max'] = '2^n') => {
    const r = await R.check({ id: 'm09-growth', lang: 'python', tests: [{ kind: 'growth', id: 'g', fn, gen, sizes, max }], totalMs: 60_000 }, src, 'csintro-seed');
    return r.tests[0];
  };

  it('the measuring panel of lesson 9.1 gives 2 steps for the first box and n + 1 for a missing code', async () => {
    const sizes = [1000, 2000, 4000];
    const first = await growth(FIND_LINEAR, 'find', MEASURE_FIND_CASES[0].gen, sizes);
    const missing = await growth(FIND_LINEAR, 'find', MEASURE_FIND_CASES[3].gen, sizes);
    expect(first.growth?.ops).toEqual([2, 2, 2]);
    expect(missing.growth?.ops).toEqual(sizes.map((n) => n + 1));
  }, 120_000);

  it('the six functions of lesson 9.2 grow as the match item says, and f6 stops on the time limit', async () => {
    const gen = SIX_PROPS.cases[0].gen;
    const want: Record<string, GrowthTest['max']> = { f1: '1', f2: 'log n', f3: 'n', f4: 'n log n', f5: 'n^2' };
    // log n and 1 differ too little on four doublings to tell them apart reliably, and so do n log n and n, so f2 and f4 are only checked from above.
    const lower: Record<string, GrowthTest['max'] | null> = { f1: null, f2: null, f3: 'log n', f4: null, f5: 'n log n' };
    for (const [fn, max] of Object.entries(want)) {
      expect((await growth(SIX_FUNCTIONS, fn, gen, [256, 512, 1024, 2048], max)).pass, `${fn} within ${max}`).toBe(true);
      const lo = lower[fn];
      if (lo) expect((await growth(SIX_FUNCTIONS, fn, gen, [256, 512, 1024, 2048], lo)).pass, `${fn} above ${lo}`).toBe(false);
    }
    const f6 = await growth(SIX_FUNCTIONS, 'f6', gen, SIX_PROPS.sizes);
    if (process.env.CS_DEBUG) appendFileSync(process.env.CS_DEBUG, `f6 ${JSON.stringify(f6.growth)} ${JSON.stringify(f6.error)} ${JSON.stringify(f6.cases.slice(-1))}\n`);
    expect((f6.growth?.ops ?? []).length).toBeLessThan(SIX_PROPS.sizes.length);
  }, 300_000);

  it('each growth-by-code fragment grows at its stated rate and not at the rate below (cost layer, with list work counted)', async () => {
    const gen = 'def gen(rng, n):\n    return [rng.sample(range(10 * n), n)]\n';
    const ratio: Record<string, number> = { n: 2.3, 'n log n': 2.6, 'n^2': 4.6, 'log n': 1.3 };
    const below: Record<string, string | undefined> = { n: 'log n', 'n^2': 'n log n' };
    const doubling = async (src: string, maxRatio: number) =>
      (await R.check({ id: 'm09-doubling', lang: 'python', layers: ['csintro.cost'], tests: [{ kind: 'layer:csintro.cost.doubling', id: 'd', fn: 'f', gen, sizes: [500, 1000, 2000, 4000], maxRatio }] }, src, 'csintro-seed')).tests[0];
    for (const f of FRAGMENTS) {
      expect((await doubling(f.code, ratio[f.right])).pass, `${f.id} within ${f.right}`).toBe(true);
      const lo = below[f.right];
      if (lo) expect((await doubling(f.code, ratio[lo])).pass, `${f.id} above ${lo}`).toBe(false);
    }
  }, 300_000);
});

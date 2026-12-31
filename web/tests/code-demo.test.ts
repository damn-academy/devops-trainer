// The showcase lesson of the code runner (blocks/code-demo): every task's
// correct solutions pass, its wrong solutions fail on the learner's side,
// and the lesson lists one Python and one JavaScript task per check type.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEMO_TASKS } from '../src/blocks/code-demo/tasks';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';

let R: NodeRunner;
beforeAll(async () => {
  R = createNodeRunner();
  await R.adapter('python');
}, 60_000);
afterAll(async () => R.close());

const KINDS = ['values', 'io', 'property', 'counterexample', 'structure', 'growth', 'mutation'];

it('has a Python and a JavaScript task for every check type', () => {
  for (const k of KINDS) {
    const langs = DEMO_TASKS.filter((d) => d.kind === k).map((d) => d.lang).sort();
    expect(langs, k).toEqual(['javascript', 'python']);
    for (const d of DEMO_TASKS.filter((x) => x.kind === k)) expect(d.task.tests.some((x) => x.kind === k), d.id).toBe(true);
  }
});

describe.each(DEMO_TASKS.map((d) => [d.id, d] as const))('%s', (_id, d) => {
  it.each(d.pass.map((src, i) => [i, src]))('correct solution %i passes', async (_i, src) => {
    const r = await R.check(d.task, src as string, 'demo-seed');
    expect(r.tests.filter((t) => !t.pass).map((t) => ({ id: t.id, error: t.error, cases: t.cases.filter((c) => !c.pass), growth: t.growth, mutants: t.mutants, counter: t.counter, rules: t.rules }))).toEqual([]);
  });
  it.each(d.fail.map((src, i) => [i, src]))('wrong solution %i fails', async (_i, src) => {
    const r = await R.check(d.task, src as string, 'demo-seed');
    expect(r.pass).toBe(false);
    expect(r.tests.filter((t) => t.error?.type === 'TaskError')).toEqual([]);
    if (process.env.CODE_DEBUG) console.log(d.id, JSON.stringify(r.tests.filter((t) => !t.pass).map((t) => [t.id, t.error?.type ?? t.cases.find((x) => !x.pass), t.growth?.exponent, t.mutants && [t.mutants.killed, t.mutants.total], t.counter, t.rules?.filter((x) => x.holds !== x.must).map((x) => x.rule)])));
  });
  it('the starter code does not pass', async () => {
    const r = await R.check(d.task, d.starter, 'demo-seed');
    expect(r.pass).toBe(false);
  });
});

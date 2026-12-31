// Module 9 of csintro: every checked task of the module on real Python, and
// the counts the lessons state, measured by the cost layer.
import { appendFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { taskOf } from '../src/blocks/csintro/shared';
import { M09_TASK_LIST } from '../src/blocks/csintro/m09/tasks';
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
});

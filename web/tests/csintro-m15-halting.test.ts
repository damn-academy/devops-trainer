// Module 15 of csintro: the layer csintro.halting on real Python (the Node
// twin of the runner). The tiny language runs as the lessons say, each of
// the five planted analysers is wrong on some program and right on others,
// the reference `fool` beats every one of them, the analyser a learner gets
// does not change between attempts, and every code task of the module has
// reference solutions that pass and wrong ones and a starter that fail.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { starters, taskOf } from '../src/blocks/csintro/shared';
import { pickAnalyser } from '../src/blocks/csintro/m15/layer';
import { LAB_FOOL, M15_TASK_LIST } from '../src/blocks/csintro/m15/tasks';
import { haltSteps, waiterRun } from '../src/blocks/csintro/m15/models/waiter';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';

let R: NodeRunner;
beforeAll(async () => {
  R = createNodeRunner();
  await R.adapter('python');
}, 60_000);
afterAll(async () => {
  await R.close();
});

describe('the tiny language and the analysers', () => {
  it('runs programs as the lesson says and fools each analyser', async () => {
    const src = `from halting import run, ANALYSERS, _exec
short = "x = 5\\nwhile True:\\n    x = x - 1\\n    if x == 0:\\n        break\\n"
long = "n = 0\\nwhile True:\\n    n = n + 1\\n    if n == 5000:\\n        break\\n"
forever = "x = 7\\nwhile True:\\n    x = x - 2\\n    if x == 0:\\n        break\\n"
circle = "x = 0\\nwhile True:\\n    x = 1 - x\\n    if x == 5:\\n        break\\n"
grow = "n = 0\\nwhile True:\\n    n = n + 1\\n    if n == 500:\\n        break\\n"
print([run(p, 1000) for p in (short, long, forever)])
print([run(p, 100000) for p in (short, long, forever)])
print(_exec(circle, 200000, watch=True), _exec(forever, 200000, watch=True), _exec(grow, 200000, watch=True))
for a in ANALYSERS:
    print(a.__name__, a(circle), a(grow), a("x = 1\\n"))
`;
    const r = await R.run({ lang: 'python', src, stdin: [], layers: ['csintro.halting'] });
    expect(r.ok, JSON.stringify(r.error)).toBe(true);
    const lines = r.stdout.trim().split('\n');
    expect(lines[0]).toBe("['halted', 'running', 'running']");
    expect(lines[1]).toBe("['halted', 'halted', 'running']");
    expect(lines[2]).toBe('repeats running halted');
    // circle loops, grow halts, "x = 1" halts: every analyser is right on "x = 1" and wrong on circle or grow.
    for (const l of lines.slice(3)) {
      const [, onCircle, onGrow, onOne] = l.split(' ');
      expect(onOne, l).toBe('halts');
      expect(onCircle === 'halts' || onGrow === 'loops', l).toBe(true);
    }
    console.log(lines.join('\n'));
  });

  it('gives a learner the same analyser on every attempt and different learners different ones', () => {
    expect(pickAnalyser('anna:csintro-m15-lab-fool:1')).toBe(pickAnalyser('anna:csintro-m15-lab-fool:7'));
    const got = new Set(Array.from({ length: 40 }, (_, i) => pickAnalyser(`learner${i}:csintro-m15-lab-fool:1`)));
    expect(got.size).toBe(5);
    expect([3, 4]).toContain(pickAnalyser('x:y:1', [3, 4]));
  });

  it('the reference fool beats all five analysers', async () => {
    const task = taskOf(LAB_FOOL)!;
    const seen = new Set<number>();
    for (let i = 0; seen.size < 5 && i < 60; i++) {
      const seed = `learner${i}:${LAB_FOOL.id}:1`;
      const k = pickAnalyser(seed);
      if (seen.has(k)) continue;
      seen.add(k);
      const r = await R.check(task, LAB_FOOL.pass![0], seed);
      expect(r.pass, `analyser ${k}: ${JSON.stringify(r.tests)}`).toBe(true);
    }
    expect(seen.size).toBe(5);
  }, 120_000);
});

describe('module 15 code tasks', () => {
  it('reference solutions pass, wrong ones and the starters fail', async () => {
    const issues: string[] = [];
    for (const t of M15_TASK_LIST) {
      const task = taskOf(t);
      if (!task) {
        for (const st of starters(t)) {
          const r = await R.run({ lang: 'python', src: st, stdin: [], layers: t.layers });
          if (!r.ok) issues.push(`${t.id}: playground fails ${JSON.stringify(r.error)}`);
        }
        continue;
      }
      for (const [i, src] of (t.pass ?? []).entries()) {
        const r = await R.check(task, src, 'csintro-seed');
        if (!r.pass) issues.push(`${t.id}: reference ${i} fails: ${JSON.stringify(r.tests.filter((x) => !x.pass))}`);
      }
      for (const [i, src] of (t.fail ?? []).entries()) {
        const r = await R.check(task, src, 'csintro-seed');
        if (r.pass) issues.push(`${t.id}: wrong ${i} passes`);
        else console.log(t.id, 'wrong', i, JSON.stringify(r.tests.flatMap((x) => x.cases.filter((c) => !c.pass).map((c) => c.say?.en ?? c.error?.message))).slice(0, 300));
      }
      for (const st of starters(t)) {
        const r = await R.check(task, st, 'csintro-seed');
        if (r.pass) issues.push(`${t.id}: starter passes`);
      }
    }
    expect(issues.join('\n')).toBe('');
  }, 300_000);
});

describe('the waiting checker of lesson 15.1', () => {
  it('counts the loop steps of its three programs', () => {
    expect(haltSteps('countdown')).toBe(10);
    expect(haltSteps('collatz')).toBe(111);
    expect(haltSteps('forever', 10_000)).toBeNull();
  });
  it('is right on a halting program, gives up too early on 27 with 20 steps and waits long enough with 200', () => {
    const last = (p: Record<string, string>) => waiterRun(p).at(-1)!.state;
    expect(last({ prog: 'countdown', limit: '20' })).toMatchObject({ halted: true, verdict: 'halts' });
    expect(last({ prog: 'collatz', limit: '20' })).toMatchObject({ halted: false, verdict: 'loops', truth: true });
    expect(last({ prog: 'collatz', limit: '200' })).toMatchObject({ halted: true, verdict: 'halts', ran: 111 });
    expect(last({ prog: 'forever', limit: '200' })).toMatchObject({ verdict: 'loops', truth: true });
  });
});

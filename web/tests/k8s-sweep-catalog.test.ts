// The solution catalog of the end-to-end sweep (scripts/k8s-sweep/catalog.mjs)
// proved on the simulator: for every Kubernetes practice terminal, a fresh
// machine walks the catalog steps in order. After each step's wrong attempt
// the task must not pass; after its solution it must.

import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import { registry } from '../src/core/registry';
import type { Facts, Task } from '../src/core/types';
import { k8sTerminals } from '../src/blocks/kubernetes/inventory';
import { createSimMachine, stripAnsi, type SimMachine } from '../src/engine/terminal/shell';
// @ts-expect-error plain ESM without types
import { CATALOG } from '../scripts/k8s-sweep/catalog.mjs';

interface Step {
  task: string;
  wrong: string[];
  do: string[];
  simDo?: string[];
  await?: { args: string[]; match: string; s?: number };
  look?: string;
  needs?: string[];
}

const catalog = CATALOG as Record<string, Step[]>;
const terminals = k8sTerminals(registry);

async function run(m: SimMachine, line: string): Promise<string> {
  return stripAnsi((await m.exec(line)).out);
}

const shellQuote = (a: string) => (/^[\w@%+=:,./-]+$/.test(a) ? a : `'${a.replace(/'/g, `'\\''`)}'`);

describe('the sweep catalog covers the inventory', () => {
  it('has exactly one step per task, in the order of the terminal', () => {
    const want = Object.fromEntries(terminals.map((t) => [t.key, t.tasks.map((x) => x.id)]));
    const got = Object.fromEntries(Object.entries(catalog).map(([k, steps]) => [k, steps.map((s) => s.task)]));
    expect(got).toEqual(want);
    for (const [key, steps] of Object.entries(catalog))
      for (const s of steps) {
        expect(s.wrong.length, `${key}/${s.task}: a wrong attempt`).toBeGreaterThan(0);
        expect(s.do.length, `${key}/${s.task}: a solution`).toBeGreaterThan(0);
        if (terminals.find((t) => t.key === key)!.tasks.find((x) => x.id === s.task)!.check.stdout) expect(s.look, `${key}/${s.task}: a stdout check needs look`).toBeTruthy();
      }
  });
});

describe('the sweep catalog solves every terminal on the simulator', () => {
  for (const t of terminals) {
    it(t.key, async () => {
      const steps = catalog[t.key] ?? [];
      const m = await createSimMachine(t.setup);
      const start = await m.facts();
      const check = async (task: Task): Promise<{ pass: boolean; facts: Facts }> => {
        const facts = await m.facts();
        return { pass: evaluateCheck(task.check, facts, start).pass, facts };
      };
      let log = '';
      const sh = async (line: string) => {
        const out = await run(m, line);
        log += `$ ${line}\n${out}`;
        return out;
      };
      for (const step of steps) {
        const task = t.tasks.find((x) => x.id === step.task)!;
        const where = () => `${t.key}/${step.task}\n${log.slice(-4000)}`;
        // A task only the real API can check (raw HTTP, server-side apply, a
        // real conflict): the simulator runs its simDo, if any, for the state
        // later tasks need, and judges nothing; the real sweep proves it.
        if (task.real && 'realOnly' in task.real) {
          for (const line of step.simDo ?? []) await sh(line);
          continue;
        }

        // The wrong attempt; a stdout check looks at the attempt's own output.
        for (const line of step.wrong) await sh(line);
        await sh('cluster ff 30s');
        if (task.check.stdout) await sh(step.wrong[step.wrong.length - 1]);
        expect((await check(task)).pass, `wrong attempt passed: ${where()}`).toBe(false);

        // The solution.
        for (const line of step.simDo ?? step.do) await sh(line);
        if (step.await) {
          const cmd = `kubectl ${step.await.args.map(shellQuote).join(' ')}`;
          const re = new RegExp(step.await.match);
          let ok = false;
          for (let i = 0; i < 60 && !ok; i++) {
            ok = re.test((await sh(cmd)).trim());
            if (!ok) await sh('cluster ff 5s');
          }
          expect(ok, `await ${cmd} ~ ${step.await.match}: ${where()}`).toBe(true);
        }
        let pass = false;
        if (step.look) {
          for (let i = 0; i < 10 && !pass; i++) {
            if (i > 0) await sh('cluster ff 10s');
            await sh(step.look);
            pass = (await check(task)).pass;
          }
        } else {
          pass = (await check(task)).pass;
          for (let i = 0; i < 10 && !pass; i++) {
            await sh('cluster ff 30s');
            pass = (await check(task)).pass;
          }
        }
        expect(pass, `solution did not pass: ${where()}`).toBe(true);
      }
    }, 120_000);
  }
});

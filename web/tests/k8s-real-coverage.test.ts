// Coverage of the real cluster in the tab: every practice terminal of the
// Kubernetes lessons and exams says how each of its tasks runs there.
// INVENTORY=path writes the inventory (lesson → terminal → task → engine) as
// JSON for web/scripts/k8s-sweep.mjs and the report.

import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import type { Section, Task, TerminalSetup } from '../src/core/types';
import { k8sTerminals } from '../src/blocks/kubernetes/inventory';
import { offersReal, taskOnReal } from '../src/app/real-engine';

describe('Kubernetes terminals and the real cluster in the tab', () => {
  const terminals = k8sTerminals(registry);

  it('finds the terminals', () => {
    expect(terminals.length).toBeGreaterThan(30);
  });

  it('every task that stays in the simulator says why, in both languages', () => {
    for (const x of terminals) for (const t of x.tasks) {
      if (t.real && 'simOnly' in t.real) expect(t.real.simOnly.ru.length > 40 && t.real.simOnly.en.length > 40, `${x.key}/${t.id}`).toBe(true);
    }
  });

  it('on the company’s server every task runs or says why it stays in the simulator there', () => {
    let runs = 0;
    for (const x of terminals) for (const t of x.tasks) {
      const r = taskOnReal(t, 'server');
      if (r.runs) runs++;
      else expect(r.why!.ru.length > 40 && r.why!.en.length > 40 && !/вкладк|the tab/.test(r.why!.ru + r.why!.en), `${x.key}/${t.id}`).toBe(true);
    }
    // More run on the server than in the tab: the tasks the browser kept in the simulator.
    expect(runs).toBeGreaterThan(terminals.flatMap((x) => x.tasks).filter((t) => taskOnReal(t).runs).length);
  });

  it('every terminal with a task for the real cluster offers the engine choice', () => {
    for (const x of terminals) {
      // simOnly keeps a task off the real cluster; serverOnly keeps it off the tab's cluster.
      const runs = x.tasks.some((t) => !t.real || !('simOnly' in t.real || ('serverOnly' in t.real && t.real.serverOnly)));
      expect(offersReal(x.tasks, x.setup.ext?.k8s), x.key).toBe(runs);
    }
  });

  if (process.env.INVENTORY) {
    it('writes the inventory', () => {
      writeFileSync(process.env.INVENTORY!, JSON.stringify(terminals.map((x) => ({
        where: x.where, key: x.key, kind: x.kind, setup: summary(x.setup),
        tasks: x.tasks.map((t: Task) => ({ id: t.id, real: t.real ? ('simOnly' in t.real ? 'sim-only' : 'real') : 'unmarked', why: t.real && 'simOnly' in t.real ? t.real.simOnly.en : undefined, server: taskOnReal(t, 'server').runs ? 'real' : 'sim-only', serverWhy: taskOnReal(t, 'server').why?.en, chips: t.chips, when: typeof t.check.when === 'string' ? t.check.when : t.check.when ? 'fn' : undefined, stdout: t.check.stdout ? String(t.check.stdout) : undefined })),
      })), null, 1));
    });
  }
});

function summary(setup: TerminalSetup) {
  const k = (setup.ext?.k8s ?? {}) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(k).filter(([n]) => n !== 'manifests').map(([n, v]) => [n, v])) as Record<string, unknown>;
}
export type { Section };

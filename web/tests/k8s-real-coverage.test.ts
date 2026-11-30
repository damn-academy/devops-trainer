// Coverage of the real cluster in the tab: every practice terminal of the
// Kubernetes lessons and exams says how each of its tasks runs there.
// INVENTORY=path writes the inventory (lesson → terminal → task → engine) as
// JSON for web/scripts/k8s-sweep.mjs and the report.

import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import type { Section, Task, TerminalSetup } from '../src/core/types';
import { k8sTerminals } from '../src/blocks/kubernetes/inventory';

describe('Kubernetes terminals and the real cluster in the tab', () => {
  const terminals = k8sTerminals(registry);

  it('finds the terminals', () => {
    expect(terminals.length).toBeGreaterThan(30);
  });

  if (process.env.INVENTORY) {
    it('writes the inventory', () => {
      writeFileSync(process.env.INVENTORY!, JSON.stringify(terminals.map((x) => ({
        where: x.where, key: x.key, kind: x.kind, setup: summary(x.setup),
        tasks: x.tasks.map((t: Task) => ({ id: t.id, real: t.real ? ('simOnly' in t.real ? 'sim-only' : 'real') : 'unmarked', why: t.real && 'simOnly' in t.real ? t.real.simOnly.en : undefined, chips: t.chips, when: typeof t.check.when === 'string' ? t.check.when : t.check.when ? 'fn' : undefined, stdout: t.check.stdout ? String(t.check.stdout) : undefined })),
      })), null, 1));
    });
  }
});

function summary(setup: TerminalSetup) {
  const k = (setup.ext?.k8s ?? {}) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(k).filter(([n]) => n !== 'manifests').map(([n, v]) => [n, v])) as Record<string, unknown>;
}
export type { Section };

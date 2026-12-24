// The C0 lab and exam goals changed in review round 2026-12-23: quotas are
// compared as Kubernetes quantities (1000m = 1, 2048Mi = 2Gi), the password
// goals read the Credentials API facts rather than a typed psql form, the
// database lab has a part with an order that did not become ready, the node
// maintenance lab ends with a part without printed commands, and the exam has
// a diagnosis task and its own questions.

import { describe, expect, it } from 'vitest';
import { C0_LABS } from '../src/blocks/cozystack/c0/labs';
import { quantity, sameQuantity, STUCK_FILES } from '../src/blocks/cozystack/c0/labs/common';
import { C0_EXAMS } from '../src/blocks/cozystack/c0/exam';
import { C0_PLACEMENT } from '../src/blocks/cozystack/c0/placement';
import { C0_LESSONS } from '../src/blocks/cozystack';
import { M1_QUIZ } from '../src/blocks/cozystack/c0/m1';
import { M2_QUIZ } from '../src/blocks/cozystack/c0/m2';
import { M3_QUIZ } from '../src/blocks/cozystack/c0/m3';
import { M4_QUIZ } from '../src/blocks/cozystack/c0/m4';
import { M5_QUIZ } from '../src/blocks/cozystack/c0/m5';
import { M6_QUIZ } from '../src/blocks/cozystack/c0/m6';
import { FINAL_QUIZ } from '../src/blocks/cozystack/c0/final';
import { lintPlacement } from '../src/engine/quiz/placement';
import type { Facts, QuizItem } from '../src/core/types';
import type { CozyFacts, CozyStepFacts } from '../src/engine/cozystack-kw/lab-types';

const base = (): CozyFacts => ({ nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [], console: { requests: [] }, vmConsole: { sessions: [] } });
const step = (c: CozyFacts, done: string[] = [], since = 0): CozyStepFacts => ({ c, since, done: new Map(done.map((d) => [d, 1])), now: 10_000 });
const goal = (lab: string, id: string) => {
  const g = C0_LABS[lab]!.parts.flatMap((p) => p.goals).find((x) => x.id === id);
  if (!g) throw new Error(`${lab}: no goal ${id}`);
  return g;
};
const ready = { status: 'True' as const };
const tenant = (name: string, parentNs: string, cpu: string, memory: string) => ({ name, parentNs, namespace: parentNs === 'tenant-root' ? `tenant-${name}` : `${parentNs}-${name}`, ready: true, quotas: { cpu, memory, storage: '60Gi' }, nsExists: true, nsLabels: {} });

describe('Kubernetes quantities', () => {
  it('reads the suffixes', () => {
    expect(quantity('1000m')).toBe(1);
    expect(quantity('2048Mi')).toBe(quantity('2Gi'));
    expect(quantity('1G')).toBe(1e9);
    expect(sameQuantity('1000m', 1)).toBe(true);
    expect(sameQuantity('2048Mi', '2Gi')).toBe(true);
    expect(sameQuantity('2G', '2Gi')).toBe(false);
  });

  it('accepts tenant teamb written as 1000m and 2048Mi', () => {
    const c = base();
    c.tenants = [tenant('teamb', 'tenant-academy', '1000m', '2048Mi') as never];
    expect(goal('c0.tenant', 'teamb').check(step(c))).toBe(true);
    c.tenants = [tenant('teamb', 'tenant-academy', '2', '2Gi') as never];
    expect(goal('c0.tenant', 'teamb').check(step(c))).toBe(false);
  });
});

describe('c0.postgres-kubectl', () => {
  const cred = (mints: number, result?: string) => ({ ns: 'tenant-academy', app: 'reports', kind: 'Postgres', user: 'analyst', state: mints ? 'Minted' : 'NotIssued', mints, revokes: 0, connections: result ? [{ ns: 'tenant-academy', app: 'reports', kind: 'Postgres', user: 'analyst', result, at: 5 }] : [] });

  it('judges the password goals by the Credentials API, whatever psql form was typed', () => {
    const c = base();
    c.credentials = [cred(0) as never];
    expect(goal('c0.postgres-kubectl', 'minted').check(step(c))).toBe(false);
    c.credentials = [cred(1, 'password') as never];
    expect(goal('c0.postgres-kubectl', 'minted').check(step(c))).toBe(true);
    expect(goal('c0.postgres-kubectl', 'signed-in').check(step(c))).toBe(false);
    c.credentials = [cred(1, 'ok') as never];
    expect(goal('c0.postgres-kubectl', 'signed-in').check(step(c))).toBe(true);
  });

  it('finds the cause of the stuck order only in a kubectl output with the quota event', () => {
    const c = base();
    const typed = (out: string, context?: string) => ({ line: 'kubectl get events -n tenant-academy', at: 100, exit: 0, out, who: 'platform-admin', context });
    c.typed = [typed('Error creating: pods "postgres-ledger-1-initdb-x" is forbidden: exceeded quota: tenant-academy')];
    expect(goal('c0.postgres-kubectl', 'stuck-cause').check(step(c))).toBe(false);
    c.typed = [typed('Error creating: pods "postgres-ledger-1-initdb-x" is forbidden: exceeded quota: tenant-academy', 'management')];
    expect(goal('c0.postgres-kubectl', 'stuck-cause').check(step(c))).toBe(true);
    expect(goal('c0.postgres-kubectl', 'stuck-cause').check(step(c, [], 200))).toBe(false);
  });

  it('counts the stuck order fixed only with the tenant quota unchanged', () => {
    const c = base();
    c.apps = [{ kind: 'Postgres', name: 'ledger', ns: 'tenant-academy', ready, workloadsReady: ready, spec: {}, managers: [], deleting: false } as never];
    c.tenants = [tenant('academy', 'tenant-root', '8', '16Gi') as never];
    expect(goal('c0.postgres-kubectl', 'stuck-fixed').check(step(c))).toBe(true);
    c.tenants = [tenant('academy', 'tenant-root', '16', '16Gi') as never];
    expect(goal('c0.postgres-kubectl', 'stuck-fixed').check(step(c))).toBe(false);
  });
});

describe('c0.node-maintenance without printed commands', () => {
  const node = (name: string, unschedulable = false) => ({ name, ready: true, unschedulable, off: false, cpu: 8000, memoryMi: 16384, cpuRequested: 0, memoryRequestedMi: 0, pods: 0, volumes: 0 });

  it('gives no ready command in the text of the last part, only in the second-level hint', () => {
    const own = C0_LABS['c0.node-maintenance']!.parts.find((p) => p.id === 'own')!;
    expect(JSON.stringify(own)).not.toMatch(/`kubectl drain [a-z]|`kubectl uncordon [a-z]/);
    expect(JSON.stringify(own.title)).not.toMatch(/kubectl drain|kubectl uncordon/);
    for (const g of own.goals) {
      expect(JSON.stringify(g.hint)).not.toMatch(/kubectl drain|kubectl uncordon/);
      expect(g.answer, g.id).toBeTruthy();
    }
  });

  it('counts the second drain by the migration count and the return by node state', () => {
    const c = base();
    c.nodes = [node('srv1'), node('srv2', true), node('srv3')];
    c.vms = [{ name: 'demo', ns: 'tenant-academy', uid: 'u', phase: 'Running', ready: true, node: 'srv3', migrations: 2, nodesSeen: ['srv1', 'srv2', 'srv3'], interrupted: true } as never];
    expect(goal('c0.node-maintenance', 'own-drained').check(step(c))).toBe(false);
    expect(goal('c0.node-maintenance', 'own-drained').check(step(c, ['recovered']))).toBe(true);
    c.nodes = [node('srv1'), node('srv2'), node('srv3')];
    c.postgres = [{ name: 'orders', ns: 'tenant-academy', instances: 2, readyInstances: 2, phase: 'Cluster in healthy state', primary: 'p', primaryNode: 'srv1', nodes: ['srv1', 'srv3'], failovers: 1 } as never];
    expect(goal('c0.node-maintenance', 'own-back').check(step(c, ['recovered', 'own-drained']))).toBe(true);
  });

  // Persona round 24.12.2026: the machine stood on the node powered off in part 2, so KubeVirt started a
  // new VMI after the node came back; that VMI counts its own migrations from zero, and one correct
  // maintenance in part 3 is the machine's second live migration.
  it('counts the second live migration of a machine that was restarted after the node failure', () => {
    const c = base();
    c.nodes = [node('srv1'), node('srv2', true), node('srv3')];
    c.vms = [{ name: 'demo', ns: 'tenant-academy', uid: 'new', phase: 'Running', ready: true, node: 'srv3', migrations: 1, nodesSeen: ['srv2', 'srv3'], interrupted: false, vmMigrations: 2 } as never];
    expect(goal('c0.node-maintenance', 'own-drained').check(step(c, ['recovered']))).toBe(true);
    c.vms = [{ name: 'demo', ns: 'tenant-academy', uid: 'new', phase: 'Running', ready: true, node: 'srv2', migrations: 0, nodesSeen: ['srv2'], interrupted: false, vmMigrations: 1 } as never];
    expect(goal('c0.node-maintenance', 'own-drained').check(step(c, ['recovered']))).toBe(false);
  });

  it('frees the quota of earlier labs before the machine labs and no longer tells to ignore demo2', async () => {
    const calls: string[][] = [];
    const notes: unknown[] = [];
    const present = new Set(['postgreses/ledger', 'postgreses/audit', 'vminstances/demo2', 'vmdisks/cirros2']);
    const s = {
      reached: [] as string[],
      kubectl: async (args: string[]) => {
        calls.push(args);
        const key = `${args[1].split('.')[0]}/${args[2]}`;
        if (args[0] === 'delete') present.delete(key);
        return { code: args[0] === 'get' && !present.has(key) ? 1 : 0, stdout: '', stderr: '' };
      },
      until: async (_: string, fn: () => Promise<boolean>) => { if (!(await fn())) throw new Error('not removed'); },
      notice: (t: unknown) => notes.push(t),
    };
    await C0_LABS['c0.vm']!.setup!(s as never);
    expect(present.has('postgreses/ledger')).toBe(false);
    expect(present.has('postgreses/audit')).toBe(false);
    expect(present.has('vminstances/demo2')).toBe(true);
    await C0_LABS['c0.node-maintenance']!.setup!(s as never);
    expect([...present]).toEqual([]);
    expect(notes).toHaveLength(2);
    expect(JSON.stringify(notes[1])).toMatch(/VMInstance demo2/);
    // A learner who already works on the lab keeps what is there.
    present.add('vminstances/demo2');
    await C0_LABS['c0.node-maintenance']!.setup!({ ...s, reached: ['drained'] } as never);
    expect(present.has('vminstances/demo2')).toBe(true);
    expect(JSON.stringify(C0_LABS['c0.node-maintenance']!.parts[0].body)).not.toMatch(/demo2/);
  });
});

describe('the exam diagnosis task', () => {
  const exam = C0_EXAMS[0]!;

  it('lays out manifests that do not fit any variant of the exam tenant quota', () => {
    expect(C0_LABS['c0.exam']!.files).toEqual(STUCK_FILES);
    expect(STUCK_FILES['payroll.yaml']).toMatch(/cpu: "12"/);
    expect(STUCK_FILES['invoices.yaml']).toMatch(/memory: 32Gi/);
  });

  it('passes when the database works and the quota is unchanged', () => {
    for (const [id, name] of [['stuck-cpu', 'payroll'], ['stuck-memory', 'invoices']]) {
      const t = exam.tasks.find((x) => x.id === id)!;
      if (t.kind !== 'real') throw new Error('not real');
      const c = base();
      c.tenants = [tenant('exam', 'tenant-root', '6', '12Gi') as never];
      c.apps = [{ kind: 'Postgres', name, ns: 'tenant-exam', ready, workloadsReady: ready, spec: {}, managers: [], deleting: false } as never];
      const when = t.real.goals![0]!.check.when as (f: Facts) => boolean;
      expect(when({ cozy: c } as unknown as Facts), id).toBe(true);
      c.tenants = [tenant('exam', 'tenant-root', '16', '12Gi') as never];
      expect(when({ cozy: c } as unknown as Facts), id).toBe(false);
    }
  });

  it('weighs to 100 with four critical tasks', () => {
    const pools = new Map<string, number>();
    for (const t of exam.tasks) pools.set(t.pool ?? t.id, t.weight);
    expect([...pools.values()].reduce((a, b) => a + b, 0)).toBe(100);
    expect(new Set(exam.tasks.filter((t) => t.critical).map((t) => t.pool ?? t.id)).size).toBe(4);
  });
});

describe('the C0 level check', () => {
  it('follows the placement contract for a questions-only check', () => {
    expect(lintPlacement(C0_PLACEMENT, { career: true })).toEqual([]);
    expect(C0_PLACEMENT.filter((p) => p.level === 'intermediate').length).toBeGreaterThanOrEqual(5);
    expect(C0_PLACEMENT.filter((p) => p.level === 'experienced').length).toBeGreaterThanOrEqual(5);
  });
});

describe('C0 concepts', () => {
  it('asks about every concept the course introduces in at least two questions', () => {
    const introduced = new Set(C0_LESSONS.flatMap((l) => l.introduces));
    const items: QuizItem[] = [...M1_QUIZ, ...M2_QUIZ, ...M3_QUIZ, ...M4_QUIZ, ...M5_QUIZ, ...M6_QUIZ, ...FINAL_QUIZ];
    const count = new Map<string, number>();
    for (const q of items) for (const c of new Set(q.concepts ?? [])) count.set(c, (count.get(c) ?? 0) + 1);
    const thin = [...introduced].filter((c) => (count.get(c) ?? 0) < 2);
    expect(thin).toEqual([]);
  });
});

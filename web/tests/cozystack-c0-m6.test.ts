// The shape of module 6 of «Основы Cozystack» (storage, networking and node
// failure), the course's final lesson and the course exam: weights of one
// variant sum to 100, every task has an alternative, the beyond task carries
// at least 10% and the real goals read the facts of the in-tab platform.

import { describe, expect, it } from 'vitest';
import type { ExamTask, Facts } from '../src/core/types';
import type { CozyFacts } from '../src/engine/cozystack-kw/lab-types';
import { M6_CONCEPTS, M6_LESSONS, M6_MODULE, M6_QUIZ } from '../src/blocks/cozystack/c0/m6';
import { FINAL_LESSONS } from '../src/blocks/cozystack/c0/final';
import { C0_EXAMS } from '../src/blocks/cozystack/c0/exam';
import { checkModule } from './cozystack-c0-shape';

checkModule('module 6', M6_LESSONS, M6_CONCEPTS, M6_QUIZ, { 'cozystack-fundamentals.lab-node-maintenance': 'c0.node-maintenance' }, 'cozystack-fundamentals.m6-final');

it('lists the module 6 lessons in order', () => {
  expect(M6_MODULE.lessons).toEqual(['cozystack-fundamentals.storage', 'cozystack-fundamentals.network-observability', 'cozystack-fundamentals.lab-node-maintenance', 'cozystack-fundamentals.m6-final']);
});

it('has the course final lesson leading to the exam', () => {
  expect(FINAL_LESSONS.map((l) => l.id)).toEqual(['cozystack-fundamentals.course-final']);
  const body = JSON.stringify(FINAL_LESSONS[0]!.sections);
  expect(body).toContain('#/exam/cozystack-fundamentals.exam');
});

describe('the course exam', () => {
  const exam = C0_EXAMS[0]!;
  // One variant: the first task of every pool, plus tasks without a pool.
  const variant = (pick: (tasks: ExamTask[]) => ExamTask): ExamTask[] => {
    const pools = new Map<string, ExamTask[]>();
    for (const t of exam.tasks) pools.set(t.pool ?? t.id, [...(pools.get(t.pool ?? t.id) ?? []), t]);
    return [...pools.values()].map(pick);
  };

  it('is the in-tab exam of the course with the agreed rules', () => {
    expect(C0_EXAMS).toHaveLength(1);
    expect(exam.id).toBe('cozystack-fundamentals.exam');
    expect(exam.block).toBe('cozystack-fundamentals');
    expect(exam.pass).toBe(0.7);
    expect(exam.allowedDocs).toEqual(['kubectl-explain', 'help']);
    expect(exam.inTab).toEqual({ widget: 'cozystack.lab', props: { lab: 'c0.exam', mode: 'exam' } });
    expect(exam.explain?.length).toBeGreaterThanOrEqual(3);
  });

  it('sums every variant to 100 with a beyond task of at least 10% and critical real tasks', () => {
    for (const pick of [(t: ExamTask[]) => t[0]!, (t: ExamTask[]) => t.at(-1)!]) {
      const tasks = variant(pick);
      expect(tasks.reduce((s, t) => s + t.weight, 0)).toBe(100);
      expect(tasks.filter((t) => t.beyond).reduce((s, t) => s + t.weight, 0)).toBeGreaterThanOrEqual(10);
      expect(tasks.filter((t) => t.critical).length).toBe(4);
    }
  });

  it('gives every task an alternative in its pool with the same weight', () => {
    const pools = new Map<string, ExamTask[]>();
    for (const t of exam.tasks) {
      expect(t.pool, t.id).toBeTruthy();
      pools.set(t.pool!, [...(pools.get(t.pool!) ?? []), t]);
    }
    for (const [pool, tasks] of pools) {
      expect(tasks.length, pool).toBeGreaterThanOrEqual(2);
      expect(new Set(tasks.map((t) => t.weight)).size, pool).toBe(1);
    }
  });

  it('judges the real tasks on the facts of the machine cozystack', () => {
    const empty: CozyFacts = { nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [], console: { requests: [] }, vmConsole: { sessions: [] } };
    const facts = { cozy: empty } as unknown as Facts;
    for (const t of exam.tasks) {
      if (t.kind !== 'real') continue;
      for (const g of t.real.goals ?? []) {
        expect(g.on, `${t.id}.${g.id}`).toBe('cozystack');
        const when = g.check.when as (f: Facts) => boolean;
        expect(when(facts), `${t.id}.${g.id} on an empty platform`).toBe(false);
      }
    }
  });

  it('passes the tenant, database, machine and drain goals on a platform where they are done', () => {
    const ready = { status: 'True' as const };
    const c: CozyFacts = {
      nodes: ['srv1', 'srv2', 'srv3'].map((name) => ({ name, ready: true, unschedulable: name === 'srv1', off: false, cpu: 8000, memoryMi: 16384, cpuRequested: 0, memoryRequestedMi: 0, pods: 0, volumes: 0 })),
      tenants: [{ name: 'exam', parentNs: 'tenant-root', namespace: 'tenant-exam', ready: true, quotas: { cpu: '6', memory: '12Gi', storage: '40Gi' }, nsExists: true, nsLabels: {}, quotaObject: { cpu: '6' } }],
      apps: [
        { kind: 'Postgres', name: 'billing', ns: 'tenant-exam', ready, workloadsReady: ready, spec: { replicas: 2, size: '3Gi' }, managers: ['kubectl-client-side-apply'], via: 'kubectl', deleting: false },
        { kind: 'VMDisk', name: 'boot', ns: 'tenant-exam', ready, workloadsReady: ready, spec: { storageClass: 'replicated' }, managers: ['kubectl-client-side-apply'], deleting: false },
        { kind: 'VMInstance', name: 'gateway', ns: 'tenant-exam', ready, workloadsReady: ready, spec: { instanceType: 'u1.small', disks: [{ name: 'boot' }], external: true, externalPorts: [80, 443] }, managers: [], deleting: false },
      ],
      releases: [],
      pods: [],
      pvcs: [],
      postgres: [{ name: 'billing', ns: 'tenant-exam', instances: 2, readyInstances: 2, phase: 'Cluster in healthy state', primary: 'postgres-billing-1', primaryNode: 'srv2', nodes: ['srv2', 'srv3'], failovers: 0 }],
      vms: [{ name: 'gateway', ns: 'tenant-exam', uid: 'u1', phase: 'Running', ready: true, node: 'srv2', migrations: 1, nodesSeen: ['srv1', 'srv2'], interrupted: false }],
      dataVolumes: [],
      storageClasses: ['local', 'replicated'],
      sql: {},
      typed: [],
      console: { requests: [] },
      vmConsole: { sessions: [] },
    };
    const facts = { cozy: c } as unknown as Facts;
    for (const id of ['tenant-6', 'pg-billing', 'vm-gateway', 'drain-hold', 'ports-web']) {
      const t = exam.tasks.find((x) => x.id === id)!;
      expect(t.kind, id).toBe('real');
      if (t.kind !== 'real') continue;
      for (const g of t.real.goals ?? []) expect((g.check.when as (f: Facts) => boolean)(facts), `${id}.${g.id}`).toBe(true);
    }
  });
});

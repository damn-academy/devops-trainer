// Module 10 of «Оператор платформы Cozystack» (customers' machines): the
// module shape, the lesson order and the facts the lessons rest on, quoted
// from stand-c2-2026-12-24/05, stand-luks-2026-12-24/05 and the KubeVirt
// v1.9.0 code that Cozystack 1.8.0 pins.

import { expect, it } from 'vitest';
import { M10_CONCEPTS, M10_LESSONS, M10_MODULE, M10_QUIZ } from '../src/blocks/cozystack/c2/m10';
import { checkCourseModule } from './cozystack-c1-shape';
import { C2_SHAPE } from './cozystack-c2-shape';

/** Labs of this module whose lesson exists but whose lab is not yet registered in c2/labs/index.ts (built by the lab task). */
export const PENDING_C2_M10_LABS: readonly string[] = [];

checkCourseModule(C2_SHAPE, 'C2 module 10', M10_LESSONS, M10_CONCEPTS, M10_QUIZ, {
  'cozystack-platform-operator.lab-drain-vms': 'c2.drain-vms',
}, 'cozystack-platform-operator.m10-final', PENDING_C2_M10_LABS.filter((l) => !(l in C2_SHAPE.labs)));

it('lists the module 10 lessons in order', () => {
  expect(M10_MODULE.lessons).toEqual(['vm-migration', 'node-maintenance', 'lab-drain-vms', 'vm-preferences', 'm10-final'].map((s) => `cozystack-platform-operator.${s}`));
  expect(M10_MODULE.title.ru).toBe('Модуль 10. Машины клиентов');
  expect(M10_LESSONS.map((l) => l.minutes)).toEqual([25, 25, 45, 20, 15]);
});

it('uses the story customer Nordline, not ACME, in its own prose', () => {
  for (const l of M10_LESSONS) for (const s of l.sections) if (s.kind === 'text' || s.kind === 'callout') {
    const prose = s.body.ru.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
    expect(prose, `${l.id} § ${s.id}`).not.toMatch(/ACME/i);
  }
});

it('quotes the recorded migration and drain verbatim', () => {
  const all = JSON.stringify(M10_LESSONS) + JSON.stringify(M10_QUIZ);
  // stand-c2-2026-12-24/05
  expect(all).toContain('ws3 -> ws1  start=2026-12-24T18:43:12Z end=2026-12-24T18:43:14Z completed=true mode=PreCopy');
  expect(all).toContain('rpc error: code = Canceled desc = grpc: the client connection is closing');
  // stand-luks-2026-12-24/05-drain-quota-migration.txt
  expect(all).toContain('admission webhook \\"virt-launcher-eviction-interceptor.kubevirt.io\\" denied the request: Evacuation in progress: Eviction triggered evacuation of VMI \\"tenant-academy/vm-instance-web\\"');
  expect(all).toContain('kubevirt-evacuation-fkjg5 Pending migrationRejectedByResourceQuota=True');
  expect(all).toContain('requested: limits.memory=2316Mi,requests.memory=2316Mi, used: limits.memory=3816Mi,requests.memory=3816Mi, limited: limits.memory=4Gi,requests.memory=4294967296');
});

it('teaches the machine that cannot move from the KubeVirt code, not from a recorded run', () => {
  const l = M10_LESSONS.find((x) => x.id.endsWith('.node-maintenance'))!;
  const cannot = l.sections.find((s) => s.id === 'unmovable');
  const body = cannot && cannot.kind === 'text' ? cannot.body.ru : '';
  // pkg/virt-handler/vm.go:1882 (KubeVirt v1.9.0)
  expect(body).toContain('live migration requires that all PVCs must be shared (using ReadWriteMany access mode)');
  expect(body).toContain('по коду KubeVirt v1.9.0');
  expect(body).not.toMatch(/эталонн|на стенде|записан/);
});

it('does not promise that a machine on a local volume restarts on another node (r03 ЭКС/4, r04 m8-10/5)', () => {
  const lessons = JSON.stringify(M10_LESSONS) + JSON.stringify(M10_CONCEPTS) + JSON.stringify(M10_QUIZ);
  const l = M10_LESSONS.find((x) => x.id.endsWith('.node-maintenance'))!;
  expect(lessons).not.toContain('перезапускается на другом узле');
  expect(lessons).not.toContain('задаёт всем машинам');
  // stand-c2-2026-12-30/12: a VMDisk claim is ReadWriteMany in every class, and in `local` LINSTOR refuses it, so the machine never starts.
  expect(lessons).not.toContain('пока узел не вернётся');
  const rwo = M10_QUIZ.find((q) => q.id === 'cozy.q.c2-maint-rwo')!;
  expect(JSON.stringify(rwo)).toContain('ProvisioningFailed');
  const local = l.sections.find((s) => s.id === 'cannot');
  expect(local && local.kind === 'text' ? local.body.ru : '').toMatch(/READY True и WORKLOADS False/);
  const pdb = l.sections.find((s) => s.id === 'pdb');
  expect(pdb && pdb.kind === 'text' ? pdb.body.ru : '').toContain('postgres-orders-primary');
  const workers = l.sections.find((s) => s.id === 'workers');
  expect(workers && workers.kind === 'text' ? workers.body.ru : '').toContain('`External`');
});

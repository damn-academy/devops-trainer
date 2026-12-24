// Module 9 of «Оператор платформы Cozystack» (customers' Kubernetes clusters):
// the module shape, the lesson order and the facts the lessons rest on,
// quoted from stand-c2-2026-12-24/04 and the v1.8.0 charts.

import { expect, it } from 'vitest';
import { M9_CONCEPTS, M9_LESSONS, M9_MODULE, M9_QUIZ } from '../src/blocks/cozystack/c2/m9';
import { checkCourseModule } from './cozystack-c1-shape';
import { C2_SHAPE } from './cozystack-c2-shape';

/** Labs of this module whose lesson exists but whose lab is not yet registered in c2/labs/index.ts (built by the lab task). */
export const PENDING_C2_M9_LABS = ['c2.cluster-upgrade'] as const;

checkCourseModule(C2_SHAPE, 'C2 module 9', M9_LESSONS, M9_CONCEPTS, M9_QUIZ, {
  'cozystack-platform-operator.lab-cluster-upgrade': 'c2.cluster-upgrade',
}, 'cozystack-platform-operator.m9-final', PENDING_C2_M9_LABS.filter((l) => !(l in C2_SHAPE.labs)));

it('lists the module 9 lessons in order', () => {
  expect(M9_MODULE.lessons).toEqual(['cluster-fleet', 'versions-upgrades', 'lab-cluster-upgrade', 'node-groups-gpu', 'm9-final'].map((s) => `cozystack-platform-operator.${s}`));
  expect(M9_MODULE.title.ru).toBe('Модуль 9. Кластеры Kubernetes клиентов');
  expect(M9_LESSONS.map((l) => l.minutes)).toEqual([25, 25, 45, 20, 15]);
});

it('uses the story customer Nordline, not ACME, in its own prose', () => {
  for (const l of M9_LESSONS) for (const s of l.sections) if (s.kind === 'text' || s.kind === 'callout') {
    const prose = s.body.ru.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
    expect(prose, `${l.id} § ${s.id}`).not.toMatch(/ACME/i);
  }
});

it('quotes the recorded versions and refusals verbatim', () => {
  const all = JSON.stringify(M9_LESSONS) + JSON.stringify(M9_QUIZ);
  // stand-c2-2026-12-24/04
  expect(all).toContain('pool version \\"v1.35\\" is ahead of parent cluster \\"kubernetes-front\\" version \\"v1.34.9\\" — a worker kubelet may not run ahead of the apiserver');
  expect(all).toContain("- at '/version': value must be one of 'v1.35', 'v1.34', 'v1.33', 'v1.32', 'v1.31'");
  expect(all).toContain('# +31s kcp=v1.35.6 init=true ready=true app=True api=v1.35.6');
  expect(all).toContain('x6br2-jrjbx:Ready,SchedulingDisabled:v1.34.9');
  expect(all).toContain('kamajicontrolplane.controlplane.cluster.x-k8s.io/kubernetes-front   v1.34.9   false         false   58s');
  // packages/apps/kubernetes/files/versions.yaml
  for (const v of ['v1.35.6', 'v1.34.9', 'v1.33.13', 'v1.32.13', 'v1.31.14']) expect(all).toContain(v);
});

it('asks for the minor version in the fill-in item', () => {
  const fill = M9_QUIZ.find((q) => q.id === 'cozy.q.c2-m9f-fill');
  expect(fill && 'answers' in fill && fill.answers).toEqual(['v1.35']);
});

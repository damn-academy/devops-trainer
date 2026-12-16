// Module 12 of «Cozystack для команд приложений» (observability and
// troubleshooting): the module shape, the order of its lessons and the facts
// the lessons rest on.

import { expect, it } from 'vitest';
import { M12_CONCEPTS, M12_EXPLAINERS, M12_LESSONS, M12_MODULE, M12_QUIZ } from '../src/blocks/cozystack/c1/m12';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module drafted in c1/labs/*.draft.md; phase 2 registers them and empties this list. */
export const PENDING_C1_LABS = ['c1.load-alert', 'c1.three-broken'] as const;

checkModule('C1 module 12', M12_LESSONS, M12_CONCEPTS, M12_QUIZ, { 'cozystack-app-teams.lab-load-alert': 'c1.load-alert', 'cozystack-app-teams.lab-three-broken': 'c1.three-broken' }, 'cozystack-app-teams.m12-final', PENDING_C1_LABS);

it('lists the module 12 lessons in order with the minutes of the design', () => {
  expect(M12_MODULE.lessons).toEqual([
    'cozystack-app-teams.metrics-dashboards',
    'cozystack-app-teams.console-logs',
    'cozystack-app-teams.lab-load-alert',
    'cozystack-app-teams.symptom-to-cause',
    'cozystack-app-teams.lab-three-broken',
    'cozystack-app-teams.m12-final',
  ]);
  expect(M12_MODULE.title.ru).toBe('Модуль 12. Наблюдаемость и поиск неисправностей');
  expect(M12_LESSONS.map((l) => l.minutes)).toEqual([25, 15, 30, 25, 45, 15]);
  expect(M12_EXPLAINERS).toEqual([]);
});

it('teaches the logs path and the refusals of Cozystack 1.8.0 as the goldens and sources show them', () => {
  const all = JSON.stringify(M12_LESSONS) + JSON.stringify(M12_QUIZ);
  // golden 09: no tenant level has pods/log; the real kube-apiserver refusal for erin (academy-admin).
  expect(all).toContain('cannot get resource \\"pods/log\\" in API group \\"\\" in the namespace \\"tenant-academy\\"');
  // observability proxy (route.go, tenant-clusterroles.yaml): list logs in cozystack.io, granted from view.
  for (const s of ['`logs` группы `cozystack.io`', 'resource `logs` of the group `cozystack.io`', 'LogsQL filter, e.g. error or \\"connection refused\\"']) expect(all, s).toContain(s);
  // goldens 06, 08, 10 and the postgres chart check.
  for (const s of ['exceeded quota: tenant-quota-allocated', 'BucketClaimNotReady', 'bucketclasses.objectstorage.k8s.io \\"tenant-root\\" not found', '`users.postgres` is forbidden by policy. Use a different username.', 'KubePersistentVolumeFillingUp', 'involvedObject.kind=HelmRelease']) expect(all, s).toContain(s);
});

it('names the six typical causes in the concept and in the lesson that introduces it', () => {
  const causes = M12_CONCEPTS.find((c) => c.id === 'cozy.not-ready-causes')!;
  expect(causes.introducedIn).toBe('cozystack-app-teams.symptom-to-cause');
  const lesson = M12_LESSONS.find((l) => l.id === causes.introducedIn)!;
  const ru = lesson.sections.map((s) => (s.kind === 'text' ? s.body.ru : '')).join('\n');
  for (const n of ['Первая причина', 'Вторая причина', 'Третья причина', 'Четвёртая причина', 'Пятая причина', 'Шестая причина']) expect(ru, n).toContain(n);
});

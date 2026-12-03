// Helpers shared by the lessons of module 8: reading the objects from the
// facts of a Kubernetes terminal, the marks of tasks only the real API can
// check, and the frame of a practice lesson.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson } from '../../../core/types';
import { theory } from '../practice';
import { M, src } from './sources';
import { realOnly } from './shared';

type O = { kind: string; metadata?: { name?: string; namespace?: string; deletionTimestamp?: string; finalizers?: string[]; generation?: number }; spec?: Record<string, unknown>; status?: Record<string, any> };

/** The objects of the cluster from a terminal's facts. */
export const objects = (f: Facts | undefined): O[] => ((f as unknown as { k8s?: { objects?: O[] } })?.k8s?.objects ?? []);
export const find = (f: Facts | undefined, kind: string, name: string, ns?: string) => objects(f).find((o) => o.kind === kind && o.metadata?.name === name && (!ns || (o.metadata?.namespace ?? 'default') === ns));

export const ON_REAL = {
  strict: realOnly(
    'Симулятор принимает неизвестные поля без строгой проверки и не отсекает их, поэтому это задание проверяет только настоящий кластер во вкладке.',
    'The simulator accepts unknown fields without the strict check and does not prune them, so this task is checked only on the real cluster in the tab.',
  ),
  explain: realOnly(
    'Симулятор не строит справку `kubectl explain` по схеме CRD, поэтому это задание проверяет только настоящий кластер во вкладке.',
    'The simulator does not build `kubectl explain` from a CRD’s schema, so this task is checked only on the real cluster in the tab.',
  ),
  cel: realOnly(
    'Правила CEL, значения по умолчанию и подресурс status из схемы CRD выполняет только настоящий API-сервер, поэтому задание проверяет настоящий кластер во вкладке.',
    'CEL rules, defaults and the status subresource of a CRD schema are carried out only by the real API server, so the task is checked on the real cluster in the tab.',
  ),
  columns: realOnly(
    'Симулятор печатает для своих видов только имя и возраст, а колонки из CRD показывает настоящий кластер во вкладке.',
    'The simulator prints only the name and age for custom kinds, while the CRD’s columns are shown by the real cluster in the tab.',
  ),
  versions: realOnly(
    'Симулятор хранит свои виды в одной версии и не ведёт storedVersions, поэтому задания о версиях проверяет только настоящий кластер во вкладке.',
    'The simulator keeps custom kinds in one version and does not track storedVersions, so the tasks about versions are checked only on the real cluster in the tab.',
  ),
  api: realOnly(
    'Симулятор не обслуживает объекты APIService и группу storagemigration.k8s.io, поэтому задание проверяет только настоящий кластер во вкладке.',
    'The simulator serves neither APIService objects nor the storagemigration.k8s.io group, so the task is checked only on the real cluster in the tab.',
  ),
};

/** A practice lesson of module 8; `back` is the theory lesson it practises, linked right after the situation. */
export const lab = (id: string, title: [string, string], summary: [string, string], minutes: number, uses: string[], back: [string, string, string], sections: Lesson['sections']): Lesson => ({
  id,
  block: 'deep',
  title: bi(title[0], title[1]),
  summary: bi(summary[0], summary[1]),
  introduces: [],
  uses,
  tier: 'core',
  minutes,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator); controller-runtime 0.25',
  sources: src([M.crdTask, M.cel, M.finalizers, M.operator, M.kubebuilder, M.ruCrd, M.ruOperator]),
  sections: [sections[0], theory(back[0], bi(back[1], back[2])), ...sections.slice(1)],
});

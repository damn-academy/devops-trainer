// Helpers shared by the lessons of module 8: reading the objects from the
// facts of a Kubernetes terminal and the frame of a practice lesson.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson } from '../../../core/types';
import { theory } from '../practice';
import { M, src } from './sources';

type O = { kind: string; metadata?: { name?: string; namespace?: string; deletionTimestamp?: string; finalizers?: string[]; generation?: number }; spec?: Record<string, unknown>; status?: Record<string, any> };

/** The objects of the cluster from a terminal's facts. */
export const objects = (f: Facts | undefined): O[] => ((f as unknown as { k8s?: { objects?: O[] } })?.k8s?.objects ?? []);
export const find = (f: Facts | undefined, kind: string, name: string, ns?: string) => objects(f).find((o) => o.kind === kind && o.metadata?.name === name && (!ns || (o.metadata?.namespace ?? 'default') === ns));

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

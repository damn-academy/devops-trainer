// Helpers of module 6 «Хранение данных и резервные копии». The cluster part
// of the module runs in the kube-lite simulator with the CSI hostpath driver,
// the snapshot controller and Velero installed as on the reference stand
// (~/projects/damn-academy/deep/module-06/real/). Every hands-on step is its
// own terminal with a setup that recreates the state it needs. The node part
// (lesson deep.csi-inside) runs on the lab-deep machine, see tasks-csi.ts.
//
// The real clusters (the one in the tab, tools/kube-wasm, and the one on the
// company's server) run the steps that need only kube-controller-manager and
// kube-scheduler: static disks, binding, release, the node conflict of a
// local disk and the snapshot CRDs without a controller (`onReal`). The
// rest needs the CSI driver, the snapshot controller or Velero, which the
// real clusters do not have, so those tasks say so (`simOnly`), with the way
// to do the same on a real cluster in the lesson text.

import { bi, type Bi } from '../../../core/i18n';
import type { Facts, Level, RealSupport, Section, Task, TerminalSection, TerminalSetup } from '../../../core/types';
import type { K8sFacts } from '../../../engine/kube-lite/facts';
import type { K8sSetup } from '../../../engine/kube-lite/state';
import type { Obj } from '../../../engine/kube-lite/util';
import { lastOutput } from '../../../core/check';
import { DEEP_CONCEPTS } from '../concepts';

// ── concepts of modules 2–5 ─────────────────────────────────────────────

/**
 * Concepts of modules 2–4 that this module relies on, built in parallel with
 * it (ids taken from the branches of those modules). Only these ids may be
 * missing from the registry: any other unknown id stays and fails the tests,
 * so a typo is never hidden.
 */
export const EARLIER = new Set([
  // module 2
  'deep.pod-spec', 'deep.events', 'deep.emptydir', 'deep.init-container', 'deep.sidecar',
  // module 3
  'deep.api-object', 'deep.k8s-namespace', 'deep.label', 'deep.selector', 'deep.etcd', 'deep.k8s-controller', 'deep.reconcile', 'deep.kcm', 'deep.scheduler',
  // module 4
  'deep.statefulset', 'deep.daemonset', 'deep.filter-score', 'deep.node-affinity', 'deep.topology-spread',
]);

const registered = (id: string) => DEEP_CONCEPTS.some((c) => c.id === id);
const pending = (id: string) => EARLIER.has(id) && !registered(id);

/**
 * A lesson's `uses` for concepts of modules 2–4: an id of EARLIER is listed
 * only once it is registered, so the course order test stays green before
 * and after those modules land.
 */
export function prior(...ids: string[]): string[] {
  return ids.filter((id) => !pending(id));
}

const LINK = /\[\[([a-z0-9][\w.-]*)\|([^\]]+)\]\]/g;

/**
 * The same for glossary links in the text: a link `[[id|words]]` to a concept
 * of EARLIER that is not registered yet becomes plain `words`. Once modules
 * 2–4 are merged nothing changes and the links show. Objects are copied only
 * where a string changed.
 */
export function unlinkPending<T>(v: T): T {
  if (typeof v === 'string') return (v.includes('[[') ? v.replace(LINK, (m, id: string, words: string) => (pending(id) ? words : m)) : v) as T;
  if (Array.isArray(v)) {
    const out = v.map(unlinkPending);
    return (out.some((x, i) => x !== v[i]) ? out : v) as T;
  }
  if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    const entries = Object.entries(v as Record<string, unknown>);
    const out = entries.map(([k, x]) => [k, unlinkPending(x)] as const);
    return (out.some(([, x], i) => x !== entries[i][1]) ? Object.fromEntries(out) : v) as T;
  }
  return v;
}

// ── sections ────────────────────────────────────────────────────────────

export const text = (id: string, ru: string, en: string, step: 'hook' | 'explain' | 'look' | 'review' = 'explain', levels?: Level[]): Section => ({ id, kind: 'text', step, body: bi(ru, en), ...(levels ? { levels } : {}) });

/** A living model or a structural diagram with the lead's text before it and the instruction panel. */
export function model(id: string, explainer: string, intro: Bi, how: Bi): Section[] {
  return [
    { id: `${id}-intro`, kind: 'text', step: 'look', body: intro },
    { id, kind: 'explainer', step: 'look', explainer, howto: how },
  ];
}

/** Why a cluster task of this module stays in the simulator. */
export const SIM_WHY = bi(
  'На узле кластера во вкладке нет драйвера хранилища CSI, контроллера снимков и Velero, поэтому задание проверяется в симуляторе. На своём кластере то же самое делают теми же командами kubectl, если в нём установлен драйвер CSI с классом хранения.',
  'The node of the cluster in the tab has no CSI storage driver, snapshot controller or Velero, so the task is checked in the simulator. On your own cluster the same is done with the same kubectl commands, provided a CSI driver with a storage class is installed.',
);

/** Why the task also stays in the simulator on the company's server. */
export const SERVER_WHY = bi(
  'Задание опирается на учебный драйвер `hostpath.csi.k8s.io`, контроллер снимков и Velero, которые установлены в симуляторе, а в кластере на сервере компании их нет, поэтому оно проверяется в симуляторе.',
  'The task relies on the sample driver `hostpath.csi.k8s.io`, the snapshot controller and Velero, which are installed in the simulator but not in the cluster on the company’s server, so it is checked in the simulator.',
);

/** How a task that needs the CSI driver, the snapshot controller or Velero runs on the real clusters: it does not. */
export const SIM_ONLY: RealSupport = { simOnly: SIM_WHY, onServer: { simOnly: SERVER_WHY } };

/** Mark tasks as simulator-only, with the reason. */
export const simOnly = (ts: Task[]): Task[] => ts.map((t) => ({ ...t, real: SIM_ONLY }));

/**
 * Let tasks (all, or those with the given ids) run on the real clusters as
 * well: they need nothing beyond kube-controller-manager and kube-scheduler.
 * `term()` keeps the `real` a task already has and marks the rest simOnly.
 */
export const onReal = <T extends Task>(ts: T[], ...ids: string[]): T[] => ts.map((t) => (!ids.length || ids.includes(t.id) ? { ...t, real: {} } : t));

/** A task of a cluster terminal, with the explanation shown after the terminal once the learner has done it. */
export type StepTask = Task & { explain?: Bi };

/**
 * A hands-on step: a terminal on a cluster of its own, and after it the
 * explanations of its tasks (the lead's "Пояснение после выполнения") as a
 * review paragraph `<id>-after`.
 */
export function term(id: string, setup: TerminalSetup, tasks: StepTask[], intro: Bi, levels?: Level[]): Section[] {
  const xs = tasks.filter((t) => t.explain).map((t) => t.explain!);
  const bare = tasks.map(({ explain: _explain, ...t }) => t);
  const terminal: TerminalSection = { id, kind: 'terminal', step: 'practice', machine: 'sim', setup, tasks: bare.map((t) => (t.real ? t : { ...t, real: SIM_ONLY })), intro, ...(levels ? { levels } : {}) };
  if (!xs.length) return [terminal];
  return [terminal, { id: `${id}-after`, kind: 'text', step: 'review', body: bi(xs.map((x) => x.ru).join('\n\n'), xs.map((x) => x.en).join('\n\n')), ...(levels ? { levels } : {}) }];
}

/** The last section of a theory lesson: the way to the module's practice. */
export function practice(): Section {
  return {
    id: 'practice',
    kind: 'callout',
    tone: 'note',
    step: 'review',
    title: bi('Практика модуля', 'The module’s practice'),
    body: bi(
      'Лабораторные ко всем урокам модуля собраны в конце модуля, там же квиз и экзамен.',
      'The labs for all lessons of the module are at the end of the module, together with the quiz and the exam.',
    ),
  };
}

// ── setups ──────────────────────────────────────────────────────────────

/** A file in the learner's home directory (a bare name) or at an absolute path. */
export const file = (path: string, content: string) => ({ path: /^[~/]/.test(path) ? path : `~/${path}`, content });

/** A terminal on the learner's laptop with a cluster. */
export function cluster(k8s: K8sSetup, files: { path: string; content: string }[] = []): TerminalSetup {
  return { hostname: 'laptop', files, ext: { k8s } };
}

// ── reading the cluster ─────────────────────────────────────────────────

export const k8s = (f: Facts): K8sFacts => (f as unknown as { k8s?: K8sFacts }).k8s ?? ({ env: 'sim', objects: [], pods: [], nodes: [], deployments: [], services: [] } as K8sFacts);
const CLUSTER_KINDS = new Set(['Node', 'PersistentVolume', 'StorageClass', 'CSIDriver', 'CSINode', 'VolumeAttachment', 'VolumeSnapshotClass', 'VolumeSnapshotContent', 'VolumeGroupSnapshotClass', 'VolumeGroupSnapshotContent', 'Namespace']);
export const objs = (f: Facts, kind: string, ns = 'default'): Obj[] =>
  k8s(f).objects.filter((o) => o.kind === kind && (ns === '*' || (o.metadata?.namespace ?? '') === (CLUSTER_KINDS.has(kind) ? '' : ns)));
export const obj = (f: Facts, kind: string, name: string, ns = 'default'): Obj | undefined => objs(f, kind, ns).find((o) => o.metadata.name === name);
export const live = (p: Obj) => !p.metadata.deletionTimestamp && p.status?.phase !== 'Succeeded' && p.status?.phase !== 'Failed';
export const cond = (o: Obj | undefined, type: string): Obj | undefined => (o?.status?.conditions ?? []).find((c: Obj) => c.type === type);
export const ready = (p: Obj | undefined) => !!p && live(p) && cond(p, 'Ready')?.status === 'True';
/** The PVC `name` in `ns`, and the PV it is bound to. */
export const pvc = (f: Facts, name: string, ns = 'default') => obj(f, 'PersistentVolumeClaim', name, ns);
export const pvOf = (f: Facts, claim?: Obj) => (claim?.spec?.volumeName ? obj(f, 'PersistentVolume', claim.spec.volumeName, '') : undefined);
export const bound = (c?: Obj) => c?.status?.phase === 'Bound';
/** Which PVCs a pod mounts. */
export const claimsOf = (p?: Obj): string[] => (p?.spec?.volumes ?? []).map((v: Obj) => v.persistentVolumeClaim?.claimName).filter(Boolean);
/** The node a PV is pinned to by its node affinity, or ''. */
export const pvNode = (pv?: Obj): string => {
  for (const t of pv?.spec?.nodeAffinity?.required?.nodeSelectorTerms ?? []) for (const e of t.matchExpressions ?? []) if (e.operator === 'In' && e.values?.length === 1) return e.values[0];
  return '';
};
/** What the learner's last command printed (never the typed line). */
export const printed = (f: Facts): string => lastOutput(f);
/** Whether any recent command printed something that matches. */
export const sawOut = (f: Facts, re: RegExp): boolean => ((f.term?.main ?? []) as { out?: string }[]).some((r) => re.test(r.out ?? ''));
export const created = (o?: Obj): number => (o ? Date.parse(o.metadata?.creationTimestamp ?? '') || 0 : 0);

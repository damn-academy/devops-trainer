// Helpers of the module-7 lessons. The practice of the module runs in
// Kubernetes terminals (section kind 'terminal' with ext.k8s): the simulator
// by default and, where the browser can run it, the real control plane of
// Kubernetes 1.37 in the tab (kube.wasm). Each hands-on step is its own small
// terminal with its own starting state. The simulator's answers for every
// command the steps use are tested against transcripts of the real API
// server (tests/fixtures/kube-wasm-m07).

import { bi, type Bi } from '../../../core/i18n';
import type { Facts, RealSupport, Section, Task, TerminalSection, TerminalSetup } from '../../../core/types';
import type { K8sFacts } from '../../../engine/kube-lite/facts';
import type { Cluster } from '../../../engine/kube-lite/cluster';
import { canI, identity } from '../../../engine/kube-lite/rbac';
import type { Obj } from '../../../engine/kube-lite/util';
import { diagrams } from '../diagrams';
import { m07Explainers } from './explainers';

const KNOWN = new Set([...m07Explainers, ...diagrams].map((e) => e.id));

export const text = (id: string, ru: string, en: string, step: 'hook' | 'explain' | 'look' | 'review' = 'explain'): Section => ({ id, kind: 'text', step, body: bi(ru, en) });

/** An instruction for the learner (how to run a step), in the UI type. */
export const howto = (id: string, ru: string, en: string): Section => ({ id, kind: 'text', step: 'try', role: 'howto', body: bi(ru, en) });

/** A text figure in a code fence; the English one defaults to the Russian. */
export function figure(id: string, ru: string, en: string = ru): Section {
  const fence = (art: string) => '```\n' + art.replace(/^\n/, '').replace(/\s+$/, '') + '\n```';
  return { id, kind: 'text', step: 'explain', body: { ru: fence(ru), en: fence(en) } };
}

/** A living model or a structural diagram with its intro before it and its how-to panel. */
export function look(key: string, id: string, intro: Bi, howtoText: Bi, params?: Record<string, string | number | boolean>): Section[] {
  if (!KNOWN.has(id)) return [];
  return [
    { id: `${key}-intro`, kind: 'text', step: 'look', body: intro },
    { id: key, kind: 'explainer', step: 'look', explainer: id, howto: howtoText, ...(params ? { params } : {}) },
  ] as Section[];
}

/**
 * The terminal setup of a step: the training laptop with kubectl and a
 * cluster; files go to the home directory. `namespaces` are created first
 * (manifests are applied before the kubectl lines), and the training
 * deployer of other courses is left out: its role and binding would be
 * noise in a module about roles and bindings.
 */
export function cluster(o: { files?: Record<string, string>; namespaces?: string[]; manifests?: string[]; kubectl?: string[]; namespace?: string } = {}): TerminalSetup {
  const ns = (o.namespaces ?? []).map((n) => `apiVersion: v1\nkind: Namespace\nmetadata:\n  name: ${n}\n`);
  const manifests = [...ns, ...(o.manifests ?? [])];
  return {
    hostname: 'laptop',
    ...(o.files ? { files: Object.entries(o.files).map(([path, content]) => ({ path: `~/${path}`, content })) } : {}),
    ext: { k8s: { trainingDeployer: false, ...(manifests.length ? { manifests } : {}), ...(o.kubectl ? { kubectl: o.kubectl } : {}), ...(o.namespace ? { namespace: o.namespace } : {}) } },
  } as TerminalSetup;
}

/** A hands-on step of a theory lesson: a Kubernetes terminal with its goals. */
export function step(id: string, setup: TerminalSetup, tasks: Task[], intro?: Bi): TerminalSection {
  return { id, kind: 'terminal', step: 'try', machine: 'sim', setup, tasks, ...(intro ? { intro } : {}) };
}

/**
 * The task stays in the simulator in the tab. On the company's server it
 * either runs (`server: true`) or stays in the simulator with its own reason.
 */
export const simOnly = (ru: string, en: string, server: true | [string, string]): RealSupport => ({ simOnly: bi(ru, en), onServer: server === true ? true : { simOnly: bi(server[0], server[1]) } });

/**
 * Pod Security Admission tasks on the company's server: the server lab labels
 * every namespace privileged and puts the labels back on each poll, so a
 * learner's pod-security labels do not hold there.
 */
export const PSA_REAL = (images?: string[]): RealSupport => ({
  ...(images ? { images } : {}),
  notOnServer: bi(
    'На сервере компании учебная среда сама ставит всем пространствам имён уровень privileged и возвращает его при каждой проверке, поэтому метки Pod Security Admission там не держатся. Это задание проверяется в симуляторе и на настоящем кластере в браузере.',
    'On the company’s server the lab itself sets the privileged level on every namespace and puts it back on each check, so Pod Security Admission labels do not hold there. This task is checked in the simulator and on the real cluster in the browser.',
  ),
});

export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

export const summary = (ru: string, en: string): Section => ({ id: 'summary', kind: 'callout', tone: 'note', step: 'review', title: bi('Итог урока', 'Lesson summary'), body: bi(ru, en) });

// ── facts ──

export const k8s = (f: Facts | undefined) => (f as unknown as { k8s?: K8sFacts } | undefined)?.k8s;
export const objs = (f: Facts | undefined, kind: string, ns?: string): Obj[] => (k8s(f)?.objects ?? []).filter((o) => o.kind === kind && (ns === undefined || o.metadata?.namespace === ns));
export const obj = (f: Facts | undefined, kind: string, name: string, ns?: string): Obj | undefined => objs(f, kind, ns).find((o) => o.metadata?.name === name);
export const nsLabels = (f: Facts | undefined, ns: string): Record<string, string> => obj(f, 'Namespace', ns)?.metadata?.labels ?? {};

const GROUP: Record<string, string> = { deployments: 'apps', replicasets: 'apps', statefulsets: 'apps', daemonsets: 'apps', roles: 'rbac.authorization.k8s.io', rolebindings: 'rbac.authorization.k8s.io' };

/**
 * Would RBAC let `user` (with `groups`) do `verb` on `resource` in `ns`? The
 * simulator's authorizer over the RBAC objects of the facts, so the answer
 * is the one `kubectl auth can-i` gives on either engine.
 */
export function may(f: Facts | undefined, user: string, verb: string, resource: string, ns?: string, groups: string[] = []): boolean {
  if (!f) return false;
  const objects = k8s(f)?.objects ?? [];
  const store = {
    list: (kind: string, n?: string) => objects.filter((o) => o.kind === kind && (n === undefined || o.metadata?.namespace === n)),
    get: (kind: string, n: string | undefined, name: string) => objects.find((o) => o.kind === kind && o.metadata?.name === name && (n === undefined || o.metadata?.namespace === n)),
  } as unknown as Cluster;
  return canI(store, identity(user, groups), verb, resource, GROUP[resource] ?? '', ns);
}
export const sa = (ns: string, name: string) => `system:serviceaccount:${ns}:${name}`;

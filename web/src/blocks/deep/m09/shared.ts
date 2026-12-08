// Helpers of the module-9 lessons (the pattern of modules 3 and 8). The
// practice of the module runs in Kubernetes terminals: either a root shell
// on cp-1, the control-plane node of a kubeadm cluster in the simulator
// (ext.nodeops: kubeadm, etcdctl, etcdutl, openssl, the kubelet as a
// systemd service), or a workstation with kubectl that the real cluster
// in the tab can take over. Each hands-on step is its own terminal with its
// own starting state.

import { bi, type Bi } from '../../../core/i18n';
import type { Facts, RealSupport, Section, Task, TerminalSection, TerminalSetup } from '../../../core/types';
import { KUBELET_CONFIG } from '../../../engine/kube-lite/nodeops/files';
import type { NodeOpsSetup } from '../../../engine/kube-lite/nodeops/state';
import { M09_DIAGRAMS } from './diagrams';
import { M09_EXPLAINERS } from './explainers';
import { M09_INTROS } from './explainers/intros';

const KNOWN = new Set([...M09_EXPLAINERS, ...M09_DIAGRAMS].map((e) => e.id));

export const text = (id: string, ru: string, en: string, step: 'hook' | 'explain' | 'look' | 'review' = 'explain'): Section => ({ id, kind: 'text', step, body: bi(ru, en) });

/** An instruction for the learner (how to run a step), in the interface type. */
export const howto = (id: string, ru: string, en: string): Section => ({ id, kind: 'text', step: 'try', role: 'howto', body: bi(ru, en) });

/** A text figure in a code fence; the English one defaults to the Russian. */
export function figure(id: string, ru: string, en: string = ru): Section {
  const fence = (art: string) => '```\n' + art.replace(/^\n/, '').replace(/\s+$/, '') + '\n```';
  return { id, kind: 'text', step: 'explain', body: { ru: fence(ru), en: fence(en) } };
}

/** A living model or a structural diagram with its intro (from intros.ts) and its how-to panel. */
export function look(key: string, id: string): Section[] {
  const words = M09_INTROS[id];
  if (!KNOWN.has(id) || !words) return [];
  return [
    { id: `${key}-intro`, kind: 'text', step: 'look', body: words.intro },
    { id: key, kind: 'explainer', step: 'look', explainer: id, howto: words.howto },
  ];
}

/** The root shell on cp-1, the control-plane node of a kubeadm cluster of `version` (three nodes: cp-1, worker-1, worker-2). */
export function node(o: NodeOpsSetup & { manifests?: string[]; kubectl?: string[]; files?: Record<string, string>; script?: string[] }): TerminalSetup {
  const { manifests, kubectl, files, script, ...ops } = o;
  return {
    hostname: 'cp-1',
    user: 'root',
    cwd: '/root',
    ...(script ? { script } : {}),
    ...(files ? { files: Object.entries(files).map(([path, content]) => ({ path: path.startsWith('/') ? path : `/root/${path}`, content })) } : {}),
    ext: {
      k8s: { kubeadmVersion: (o.kubelets?.['cp-1'] ?? o.version), controlPlaneTaint: true, ...(manifests ? { manifests } : {}), ...(kubectl ? { kubectl } : {}) },
      nodeops: ops,
    },
  } as TerminalSetup;
}

/** The kubelet configuration of cp-1 with one mistake a colleague made: a wrong runtime socket, client CA file or static pod directory. */
export function brokenKubelet(kind: 'socket' | 'ca' | 'static'): string {
  const [from, to] = {
    socket: ['containerRuntimeEndpoint: unix:///var/run/containerd/containerd.sock', 'containerRuntimeEndpoint: unix:///var/run/containerd/containerd.socket'],
    ca: ['clientCAFile: /etc/kubernetes/pki/ca.crt', 'clientCAFile: /etc/kubernetes/pki/ca.pem'],
    static: ['staticPodPath: /etc/kubernetes/manifests', 'staticPodPath: /etc/kubernetes/manifest'],
  }[kind];
  return KUBELET_CONFIG.replace(from, to);
}

/** A workstation with kubectl and a cluster: the simulator, or the real cluster in the tab. */
export function laptop(o: { files?: Record<string, string>; manifests?: string[]; kubectl?: string[] } = {}): TerminalSetup {
  return {
    hostname: 'laptop',
    ...(o.files ? { files: Object.entries(o.files).map(([path, content]) => ({ path: `~/${path}`, content })) } : {}),
    ext: { k8s: { ...(o.manifests ? { manifests: o.manifests } : {}), ...(o.kubectl ? { kubectl: o.kubectl } : {}) } },
  } as TerminalSetup;
}

/** A hands-on step of a theory lesson: a Kubernetes terminal with its goals. */
export function step(id: string, setup: TerminalSetup, tasks: Task[], intro?: Bi): TerminalSection {
  return { id, kind: 'terminal', step: 'try', machine: 'sim', setup, tasks, ...(intro ? { intro } : {}) };
}

/**
 * Work on the node itself stays in the simulator: the real cluster in the
 * tab is kube.wasm (its etcd is in memory, there are no kubeadm files to
 * reach), and the company's cluster is not to be broken by a lesson.
 */
export const ON_NODE: RealSupport = {
  simOnly: bi(
    'Задание выполняется на управляющем узле кластера kubeadm, а в настоящем кластере во вкладке нет ни kubeadm, ни файлов узла, и его etcd хранит данные в памяти, поэтому задание проверяется в симуляторе. На настоящем кластере те же команды выполняют от root на управляющем узле, зайдя на него по ssh.',
    'The task runs on the control-plane node of a kubeadm cluster, and the real cluster in the tab has neither kubeadm nor the node’s files: its etcd keeps the data in memory, so the task is checked in the simulator. On a real cluster the same commands are run as root on the control-plane node over ssh.',
  ),
  onServer: {
    simOnly: bi(
      'Задание выполняется от root на управляющем узле, а на узлы кластера компании так не заходят: они неизменяемые и управляются через API, поэтому задание проверяется в симуляторе. Те же команды выполняют на учебном кластере kubeadm.',
      'The task runs as root on the control-plane node, and nobody logs in to the company’s nodes that way: they are immutable and managed through an API, so the task is checked in the simulator. The same commands are run on a training kubeadm cluster.',
    ),
  },
};

export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

export const summary = (ru: string, en: string): Section => ({ id: 'summary', kind: 'callout', tone: 'note', step: 'review', title: bi('Итог урока', 'Lesson summary'), body: bi(ru, en) });

// ── reading the facts ──

type Node9 = { name: string; ready: boolean; version: string; roles: string[]; osImage?: string };
type Obj9 = { kind: string; metadata?: { name?: string; namespace?: string; uid?: string; labels?: Record<string, string> }; spec?: Record<string, any>; status?: Record<string, any>; type?: string; data?: Record<string, string> };

export const k8s = (f: Facts | undefined) => (f as unknown as { k8s?: { objects?: Obj9[]; nodes?: Node9[]; components?: Record<string, boolean>; deployments?: { ns: string; name: string; ready: number; replicas: number }[] } })?.k8s ?? {};
export const nodeOf = (f: Facts | undefined, name: string) => (k8s(f).nodes ?? []).find((n) => n.name === name);
export const objects = (f: Facts | undefined) => k8s(f).objects ?? [];
export const find = (f: Facts | undefined, kind: string, name: string, ns?: string) => objects(f).find((o) => o.kind === kind && o.metadata?.name === name && (!ns || (o.metadata?.namespace ?? 'default') === ns));
export const deployment = (f: Facts | undefined, ns: string, name: string) => (k8s(f).deployments ?? []).find((d) => d.ns === ns && d.name === name);
export const nodeFacts = (f: Facts | undefined) =>
  (f as unknown as { node?: { version: string; kubeadm: string; dataDir: string; now: number; certs: Record<string, { valid: boolean; notAfter: number }>; serving: boolean; controllers: boolean; admin: boolean; snapshots: string[]; abrupt: string[]; restored: boolean; kubeletSince: number } })?.node;
/** kubectl on cp-1 works: the API server is up and both its own and the admin's certificates are valid. */
export const apiWorks = (f: Facts | undefined) => {
  const n = nodeFacts(f);
  return !!n && n.serving && n.admin && !!k8s(f).components?.apiserver && !!k8s(f).components?.etcd;
};
/** Every node is Ready and schedulable. */
export const allReady = (f: Facts | undefined) => {
  const nodes = k8s(f).nodes ?? [];
  return nodes.length > 0 && nodes.every((n) => n.ready) && !objects(f).some((o) => o.kind === 'Node' && o.spec?.unschedulable);
};

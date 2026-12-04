// Helpers of the module-3 lessons. The practice of the module runs in
// Kubernetes terminals (section kind 'terminal' with ext.k8s): the simulator
// by default and, where the browser can run it, the real control plane of
// Kubernetes 1.37 in the tab (kube.wasm). Each hands-on step is its own small
// terminal with its own starting state, so the real cluster can be moved
// from one step to the next and returns to that step's start.

import { bi, type Bi } from '../../../core/i18n';
import type { RealSupport, Section, Task, TerminalSection, TerminalSetup } from '../../../core/types';
import { diagrams } from '../diagrams';
import { m03Explainers } from './explainers';

const KNOWN = new Set([...m03Explainers, ...diagrams].map((e) => e.id));

export const text = (id: string, ru: string, en: string, step: 'hook' | 'explain' | 'look' | 'review' = 'explain'): Section => ({ id, kind: 'text', step, body: bi(ru, en) });

/** An instruction for the presenter or the learner (how to run a step), in the UI type. */
export const howto = (id: string, ru: string, en: string): Section => ({ id, kind: 'text', step: 'try', role: 'howto', body: bi(ru, en) });

/** A text figure in a code fence; the English one defaults to the Russian. */
export function figure(id: string, ru: string, en: string = ru): Section {
  const fence = (art: string) => '```\n' + art.replace(/^\n/, '').replace(/\s+$/, '') + '\n```';
  return { id, kind: 'text', step: 'explain', body: { ru: fence(ru), en: fence(en) } };
}

/** A living model or a structural diagram with its intro before it and its how-to panel. */
export function look(key: string, id: string, intro: Bi, howtoText: Bi, caption?: Bi): Section[] {
  if (!KNOWN.has(id)) return [];
  return [
    { id: `${key}-intro`, kind: 'text', step: 'look', body: intro },
    { id: key, kind: 'explainer', step: 'look', explainer: id, howto: howtoText, ...(caption ? { caption } : {}) },
  ];
}

/** The terminal setup of a step: the training laptop with kubectl and a cluster; files go to the home directory. */
export function cluster(o: { files?: Record<string, string>; manifests?: string[]; kubectl?: string[]; namespace?: string; components?: Record<string, boolean> } = {}): TerminalSetup {
  return {
    hostname: 'laptop',
    ...(o.files ? { files: Object.entries(o.files).map(([path, content]) => ({ path: `~/${path}`, content })) } : {}),
    ext: { k8s: { ...(o.manifests ? { manifests: o.manifests } : {}), ...(o.kubectl ? { kubectl: o.kubectl } : {}), ...(o.namespace ? { namespace: o.namespace } : {}), ...(o.components ? { components: o.components } : {}) } },
  } as TerminalSetup;
}

/** A hands-on step of a theory lesson: a Kubernetes terminal with its goals. */
export function step(id: string, setup: TerminalSetup, tasks: Task[], intro?: Bi): TerminalSection {
  return { id, kind: 'terminal', step: 'try', machine: 'sim', setup, tasks, ...(intro ? { intro } : {}) };
}

/** The tasks need the real API, which the simulator does not model. */
export const realOnly = (ru: string, en: string): RealSupport => ({ realOnly: bi(ru, en) });
/**
 * The task stays in the simulator in the tab. On the company's server it
 * either runs (`server: true`) or stays in the simulator with its own reason.
 */
export const simOnly = (ru: string, en: string, server: true | [string, string]): RealSupport => ({ simOnly: bi(ru, en), onServer: server === true ? true : { simOnly: bi(server[0], server[1]) } });

/** How the simulator's `cluster stop|start|status` is done on a real kubeadm cluster. */
export const REAL_CP: [string, string] = [
  'Команда `cluster` есть только в симуляторе. В кластере, установленном kubeadm, kube-controller-manager и kube-scheduler — статические поды: kubelet узла управляющего слоя запускает их по файлам в `/etc/kubernetes/manifests`. Их состояние показывает `kubectl -n kube-system get pods`, а если API-сервер не отвечает — `crictl ps` на этом узле. Чтобы остановить такую программу, её файл убирают из каталога, а чтобы запустить — возвращают.',
  'The `cluster` command exists only in the simulator. In a cluster installed with kubeadm, kube-controller-manager and kube-scheduler are static pods: the kubelet of the control-plane node runs them from the files in `/etc/kubernetes/manifests`. `kubectl -n kube-system get pods` shows their state, and if the API server does not answer, `crictl ps` on that node does. To stop such a program its file is moved out of the directory, and to start it the file is put back.',
];

/** Why stopping control-plane programs stays in the simulator on a shared cluster. */
export const SHARED_CP: [string, string] = [
  'Останавливать программы управляющего слоя на общем кластере компании нельзя, поэтому это задание всегда идёт в симуляторе.',
  'Control-plane programs of the company’s shared cluster must not be stopped, so this task always runs in the simulator.',
];

export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

export const summary = (ru: string, en: string): Section => ({ id: 'summary', kind: 'callout', tone: 'note', step: 'review', title: bi('Итог урока', 'Lesson summary'), body: bi(ru, en) });

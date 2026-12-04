// Helpers of module 4 «Нагрузки и планирование» of the Kubernetes Deep Dive
// course. The practice of this module runs on a Kubernetes cluster: the
// kube-lite simulator by default, and the real cluster in the tab or on the
// company's server where the task allows it (terminal sections with
// `ext.k8s`, the engine switch of app/terminal-section.ts). Every hands-on
// step is its own terminal with a setup that recreates the state it needs,
// so a step never depends on what the learner did in another one; the
// module's practice lesson reuses the same setups and tasks from scratch.

import { bi, type Bi } from '../../../core/i18n';
import type { Facts, Lesson, Level, Section, Task, TerminalSection, TerminalSetup } from '../../../core/types';
import type { K8sFacts } from '../../../engine/kube-lite/facts';
import type { K8sSetup } from '../../../engine/kube-lite/state';
import type { Obj } from '../../../engine/kube-lite/util';
import { nodeNamed } from '../../../engine/kube-lite/real-facts';
import { lastOutput } from '../../../core/check';
import { DEEP_CONCEPTS } from '../concepts';
import { ENTITIES } from './concepts';

// ── concepts of modules 2 and 3 ─────────────────────────────────────────

/**
 * Concepts of modules 2 and 3, built in parallel with this one. A lesson
 * lists them in `uses` only once they are registered, so the course order
 * test stays green before and after those modules land.
 */
export const EARLIER = [
  // module 3 (ids reported to the lead; deep.controller is the cgroup controller of module 1)
  'deep.reconcile', 'deep.deployment', 'deep.replicaset', 'deep.scheduler', 'deep.label', 'deep.selector', 'deep.owner-reference', 'deep.api-object',
  // module 2
  'deep.readiness', 'deep.probe', 'deep.restart-policy', 'deep.grace-period', 'deep.event',
];

export function prior(...ids: string[]): string[] {
  return ids.filter((id) => DEEP_CONCEPTS.some((c) => c.id === id) || ENTITIES.some((c) => c.id === id));
}

// ── sections ────────────────────────────────────────────────────────────

export const text = (id: string, ru: string, en: string, step: 'hook' | 'explain' | 'look' | 'review' = 'explain', levels?: Level[]): Section => ({ id, kind: 'text', step, body: bi(ru, en), ...(levels ? { levels } : {}) });

/** The instruction panel of a model or a terminal: what to press and where to look. */
export const howto = (id: string, ru: string, en: string): Section => ({ id, kind: 'text', step: 'look', role: 'howto', body: bi(ru, en) });

/** A fenced text figure, the same in both languages unless `en` is given. */
export function figure(id: string, ru: string, en = ru, levels?: Level[]): Section {
  const fence = (art: string) => '```\n' + art.replace(/^\n/, '').replace(/\s+$/, '') + '\n```';
  return { id, kind: 'text', step: 'explain', body: { ru: fence(ru), en: fence(en) }, ...(levels ? { levels } : {}) };
}

/** A living model or a structural diagram with the lead's text before it and the instruction panel. */
export function model(id: string, explainer: string, intro: Bi, how: Bi, caption?: Bi, levels?: Level[]): Section[] {
  return [
    { id: `${id}-intro`, kind: 'text', step: 'look', body: intro, ...(levels ? { levels } : {}) },
    { id, kind: 'explainer', step: 'look', explainer, howto: how, ...(caption ? { caption } : {}), ...(levels ? { levels } : {}) },
  ];
}

/** A hands-on step: a terminal on a cluster of its own. */
export function term(id: string, setup: TerminalSetup, tasks: Task[], intro: Bi, levels?: Level[]): TerminalSection {
  return { id, kind: 'terminal', step: 'practice', machine: 'sim', setup, tasks, intro, ...(levels ? { levels } : {}) };
}

export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

/** The last section of a theory lesson: the way to the module's practice lesson. */
export function practice(): Section {
  return {
    id: 'practice',
    kind: 'callout',
    tone: 'note',
    step: 'review',
    title: bi('Практика модуля', 'The module’s practice'),
    body: bi(
      'Задания ко всем урокам модуля, с нуля и без готовых команд, собраны в [практике модуля](#/lesson/deep.m04.practice), а в конце модуля ждут лабораторные, квиз и экзамен.',
      'Tasks for every lesson of the module, from scratch and without ready commands, are gathered in [the module’s practice](#/lesson/deep.m04.practice), and the labs, the quiz and the exam wait at the end of the module.',
    ),
  };
}

// ── setups ──────────────────────────────────────────────────────────────

export const file = (path: string, content: string) => ({ path, content });

/** A terminal on the learner's laptop with a cluster. */
export function cluster(k8s: K8sSetup, files: { path: string; content: string }[] = []): TerminalSetup {
  return { hostname: 'laptop', files, ext: { k8s } };
}

// ── reading the cluster ─────────────────────────────────────────────────

export const k8s = (f: Facts): K8sFacts => (f as unknown as { k8s?: K8sFacts }).k8s ?? ({ env: 'sim', objects: [], pods: [], nodes: [], deployments: [], services: [] } as K8sFacts);
export const objs = (f: Facts, kind: string, ns = 'default'): Obj[] => k8s(f).objects.filter((o) => o.kind === kind && (o.metadata?.namespace ?? '') === (ns === '*' ? o.metadata?.namespace ?? '' : kind === 'Node' || kind === 'PriorityClass' ? '' : ns));
export const obj = (f: Facts, kind: string, name: string, ns = 'default'): Obj | undefined => objs(f, kind, ns).find((o) => o.metadata.name === name);
export const cond = (o: Obj | undefined, type: string): Obj | undefined => (o?.status?.conditions ?? []).find((c: Obj) => c.type === type);
export const live = (p: Obj) => !p.metadata.deletionTimestamp && p.status?.phase !== 'Succeeded' && p.status?.phase !== 'Failed';
export const ready = (p: Obj) => live(p) && cond(p, 'Ready')?.status === 'True';
export const imageOf = (o: Obj | undefined): string => (o?.spec?.template?.spec ?? o?.spec)?.containers?.[0]?.image ?? '';
/** Pods whose name starts with `prefix-` (a workload's pods) in a namespace. */
export const podsOf = (f: Facts, prefix: string, ns = 'default'): Obj[] => objs(f, 'Pod', ns).filter((p) => p.metadata.name.startsWith(`${prefix}-`));
export const ownerKind = (o: Obj): string => (o.metadata.ownerReferences ?? []).find((r: Obj) => r.controller)?.kind ?? '';
export const owner = (o: Obj): string => (o.metadata.ownerReferences ?? []).find((r: Obj) => r.controller)?.name ?? '';
/** The node the simulator calls `name`, as the engine of these facts names it. */
export const nodeName = (f: Facts, name: string) => nodeNamed(k8s(f), name);
export const nodeObj = (f: Facts, sim: string) => obj(f, 'Node', nodeName(f, sim), '');
/** What the learner's last command printed (never the typed line). */
export const printed = (f: Facts): string => lastOutput(f);

// ── practice lessons at the end of the module ───────────────────────────

/**
 * The module's consolidated practice (deep.m04.practice): one key task of every
 * theory lesson, with the way back to all of them. The labs, which practise one
 * lesson each, use practiceLesson() of ../practice.
 */
export function modulePractice(p: { id: string; title: Bi; summary: Bi; intro: Bi; theory: { id: string; title: Bi }[]; minutes: number; sources: Lesson['sources']; sections: Section[] }): Lesson {
  const links = (lang: 'ru' | 'en') => p.theory.map((t) => (lang === 'ru' ? `[«${t.title.ru}»](#/lesson/${t.id})` : `[“${t.title.en}”](#/lesson/${t.id})`)).join(', ');
  return {
    id: p.id,
    block: 'deep',
    title: p.title,
    summary: p.summary,
    introduces: [],
    uses: [],
    tier: 'core',
    minutes: p.minutes,
    sources: p.sources,
    sections: [
      { id: 'intro', kind: 'text', step: 'hook', body: p.intro },
      { id: 'theory', kind: 'callout', tone: 'note', step: 'hook', body: bi(`Теория — в ${p.theory.length > 1 ? 'уроках' : 'уроке'} ${links('ru')}.`, `The theory is in the ${p.theory.length > 1 ? 'lessons' : 'lesson'} ${links('en')}.`) },
      ...p.sections,
    ],
  };
}

// Hidden course «Kubernetes Deep Dive», module 1 «Контейнеризация изнутри»
// (text: ~/projects/damn-academy/deep/module-01/text-*.ru.md). Every lesson
// is a run of short portions — a few paragraphs of the lead's text, then a
// step on the lesson's real machine (widget deep.step, one machine per
// lesson), an explainer or a mini-quiz — so that the module can be taught
// live, portion by portion. The consolidated tasks, the hand-made container
// and the homework labs live in the trainer course `training`. Not on the
// route map and not in the catalog yet (hidden: true); reachable by
// #/course/deep.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, CourseModule, Lesson, QuizItem } from '../../core/types';
import { lazyWidget } from '../../engine/v86/lazy';
import { DEEP_CONCEPTS } from './concepts';
import { diagrams } from './diagrams';
import { explainers } from './explainers';
import { S } from './sources';
import { intro, INTRO_QUIZ } from './l0-intro';
import { ns, NS_QUIZ } from './l1-ns';
import { pid1, PID1_QUIZ } from './l2-pid1';
import { rootfs, ROOTFS_QUIZ } from './l3-rootfs';
import { boundaries, BOUNDARIES_QUIZ } from './l4-boundaries';
import { cgroups, CGROUPS_QUIZ } from './l5-cgroups';
import { net, NET_QUIZ } from './l6-net';
import { runtime, RUNTIME_QUIZ } from './l7-runtime';
import { hardening, HARDENING_QUIZ } from './l8-hardening';
import { byHand } from './l9-by-hand';
import { M05_EXAMS, M05_LESSONS, M05_MODULES, M05_QUIZ } from './m05';

// Every concept is in its lesson's `introduces`, also when the lesson's
// portions do not link it, so that its card is in the glossary from there on.
const withConcepts = (l: Lesson): Lesson => {
  const own = DEEP_CONCEPTS.filter((c) => c.introducedIn === l.id && !l.introduces.includes(c.id)).map((c) => c.id);
  // Course cards and the lesson lede show the summary as plain text: no code marks.
  const plain = (s: string) => s.replace(/`/g, '');
  const summary = l.summary && bi(plain(l.summary.ru), plain(l.summary.en));
  return { ...l, introduces: [...l.introduces, ...own], ...(summary ? { summary } : {}) };
};

export const DEEP_LESSONS: Lesson[] = [intro, ns, pid1, rootfs, cgroups, net, boundaries, runtime, hardening, byHand, ...M05_LESSONS].map(withConcepts);
export const DEEP_QUIZ: QuizItem[] = [...INTRO_QUIZ, ...NS_QUIZ, ...PID1_QUIZ, ...ROOTFS_QUIZ, ...BOUNDARIES_QUIZ, ...CGROUPS_QUIZ, ...NET_QUIZ, ...RUNTIME_QUIZ, ...HARDENING_QUIZ, ...M05_QUIZ];

// Module 1 «Контейнеризация изнутри» is taught live in sessions of about 60–90
// minutes (lesson minutes are the live-teaching estimate); a course module is
// one session.
const SESSIONS: [string, string, Lesson[]][] = [
  ['Модуль 1, занятие 1. Контейнер с хоста и пространства имён', 'Module 1, session 1. The container from the host and namespaces', [intro, ns]],
  ['Модуль 1, занятие 2. Процесс номер 1 и корень контейнера', 'Module 1, session 2. PID 1 and the container’s root', [pid1, rootfs]],
  ['Модуль 1, занятие 3. Контрольные группы', 'Module 1, session 3. Control groups', [cgroups]],
  ['Модуль 1, занятие 4. Сеть контейнера', 'Module 1, session 4. The container network', [net]],
  ['Модуль 1, занятие 5. Границы изоляции и среда запуска', 'Module 1, session 5. Isolation boundaries and the runtime', [boundaries, runtime]],
  ['Модуль 1, занятие 6. Защита контейнера и контейнер своими руками', 'Module 1, session 6. Container hardening and a container by hand', [hardening, byHand]],
];
export const DEEP_MODULES: CourseModule[] = [...SESSIONS.map(([ru, en, ls]) => ({ title: bi(ru, en), lessons: ls.map((l) => l.id) })), ...M05_MODULES];

const block: Block = {
  id: 'deep',
  order: 1010,
  hidden: true,
  title: bi('Kubernetes Deep Dive', 'Kubernetes Deep Dive'),
  summary: bi(
    'Контейнер — это обычный процесс Linux в своих пространствах имён, со своей контрольной группой, своим корнем из слоёв образа и урезанными полномочиями. Пространства имён решают, что процесс видит, а ядро при этом остаётся общим. Контрольные группы решают, сколько процесс потребляет, и отсюда статус OOMKilled и троттлинг. Пара veth и мост выводят пакеты контейнера наружу, и так же сеть приходит в под. Docker и Kubernetes в конце концов вызывают runc, а runc делает то же, что вы сделали руками.',
    'A container is an ordinary Linux process in its own namespaces, with its own cgroup, its own root built from image layers and trimmed capabilities. Namespaces decide what the process sees, while the kernel stays shared. Cgroups decide how much the process uses, and that is where the OOMKilled status and throttling come from. A veth pair and a bridge carry the container’s packets out, and the network reaches a pod the same way. Docker and Kubernetes in the end call runc, and runc does what you have done by hand.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Работаете с Linux и запускали контейнеры в Docker', 'You work with Linux and have run containers in Docker'),
    intermediate: bi('Пользуетесь Docker и Kubernetes каждый день', 'You use Docker and Kubernetes every day'),
    experienced: bi('Разбираете неисправности контейнеров на узлах кластера', 'You debug container faults on cluster nodes'),
  },
  modules: DEEP_MODULES,
  lessons: DEEP_LESSONS.map((l) => l.id),
  sources: { en: [S.namespaces, S.cgroupsMan, S.cgroupV2, S.ociRuntime], ru: [S.ruNamespacesWiki, S.ruCgroupsWiki, S.namespaces, S.cgroupV2, S.ociRuntime] },
  placement: [],
};

export default defineModule({
  blocks: [block],
  lessons: DEEP_LESSONS,
  concepts: DEEP_CONCEPTS,
  quiz: DEEP_QUIZ,
  explainers: [...explainers, ...diagrams],
  exams: M05_EXAMS,
  widgets: [lazyWidget('deep.step', async () => (await import('./step/widget')).mountDeepStep)],
});

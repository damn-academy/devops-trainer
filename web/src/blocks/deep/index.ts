// The course «Kubernetes Deep Dive» (plan: ~/projects/damn-academy/deep/
// COURSE-PLAN.ru.md). One course, one course module per module of the plan;
// each module lives in its folder mNN/ and exports its lessons (theory with
// practice inline, practice lessons, the final lesson with the module quiz),
// its quiz bank, its exam and its CourseModule. Shared here: concepts,
// explainers and diagrams, the lab helpers (lab.ts, practice.ts, shared.ts)
// and the step widget. Not in the catalog yet (hidden: true); reachable by
// #/course/deep. How to add a module: ~/projects/damn-academy/deep/STRUCTURE.md.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, CourseModule, Exam, Lesson, QuizItem } from '../../core/types';
import { lazyWidget } from '../../engine/v86/lazy';
import { DEEP_CONCEPTS } from './concepts';
import { diagrams } from './diagrams';
import { explainers } from './explainers';
import { S } from './sources';
import { M01_EXAMS, M01_LESSONS, M01_MODULE, M01_QUIZ } from './m01';
import { M07_EXAMS, M07_EXPLAINERS, M07_LESSONS, M07_MODULE, M07_QUIZ } from './m07';
import { M10_EXAMS, M10_EXPLAINERS, M10_LESSONS, M10_MODULE, M10_QUIZ } from './m10';

// Every concept is in its lesson's `introduces`, also when the lesson's
// portions do not link it, so that its card is in the glossary from there on.
const withConcepts = (l: Lesson): Lesson => {
  const own = DEEP_CONCEPTS.filter((c) => c.introducedIn === l.id && !l.introduces.includes(c.id)).map((c) => c.id);
  // Course cards and the lesson lede show the summary as plain text: no code marks.
  const plain = (s: string) => s.replace(/`/g, '');
  const summary = l.summary && bi(plain(l.summary.ru), plain(l.summary.en));
  return { ...l, introduces: [...l.introduces, ...own], ...(summary ? { summary } : {}) };
};

// Modules in course order: append a module's exports here.
export const DEEP_MODULES: CourseModule[] = [M01_MODULE, M07_MODULE, M10_MODULE];
export const DEEP_LESSONS: Lesson[] = [...M01_LESSONS, ...M07_LESSONS, ...M10_LESSONS].map(withConcepts);
export const DEEP_QUIZ: QuizItem[] = [...M01_QUIZ, ...M07_QUIZ, ...M10_QUIZ];
export const DEEP_EXAMS: Exam[] = [...M01_EXAMS, ...M07_EXAMS, ...M10_EXAMS];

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
  exams: DEEP_EXAMS,
  explainers: [...explainers, ...M07_EXPLAINERS, ...diagrams, ...M10_EXPLAINERS],
  widgets: [lazyWidget('deep.step', async () => (await import('./step/widget')).mountDeepStep)],
});

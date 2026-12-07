// The course «Kubernetes Deep Dive» (plan: ~/projects/damn-academy/deep/
// COURSE-PLAN.ru.md). One course, one course module per module of the plan;
// each module lives in its folder mNN/ and exports its lessons (theory with
// practice inline, practice lessons, the final lesson with the module quiz),
// its quiz bank, its exam and its CourseModule. Shared here: concepts,
// explainers and diagrams, the lab helpers (lab.ts, practice.ts, shared.ts)
// and the step widget. The block is off the profession route map (hidden:
// true); the course is in the catalog at #/course/deep.
// How to add a module: ~/projects/damn-academy/deep/STRUCTURE.md.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, CourseModule, Exam, Lesson, QuizItem } from '../../core/types';
import { lazyWidget } from '../../engine/v86/lazy';
import { DEEP_CONCEPTS } from './concepts';
import { diagrams } from './diagrams';
import { explainers } from './explainers';
import { explainersM06 } from './m06/explainers';
import { S } from './sources';
import { M01_EXAMS, M01_LESSONS, M01_MODULE, M01_QUIZ } from './m01';
import { M02_EXAMS, M02_LESSONS, M02_MODULE, M02_QUIZ, M02_VISUALS } from './m02';
import { M03_EXAMS, M03_EXPLAINERS, M03_LESSONS, M03_MODULE, M03_QUIZ } from './m03';
import { M04_EXAMS, M04_LESSONS, M04_MODULE, M04_QUIZ, explainersM04 } from './m04';
import { M05_EXAMS, M05_LESSONS, M05_MODULE, M05_QUIZ } from './m05';
import { M06_EXAMS, M06_LESSONS, M06_MODULE, M06_QUIZ } from './m06';
import { M07_EXAMS, M07_EXPLAINERS, M07_LESSONS, M07_MODULE, M07_QUIZ } from './m07';
import { M08_EXAMS, M08_EXPLAINERS, M08_LESSONS, M08_MODULE, M08_QUIZ } from './m08';
import { M09_DIAGRAMS, M09_EXAMS, M09_EXPLAINERS, M09_LESSONS, M09_MODULE, M09_QUIZ } from './m09';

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
export const DEEP_MODULES: CourseModule[] = [M01_MODULE, M02_MODULE, M03_MODULE, M04_MODULE, M05_MODULE, M06_MODULE, M07_MODULE, M08_MODULE, M09_MODULE];
export const DEEP_LESSONS: Lesson[] = [...M01_LESSONS, ...M02_LESSONS, ...M03_LESSONS, ...M04_LESSONS, ...M05_LESSONS, ...M06_LESSONS, ...M07_LESSONS, ...M08_LESSONS, ...M09_LESSONS].map(withConcepts);
export const DEEP_QUIZ: QuizItem[] = [...M01_QUIZ, ...M02_QUIZ, ...M03_QUIZ, ...M04_QUIZ, ...M05_QUIZ, ...M06_QUIZ, ...M07_QUIZ, ...M08_QUIZ, ...M09_QUIZ];
export const DEEP_EXAMS: Exam[] = [...M01_EXAMS, ...M02_EXAMS, ...M03_EXAMS, ...M04_EXAMS, ...M05_EXAMS, ...M06_EXAMS, ...M07_EXAMS, ...M08_EXAMS, ...M09_EXAMS];

const block: Block = {
  id: 'deep',
  order: 1010,
  hidden: true,
  title: bi('Kubernetes Deep Dive', 'Kubernetes Deep Dive'),
  summary: bi(
    'Курс разбирает Kubernetes изнутри, от процесса Linux в контейнере до платформы: как устроены под и kubelet, control plane, планировщик и контроллеры нагрузок, сеть, хранение данных, доступ и расширение API. В каждом модуле вы сами проделываете то, что делает кластер, на учебных машинах и кластерах в браузере, а модуль заканчивается экзаменом на свежей машине или кластере.',
    'The course takes Kubernetes apart from the inside, from a Linux process in a container up to a platform: how pods and the kubelet work, the control plane, the scheduler and the workload controllers, networking, storage, access and API extension. In every module you do by hand what the cluster does, on lesson machines and clusters in the browser, and each module ends with an exam on a fresh machine or cluster.',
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
  explainers: [...explainers, ...diagrams, ...M02_VISUALS, ...M03_EXPLAINERS, ...explainersM04, ...explainersM06, ...M07_EXPLAINERS, ...M08_EXPLAINERS, ...M09_EXPLAINERS, ...M09_DIAGRAMS],
  widgets: [
    lazyWidget('deep.step', async () => (await import('./step/widget')).mountDeepStep),
    lazyWidget('deep.operator-lab', async () => (await import('./m08/operator-lab/widget')).mountOperatorLab),
  ],
});

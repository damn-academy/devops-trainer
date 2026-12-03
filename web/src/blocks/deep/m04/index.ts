// Module 4 «Нагрузки и планирование» of the Kubernetes Deep Dive course
// (text: ~/projects/damn-academy/deep/module-04/text-*.ru.md). One course
// module: eight theory lessons with their practice inline, then the module's
// practice, the labs, the module quiz and the module exam. Every hands-on step
// is a terminal on a Kubernetes cluster of its own (the simulator, or the real
// cluster where the task allows it).

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { M04_EXAM, M04_MODULE_QUIZ, m04Quiz } from './exam';
import { LABS } from './labs';
import { m04Practice } from './practice';
import { M04_CONCEPTS } from './concepts';
import { batch, BATCH_QUIZ } from './l-batch';
import { drain, DRAIN_QUIZ } from './l-drain';
import { pressure, PRESSURE_QUIZ } from './l-pressure';
import { priority, PRIORITY_QUIZ } from './l-priority';
import { rollout, ROLLOUT_QUIZ } from './l-rollout';
import { scheduling, SCHEDULING_QUIZ } from './l-scheduling';
import { spread, SPREAD_QUIZ } from './l-spread';
import { stateful, STATEFUL_QUIZ } from './l-stateful';

export { M04_CONCEPTS } from './concepts';
export { explainersM04 } from './explainers';

// Every concept of the module is in its lesson's `introduces`; course cards show the summary without code marks.
const withConcepts = (l: Lesson): Lesson => {
  const plain = (s: string) => s.replace(/`/g, '');
  return {
    ...l,
    introduces: [...l.introduces, ...M04_CONCEPTS.filter((c) => c.introducedIn === l.id && !l.introduces.includes(c.id)).map((c) => c.id)],
    ...(l.summary ? { summary: bi(plain(l.summary.ru), plain(l.summary.en)) } : {}),
  };
};

const THEORY: Lesson[] = [rollout, stateful, batch, scheduling, spread, priority, drain, pressure];
const PRACTICE: Lesson[] = [m04Practice, ...LABS, m04Quiz];

export const M04_LESSONS: Lesson[] = [...THEORY.map(withConcepts), ...PRACTICE];
export const M04_QUIZ: QuizItem[] = [...ROLLOUT_QUIZ, ...STATEFUL_QUIZ, ...BATCH_QUIZ, ...SCHEDULING_QUIZ, ...SPREAD_QUIZ, ...PRIORITY_QUIZ, ...DRAIN_QUIZ, ...PRESSURE_QUIZ, ...M04_MODULE_QUIZ];
export const M04_MODULES: CourseModule[] = [{ title: bi('Модуль 4. Нагрузки и планирование', 'Module 4. Workloads and scheduling'), lessons: M04_LESSONS.map((l) => l.id) }];
export const M04_EXAMS: Exam[] = [M04_EXAM];

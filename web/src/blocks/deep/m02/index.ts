// Module 2 «От контейнера к поду: kubelet и жизнь пода» of the course `deep`
// (text: ~/projects/damn-academy/deep/module-02/). One course module: the
// theory lessons, each with its practice inline on a real Kubernetes node
// (profile lab-kube, scripts/lab-kube), then the practice lessons at the end
// of the module (the four labs), then the module quiz and the module exam.
// The learner first runs pods on one node without a control plane (static
// pods, crictl), then connects the API server and watches what the kubelet
// does: phases, restarts, probes, settings, start and stop order, debugging.
// The presenter layer goes on top as a view. The pattern:
// ~/projects/damn-academy/deep/STRUCTURE.md.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { staticPod, STATIC_POD_QUIZ } from './l1-static-pod';
import { podLife, POD_LIFE_QUIZ } from './l2-pod-life';
import { podConfig, POD_CONFIG_QUIZ } from './l3-pod-config';
import { podOrder, POD_ORDER_QUIZ } from './l4-pod-order';
import { podDebug, POD_DEBUG_QUIZ } from './l5-pod-debug';
import { hwStatic } from './lab-static';
import { hwBroken } from './lab-broken';
import { hwShutdown } from './lab-shutdown';
import { hwNoshell } from './lab-noshell';
import { final, FINAL_QUIZ } from './final';
import { M02_EXAM } from './exam';
import { LESSON_NOTES, MODULE_NOTE, PRESENTER } from './presenter';

export { M02_CONCEPTS } from './concepts';
export { M02_VISUALS } from './visuals';

// The presenter layer goes onto the sections by id and onto the lesson.
const withPresenter = (l: Lesson): Lesson => {
  const notes = PRESENTER[l.id] ?? {};
  const sections = l.sections.map((s) => (notes[s.id] ? { ...s, presenter: notes[s.id] } : s));
  // The lesson's live-teaching estimate is the sum of its main-line portions.
  const minutes = sections.reduce((n, s) => n + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
  return { ...l, sections, ...(minutes ? { minutes } : {}), ...(LESSON_NOTES[l.id] ? { presenter: LESSON_NOTES[l.id] } : {}) };
};

/** Theory lessons, in the order of the course plan. */
export const M02_THEORY: Lesson[] = [staticPod, podLife, podConfig, podOrder, podDebug];
/** Practice lessons at the end of the module: the four labs. */
export const M02_PRACTICE: Lesson[] = [hwStatic, hwBroken, hwShutdown, hwNoshell];

export const M02_LESSONS: Lesson[] = [...M02_THEORY, ...M02_PRACTICE, final].map(withPresenter);
export const M02_QUIZ: QuizItem[] = [...STATIC_POD_QUIZ, ...POD_LIFE_QUIZ, ...POD_CONFIG_QUIZ, ...POD_ORDER_QUIZ, ...POD_DEBUG_QUIZ, ...FINAL_QUIZ];
export const M02_EXAMS: Exam[] = [M02_EXAM];

export const M02_MODULE: CourseModule = {
  title: bi('Модуль 2. От контейнера к поду: kubelet и жизнь пода', 'Module 2. From a container to a pod: the kubelet and the life of a pod'),
  lessons: M02_LESSONS.map((l) => l.id),
  presenter: MODULE_NOTE,
  exam: M02_EXAM.id,
};

// Module 2 «От контейнера к поду: kubelet и жизнь пода» of the hidden course
// Kubernetes Deep Dive (text: ~/projects/damn-academy/deep/module-02/).
// The learner first runs pods on one node without a control plane (static
// pods, crictl), then connects the API server and watches what the kubelet
// does: phases, restarts, probes, settings, start and stop order, debugging.
// The module's lists are kept apart from module 1's and appended in
// ../index.ts.

import { bi } from '../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../core/types';
import { M02_CONCEPTS } from './concepts';
import { staticPod, STATIC_POD_QUIZ } from './l1-static-pod';
import { podLife, POD_LIFE_QUIZ } from './l2-pod-life';
import { podConfig, POD_CONFIG_QUIZ } from './l3-pod-config';
import { podOrder, POD_ORDER_QUIZ } from './l4-pod-order';
import { podDebug, POD_DEBUG_QUIZ } from './l5-pod-debug';
import { M02_VISUALS } from './visuals';
import { m02Practice, M02_LABS } from './practice/lessons';
import { m02Exam, m02Quiz, M02_FINAL_QUIZ } from './practice/final';

export { M02_CONCEPTS, M02_VISUALS };

// Every concept is in its lesson's `introduces`; course cards show the summary as plain text.
const withConcepts = (l: Lesson): Lesson => {
  const own = M02_CONCEPTS.filter((c) => c.introducedIn === l.id && !l.introduces.includes(c.id)).map((c) => c.id);
  const plain = (s: string) => s.replace(/`/g, '');
  const summary = l.summary && bi(plain(l.summary.ru), plain(l.summary.en));
  return { ...l, introduces: [...l.introduces, ...own], ...(summary ? { summary } : {}) };
};

const THEORY: Lesson[] = [staticPod, podLife, podConfig, podOrder, podDebug].map(withConcepts);

/** The module in course order: five lessons with their practice inline, the consolidated practice, the labs, the module quiz and the module exam. */
export const M02_LESSONS: Lesson[] = [...THEORY, m02Practice, ...M02_LABS, m02Quiz, m02Exam];
export const M02_QUIZ: QuizItem[] = [...STATIC_POD_QUIZ, ...POD_LIFE_QUIZ, ...POD_CONFIG_QUIZ, ...POD_ORDER_QUIZ, ...POD_DEBUG_QUIZ, ...M02_FINAL_QUIZ];

export const M02_MODULES: CourseModule[] = [
  { title: bi('Модуль 2. От контейнера к поду: kubelet и жизнь пода', 'Module 2. From a container to a pod: the kubelet and the life of a pod'), lessons: M02_LESSONS.map((l) => l.id) },
];

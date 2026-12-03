// Module 3 «Управляющий слой изнутри» of the course Kubernetes Deep Dive
// (text: ~/projects/damn-academy/deep/module-03/text-*.ru.md). Every lesson
// opens with its core idea in plain words and an everyday picture, then a
// first hands-on step in a Kubernetes terminal (the simulator, or the real
// Kubernetes 1.37 control plane in the tab), then the details, a living model,
// a quiz and the way to the trainer. Live teaching is an optional layer over the module.

import { bi } from '../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../core/types';
import { M03_LABS } from './labs';
import { M03_EXAMS, MODULE_QUIZ, moduleQuiz } from './module-check';
import { apiObjects, API_QUIZ } from './l1-api-objects';
import { k8sNamespaces, NS_QUIZ } from './l2-namespaces';
import { requestPath, REQUEST_QUIZ } from './l3-request';
import { etcdRevisions, ETCD_QUIZ } from './l4-etcd';
import { controllers, CONTROLLERS_QUIZ } from './l5-controllers';
import { owners, OWNERS_QUIZ } from './l6-owners';
import { schedulerBind, SCHEDULER_QUIZ } from './l7-scheduler';
import { leases, LEASES_QUIZ } from './l8-leases';
import { apply, APPLY_QUIZ } from './l9-apply';

export const M03_LESSONS: Lesson[] = [apiObjects, k8sNamespaces, requestPath, etcdRevisions, controllers, owners, schedulerBind, leases, apply];
export const M03_QUIZ: QuizItem[] = [...API_QUIZ, ...NS_QUIZ, ...REQUEST_QUIZ, ...ETCD_QUIZ, ...CONTROLLERS_QUIZ, ...OWNERS_QUIZ, ...SCHEDULER_QUIZ, ...LEASES_QUIZ, ...APPLY_QUIZ, ...MODULE_QUIZ];

// One course module «Модуль 3. Управляющий слой изнутри»: the nine lessons
// with their inline practice, then the four labs, the module quiz and the
// module exam (design/10 §4.1). Live teaching is a layer over it: see
// ~/projects/damn-academy/deep/module-03/presenter-plan.ru.md.
export const M03_ALL: Lesson[] = [...M03_LESSONS, ...M03_LABS, moduleQuiz];
export const M03_MODULE: CourseModule = {
  title: bi('Модуль 3. Управляющий слой изнутри', 'Module 3. The control plane from the inside'),
  lessons: M03_ALL.map((l) => l.id),
};
export { M03_EXAMS };

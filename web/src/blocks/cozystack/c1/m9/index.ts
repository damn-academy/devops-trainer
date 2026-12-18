// Module 9 «Свой кластер Kubernetes» of the course «Cozystack для команд
// приложений» (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md):
// when a team needs its own cluster, with the living model «Два кластера»,
// the labs c1.order-cluster and c1.front-cluster, the cluster from the inside,
// node groups and the quota under them, and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { OWN_CLUSTER_QUIZ, ownCluster } from './l1-own-cluster';
import { INSIDE_CLUSTER_QUIZ, insideCluster } from './l3-inside-cluster';
import { NODE_GROUPS_QUIZ, nodeGroups } from './l5-node-groups';
import { labFrontCluster, labOrderCluster } from './labs';
import { M9_FINAL_QUIZ, m9Final } from './final';

export { M9_CONCEPTS } from './concepts';
export { M9_EXPLAINERS } from './explainers';

export const M9_LESSONS: Lesson[] = [ownCluster, labOrderCluster, insideCluster, labFrontCluster, nodeGroups, m9Final];
export const M9_QUIZ: QuizItem[] = [...OWN_CLUSTER_QUIZ, ...INSIDE_CLUSTER_QUIZ, ...NODE_GROUPS_QUIZ, ...M9_FINAL_QUIZ];
export const M9_MODULE: CourseModule = {
  title: bi('Модуль 9. Свой кластер Kubernetes', 'Module 9. Your own Kubernetes cluster'),
  lessons: M9_LESSONS.map((l) => l.id),
};

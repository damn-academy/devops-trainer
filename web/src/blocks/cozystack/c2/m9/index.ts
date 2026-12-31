// Module 9 «Кластеры Kubernetes клиентов» of the course «Оператор платформы
// Cozystack»: the fleet of customers' clusters, versions and the order of an
// upgrade, the lab c2.cluster-upgrade, node pools with GPUs and HAMi, and the
// module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { FLEET_QUIZ, clusterFleet } from './l1-cluster-fleet';
import { VERSIONS_QUIZ, versionsUpgrades } from './l2-versions-upgrades';
import { labClusterUpgrade } from './lab-cluster-upgrade';
import { GROUPS_QUIZ, nodeGroupsGpu } from './l4-node-groups-gpu';
import { M9_FINAL_QUIZ, m9Final } from './final';

export { M9_CONCEPTS } from './concepts';

export const M9_LESSONS: Lesson[] = [clusterFleet, versionsUpgrades, labClusterUpgrade, nodeGroupsGpu, m9Final];
export const M9_QUIZ: QuizItem[] = [...FLEET_QUIZ, ...VERSIONS_QUIZ, ...GROUPS_QUIZ, ...M9_FINAL_QUIZ];
export const M9_MODULE: CourseModule = {
  title: bi('Модуль 9. Кластеры Kubernetes клиентов', 'Module 9. Customers’ Kubernetes clusters'),
  lessons: M9_LESSONS.map((l) => l.id),
};

// Module 6 of the course «Основы Cozystack»: storage, networking and node
// failure. Lessons: storage (LINSTOR and DRBD, the classes local and
// replicated, buckets on SeaweedFS), networking and observability (tenant
// ingress, MetalLB, Kube-OVN and Cilium, tenant isolation, monitoring and
// logs in the console), the lab c0.node-maintenance and the module quiz.

import { bi } from '../../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';
import { M6_CONCEPTS } from './concepts';
import { M6_FINAL_QUIZ, m6Final } from './final';
import { LAB_NODE_QUIZ, labNodeMaintenance } from './lab-node';
import { STORAGE_QUIZ, storage } from './l1-storage';
import { NET_QUIZ, networkObservability } from './l2-network';

export { M6_CONCEPTS };
export const M6_LESSONS: Lesson[] = [storage, networkObservability, labNodeMaintenance, m6Final];
export const M6_QUIZ: QuizItem[] = [...STORAGE_QUIZ, ...NET_QUIZ, ...LAB_NODE_QUIZ, ...M6_FINAL_QUIZ];
export const M6_EXPLAINERS: ExplainerReg[] = [];
export const M6_MODULE: CourseModule = {
  title: bi('Модуль 6. Хранилище, сеть и отказ узла', 'Module 6. Storage, networking and node failure'),
  lessons: M6_LESSONS.map((l) => l.id),
};

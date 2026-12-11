// Module 5 of the course «Основы Cozystack»: virtual machines and Kubernetes
// as a service. Lessons: the disk and the machine (VMDisk, VMInstance, CDI,
// virt-launcher, live migration, the VMware comparison), the lab c0.vm,
// tenant Kubernetes (Kamaji, per-cluster etcd, Cluster API worker pools),
// and the module quiz.

import { bi } from '../../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';
import { M5_CONCEPTS } from './concepts';
import { M5_FINAL_QUIZ, m5Final } from './final';
import { K8S_QUIZ, tenantKubernetes } from './l2-kubernetes';
import { VM_QUIZ, vmDiskInstance } from './l1-vm';
import { labVm } from './lab-vm';

export { M5_CONCEPTS };
export const M5_LESSONS: Lesson[] = [vmDiskInstance, labVm, tenantKubernetes, m5Final];
export const M5_QUIZ: QuizItem[] = [...VM_QUIZ, ...K8S_QUIZ, ...M5_FINAL_QUIZ];
export const M5_EXPLAINERS: ExplainerReg[] = [];
export const M5_MODULE: CourseModule = {
  title: bi('Модуль 5. Виртуальные машины и Kubernetes как услуга', 'Module 5. Virtual machines and Kubernetes as a service'),
  lessons: M5_LESSONS.map((l) => l.id),
};

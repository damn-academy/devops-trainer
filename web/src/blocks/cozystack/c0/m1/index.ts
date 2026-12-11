// Module 1 «Что такое платформа для построения облаков» of the course
// «Основы Cozystack» (design: ~/projects/damn-academy/cozystack/C0-DESIGN.ru.md):
// two theory lessons with practice after each idea, the lab c0.first-look and
// the final lesson with the module test.

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';
import { M1_CONCEPTS as CONCEPTS } from './concepts';
import { CLOUD_SERVICES_QUIZ, cloudServices } from './l1-cloud-services';
import { WHY_K8S_QUIZ, whyKubernetes } from './l2-why-kubernetes';
import { LAB_FIRST_LOOK_QUIZ, labFirstLook } from './lab';
import { M1_FINAL_QUIZ, m1Final } from './final';

export const M1_LESSONS: Lesson[] = [cloudServices, whyKubernetes, labFirstLook, m1Final];
export const M1_QUIZ: QuizItem[] = [...CLOUD_SERVICES_QUIZ, ...WHY_K8S_QUIZ, ...LAB_FIRST_LOOK_QUIZ, ...M1_FINAL_QUIZ];
export const M1_CONCEPTS: Concept[] = CONCEPTS;
export const M1_EXPLAINERS: ExplainerReg[] = [];
export const M1_MODULE: CourseModule = {
  title: bi('Модуль 1. Что такое платформа для построения облаков', 'Module 1. What a platform for building clouds is'),
  lessons: M1_LESSONS.map((l) => l.id),
};

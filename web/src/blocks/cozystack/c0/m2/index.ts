// Module 2 of the course «Основы Cozystack»: the layers of the platform.

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';
import { M2_CONCEPTS as CONCEPTS } from './concepts';
import { M2_EXPLAINERS as EXPLAINERS } from './explainers';
import { M2_FINAL_QUIZ, m2Final } from './final';
import { LAYERS_QUIZ, layers } from './l1-layers';
import { PACKAGES_QUIZ, packages } from './l2-packages';
import { VARIANTS_QUIZ, variants } from './l3-variants';
import { LAB_INSPECT_QUIZ, labInspect } from './lab';

export const M2_LESSONS: Lesson[] = [layers, packages, variants, labInspect, m2Final];
export const M2_QUIZ: QuizItem[] = [...LAYERS_QUIZ, ...PACKAGES_QUIZ, ...VARIANTS_QUIZ, ...LAB_INSPECT_QUIZ, ...M2_FINAL_QUIZ];
export const M2_CONCEPTS: Concept[] = CONCEPTS;
export const M2_EXPLAINERS: ExplainerReg[] = EXPLAINERS;
export const M2_MODULE: CourseModule = {
  title: bi('Модуль 2. Слои платформы', 'Module 2. The layers of the platform'),
  lessons: M2_LESSONS.map((l) => l.id),
};

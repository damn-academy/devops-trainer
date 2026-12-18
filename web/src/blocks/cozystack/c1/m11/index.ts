// Module 11 «GitOps в тенанте» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md): Git as the
// source of truth with Flux in cluster front, the labs c1.front-git and
// c1.db-git, and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';
import { GIT_QUIZ, gitSource } from './l1-git-source';
import { labDbGit, labFrontGit } from './labs';
import { M11_FINAL_QUIZ, m11Final } from './final';

export { M11_CONCEPTS } from './concepts';

export const M11_LESSONS: Lesson[] = [gitSource, labFrontGit, labDbGit, m11Final];
export const M11_QUIZ: QuizItem[] = [...GIT_QUIZ, ...M11_FINAL_QUIZ];
export const M11_EXPLAINERS: ExplainerReg[] = [];
export const M11_MODULE: CourseModule = {
  title: bi('Модуль 11. GitOps в тенанте', 'Module 11. GitOps in the tenant'),
  lessons: M11_LESSONS.map((l) => l.id),
};

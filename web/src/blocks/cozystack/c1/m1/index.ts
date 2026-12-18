// Module 1 «Тенант команды» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md): what each access
// level lets the team do, how to sign in, where the quota refuses an order,
// the lab c1.own-tenant and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { RIGHTS_QUIZ, teamRights } from './l1-team-rights';
import { SIGNIN_QUIZ, signIn } from './l2-sign-in';
import { QUOTA_QUIZ, quotaRefusals } from './l3-quota-refusals';
import { labOwnTenant } from './lab';
import { M1_FINAL_QUIZ, m1Final } from './final';

export { M1_CONCEPTS } from './concepts';
export { M1_EXPLAINERS } from './explainers';

export const M1_LESSONS: Lesson[] = [teamRights, signIn, quotaRefusals, labOwnTenant, m1Final];
export const M1_QUIZ: QuizItem[] = [...RIGHTS_QUIZ, ...SIGNIN_QUIZ, ...QUOTA_QUIZ, ...M1_FINAL_QUIZ];
export const M1_MODULE: CourseModule = {
  title: bi('Модуль 1. Тенант команды', 'Module 1. Your team’s tenant'),
  lessons: M1_LESSONS.map((l) => l.id),
};

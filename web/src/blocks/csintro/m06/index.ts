// Module 6 «Функции и абстракция» of csintro (plan: foundations/intro/
// COURSE-PLAN.ru.md, module 6). The course index collects the exports below
// by their names.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import type { CsTask } from '../shared';
import { BABBAGE_EXPLAINERS, BABBAGE_LESSON, BABBAGE_QUIZ, BABBAGE_TASKS } from './babbage';
import { M06_EXAM } from './exam';
import { M06_CORE_LESSONS, M06_FINAL, M06_LAB } from './lessons';
import { M06_QUIZ_ITEMS } from './quiz';
import { EXAM_FN, EXAM_MUT, EXAM_SORTED, LESSON_TASKS } from './tasks';

export const M06_LESSONS: Lesson[] = [...M06_CORE_LESSONS, BABBAGE_LESSON, M06_LAB, M06_FINAL];

export const M06_MODULE: CourseModule = {
  title: bi('Модуль 6. Функции и абстракция', 'Module 6. Functions and abstraction'),
  lessons: M06_LESSONS.map((l) => l.id),
  exam: M06_EXAM.id,
};

export const M06_QUIZ: QuizItem[] = [...M06_QUIZ_ITEMS, ...BABBAGE_QUIZ];
export const M06_EXAMS: Exam[] = [M06_EXAM];
export const M06_TASKS: CsTask[] = [...LESSON_TASKS, ...BABBAGE_TASKS, ...EXAM_FN, ...EXAM_MUT, ...EXAM_SORTED];
export const M06_EXPLAINERS: ExplainerReg[] = [...BABBAGE_EXPLAINERS];

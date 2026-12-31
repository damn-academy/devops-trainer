// Module 1 «Язык схем и первые модели» of the origami course (plan §7,
// module 1): three theory lessons with practice inline, the practice lesson
// on real paper, the final lesson with the module quiz, and the module exam.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { firstFold, FIRST_FOLD_QUIZ } from './first-fold';
import { notation, NOTATION_QUIZ } from './notation';
import { landmarks, LANDMARKS_QUIZ } from './landmarks';
import { labFirstModels } from './lab-first-models';
import { m01Final, M01_FINAL_QUIZ } from './final';
import { M01_EXAM } from './exam';

export { M01_CONCEPTS } from './concepts';

export const M01_LESSONS: Lesson[] = [firstFold, notation, landmarks, labFirstModels, m01Final];
export const M01_QUIZ: QuizItem[] = [...FIRST_FOLD_QUIZ, ...NOTATION_QUIZ, ...LANDMARKS_QUIZ, ...M01_FINAL_QUIZ];
export const M01_EXAMS: Exam[] = [M01_EXAM];

export const M01_MODULE: CourseModule = {
  title: bi('Модуль 1. Язык схем и первые модели', 'Module 1. The language of diagrams and first models'),
  lessons: M01_LESSONS.map((l) => l.id),
  exam: M01_EXAM.id,
};

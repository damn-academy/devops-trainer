// Module 9 «Мокрое складывание, бумага и форма» of the origami course (plan
// §7, module 9, package P5): five theory lessons with practice inline, the
// practice lesson on real paper, the final lesson with the module quiz, and
// the module exam. P0 wires these exports into blocks/origami/index.ts.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { paperLesson, PAPER_QUIZ } from './paper';
import { choosingPaperLesson, CHOOSING_QUIZ } from './choosing-paper';
import { wetFoldingLesson, WET_QUIZ } from './wet-folding';
import { shapingLesson, SHAPING_QUIZ } from './shaping';
import { finishLesson, FINISH_QUIZ } from './finish';
import { m09Lab } from './lab';
import { m09Final, M09_FINAL_QUIZ } from './final';
import { M09_EXAM } from './exam';

export { M09_CONCEPTS } from './concepts';
export { M09_EXPLAINERS } from './microscope';
export { SOURCE_IDS as M09_SOURCE_IDS } from './sources';

export const M09_LESSONS: Lesson[] = [paperLesson, choosingPaperLesson, wetFoldingLesson, shapingLesson, finishLesson, m09Lab, m09Final];
export const M09_QUIZ: QuizItem[] = [...PAPER_QUIZ, ...CHOOSING_QUIZ, ...WET_QUIZ, ...SHAPING_QUIZ, ...FINISH_QUIZ, ...M09_FINAL_QUIZ];
export const M09_EXAMS: Exam[] = [M09_EXAM];

export const M09_MODULE: CourseModule = {
  title: bi('Модуль 9. Мокрое складывание, бумага и форма', 'Module 9. Wet folding, paper and form'),
  lessons: M09_LESSONS.map((l) => l.id),
  exam: M09_EXAM.id,
};

// Module 18 «История и мастера» of the origami course. One course module:
// seven lessons from ceremonial paper to the masters of modern origami, the
// living influence map, the module quiz and the module exam. The history
// cards («Откуда она») live in ../history and are shown both here and on
// model pages.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { ritualPaper, RITUAL_QUIZ } from './l1-ritual-paper';
import { senbazuru1797, SENBAZURU_QUIZ } from './l2-senbazuru';
import { europeFroebel, EUROPE_QUIZ } from './l3-europe-froebel';
import { yoshizawa, YOSHIZAWA_QUIZ } from './l4-yoshizawa';
import { notationHistory, NOTATION_QUIZ } from './l5-notation';
import { mathRevolution, MATH_QUIZ } from './l6-math';
import { masters, MASTERS_QUIZ } from './l7-masters';
import { final, FINAL_QUIZ } from './final';
import { M18_EXAM } from './exam';
import { influenceMap } from './influence-map';
import { M18_CONCEPTS } from './concepts';

export const M18_LESSONS: Lesson[] = [ritualPaper, senbazuru1797, europeFroebel, yoshizawa, notationHistory, mathRevolution, masters, final];
export const M18_QUIZ: QuizItem[] = [...RITUAL_QUIZ, ...SENBAZURU_QUIZ, ...EUROPE_QUIZ, ...YOSHIZAWA_QUIZ, ...NOTATION_QUIZ, ...MATH_QUIZ, ...MASTERS_QUIZ, ...FINAL_QUIZ];
export const M18_EXAMS: Exam[] = [M18_EXAM];
export const M18_EXPLAINERS: ExplainerReg[] = [influenceMap];
export { M18_CONCEPTS };

export const M18_MODULE: CourseModule = {
  title: bi('Модуль 18. История и мастера', 'Module 18. History and masters'),
  lessons: M18_LESSONS.map((l) => l.id),
  exam: M18_EXAM.id,
};

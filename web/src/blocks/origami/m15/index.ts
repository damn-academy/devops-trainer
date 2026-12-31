// Module 15 «Box pleating» of the origami course (course plan §7, package
// P10): the theory lessons with their living models of fold.design, the
// external tool as a «plus» lesson, the practice lesson on real paper, the
// final lesson with the module quiz, and the module exam.

import { spreadCorrect } from '../m14/kit';
import { bi } from '../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../core/types';
import { boxPleatingLesson, BP_QUIZ } from './l1-box-pleating';
import { t225Lesson, T225_QUIZ } from './l2-22-5';
import { bpFlapsLesson, FLAPS_QUIZ } from './l3-bp-flaps';
import { graftingLesson, GRAFT_QUIZ } from './l4-grafting';
import { colourChangeLesson, COLOUR_QUIZ } from './l5-colour-change';
import { bpStudioLesson } from './l6-bp-studio';
import { labBpBase } from './lab-bp-base';
import { final, FINAL_QUIZ } from './final';
import { M15_EXAM, M15_EXAMS } from './exam';

export { M15_CONCEPTS } from './concepts';
export { M15_SOURCES } from './sources';
export { M15_EXAMS };

/** Theory lessons, in the order of the course plan. */
export const M15_THEORY: Lesson[] = [boxPleatingLesson, t225Lesson, bpFlapsLesson, graftingLesson, colourChangeLesson, bpStudioLesson];
/** Practice lessons at the end of the module. */
export const M15_PRACTICE: Lesson[] = [labBpBase];

export const M15_LESSONS: Lesson[] = [...M15_THEORY, ...M15_PRACTICE, final];
export const M15_QUIZ: QuizItem[] = spreadCorrect([...BP_QUIZ, ...T225_QUIZ, ...FLAPS_QUIZ, ...GRAFT_QUIZ, ...COLOUR_QUIZ, ...FINAL_QUIZ]);

export const M15_MODULE: CourseModule = {
  title: bi('Модуль 15. Box pleating', 'Module 15. Box pleating'),
  lessons: M15_LESSONS.map((l) => l.id),
  exam: M15_EXAM.id,
};

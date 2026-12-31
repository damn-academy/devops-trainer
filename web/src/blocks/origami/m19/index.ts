// Module 19 «Итоговый проект» of the origami course: seven project lessons
// and the closing lesson with the module quiz; the module ends with the final
// exam of the course. blocks/origami/index.ts collects these exports
// (request R-P14-5).

import { bi } from '../../../core/i18n';
import type { CourseModule, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { FINAL_EXAM_ID } from '../exams/ids';
import { m19Final, M19_QUIZ } from './final';
import { projectPaper, projectPattern, projectPublish, projectReview, projectStart, projectSteps, projectTree } from './lessons';
import { projectWidget } from './widget';

export const M19_LESSONS: Lesson[] = [projectStart, projectTree, projectPattern, projectSteps, projectPaper, projectReview, projectPublish, m19Final];
export { M19_QUIZ };

export const M19_MODULE: CourseModule = {
  title: bi('Итоговый проект: своя модель', 'Final project: a model of your own'),
  lessons: M19_LESSONS.map((l) => l.id),
  exam: FINAL_EXAM_ID,
};

export const M19_WIDGETS: WidgetReg[] = [projectWidget];

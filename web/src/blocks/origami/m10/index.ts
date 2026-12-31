// Module 10 «Тесселяции» of the origami course (package P8, plan §7). Six
// theory lessons (the grid; the twist; how twists make a mosaic; the Miura
// fold; the waterbomb tessellation; flat and 3D tessellations), one practice
// lesson on real paper, the final lesson with the module quiz and the exam
// origami.exam.m10. The module's own living models are the widgets
// origami.m10.grid-error (lesson origami.grid) and origami.m10.miura (lesson
// origami.miura).
//
// Minutes: 25 + 35 + 35 + 30 + 30 + 25 + 260 (the required practice models)
// + 10 = 450, plus the 30-minute exam: the 8 hours of the plan. The nine
// twists of the practice lesson (120 minutes) are optional.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { gridLesson, GRID_QUIZ } from './l1-grid';
import { twistLesson, TWIST_QUIZ } from './l2-twist';
import { tessellationLesson, TESS_QUIZ } from './l3-tessellation';
import { miuraLesson, MIURA_QUIZ } from './l4-miura';
import { waterbombLesson, WATERBOMB_QUIZ } from './l5-waterbomb';
import { tess3dLesson, TESS3D_QUIZ } from './l6-tess-3d';
import { labTessellations } from './lab';
import { finalM10, FINAL_QUIZ } from './final';
import { M10_EXAM } from './exam';
import { gridErrorWidget } from './widgets/grid-error';
import { miuraWidget } from './widgets/miura';

export { M10_CONCEPTS } from './concepts';
export { M10_EXAM_FOLD_TASKS } from './exam';

export const M10_LESSONS: Lesson[] = [gridLesson, twistLesson, tessellationLesson, miuraLesson, waterbombLesson, tess3dLesson, labTessellations, finalM10];
export const M10_QUIZ: QuizItem[] = [...GRID_QUIZ, ...TWIST_QUIZ, ...TESS_QUIZ, ...MIURA_QUIZ, ...WATERBOMB_QUIZ, ...TESS3D_QUIZ, ...FINAL_QUIZ];
export const M10_EXAMS: Exam[] = [M10_EXAM];
export const M10_WIDGETS: WidgetReg[] = [gridErrorWidget, miuraWidget];

export const M10_MODULE: CourseModule = {
  title: bi('Модуль 10. Тесселяции', 'Module 10. Tessellations'),
  lessons: M10_LESSONS.map((l) => l.id),
  exam: M10_EXAM.id,
};

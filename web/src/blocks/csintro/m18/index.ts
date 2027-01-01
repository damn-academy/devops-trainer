// Module 18 of csintro «Операционная система» (plan, module 18): why an
// operating system is needed and how a request goes down the layers to the
// disk, processes and the scheduler's carousel with system calls, files as
// bytes in a tree of directories with virtual memory as an extra part, the
// final quiz and the module exam. Practice runs on a real Linux machine in
// the browser (widget linux.lab); the exam uses csintro.exam-sys of module 17.
// Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { EXAM_M18 } from './exam';
import { FINAL, FINAL_QUIZ, M18_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-os';
import { L2, L2_QUIZ } from './l2-processes';
import { L3, L3_QUIZ } from './l3-os-memory-files';
import { carouselScene } from './models/carousel';
import { layersScene } from './models/layers';
import { EDITOR_WAIT, ROUND_ROBIN } from './tasks';

export const M18_LESSONS: Lesson[] = [L1, L2, L3, FINAL];

export const M18_MODULE: CourseModule = {
  title: bi('Модуль 18. Операционная система', 'Module 18. The operating system'),
  lessons: M18_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m18',
};

export const M18_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ];

export const M18_EXAMS: Exam[] = [EXAM_M18];

export const M18_TASKS: CsTask[] = [ROUND_ROBIN, EDITOR_WAIT];

export const M18_EXPLAINERS: ExplainerReg[] = [
  scene(layersScene, ['csintro.abstraction-layer', 'csintro.kernel']),
  scene(carouselScene, ['csintro.scheduling', 'csintro.process']),
];

export { M18_PLACEMENT };

// Module 1 «Путь нажатия клавиши: компьютер как лестница машин» (plan §6,
// module 1). The circuits of the circuit editor are in logic-specs.ts, which
// the editor collects by file name.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg } from '../../../core/types';
import { M01_CONCEPTS } from './concepts';
import { M01_EXAMS } from './exam';
import { keypressScene } from './keypress';
import { M01_LESSONS } from './lessons';
import { levelsScene } from './levels';
import { marginScene } from './margin';
import { M01_QUIZ } from './quiz';
import { relayScene } from './relay';
import { scene } from './util';

export const M01_MODULE: CourseModule = {
  title: bi('Модуль 1. Путь нажатия клавиши: компьютер как лестница машин', 'Module 1. The path of a keypress: the computer as a ladder of machines'),
  lessons: M01_LESSONS.map((l) => l.id),
  exam: 'arch.exam.m01',
};

export const M01_EXPLAINERS: ExplainerReg[] = [
  scene(keypressScene, ['arch.interrupt-idea']),
  scene(marginScene, ['arch.bit', 'arch.logic-level']),
  scene(relayScene, ['arch.switch']),
  scene(levelsScene, ['arch.tanenbaum-levels', 'arch.abstraction-level']),
];

export { M01_CONCEPTS, M01_EXAMS, M01_LESSONS, M01_QUIZ };

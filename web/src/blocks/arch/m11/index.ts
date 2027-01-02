// Module 11 «Однотактный процессор своими руками» (plan §6, module 11). The
// circuits of the circuit editor are in logic-specs.ts, which the editor
// collects by file name; the processor tasks are checked by co-simulation
// with the rvlab reference in the editor's worker. The models compute with
// the logic engine and load it on first use (engine.ts), and the control
// table widget loads with its lesson, so the course chunk carries neither.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, WidgetReg } from '../../../core/types';
import { lazyWidget } from '../../../engine/v86/lazy';
import { M11_CONCEPTS } from './concepts';
import { engineScene } from './engine';
import { M11_EXAMS } from './exam';
import { M11_LESSONS } from './lessons';
import { DATAPATH_META, LONGEST_META } from './meta';
import { M11_QUIZ } from './quiz';

export const M11_MODULE: CourseModule = {
  title: bi('Модуль 11. Однотактный процессор своими руками', 'Module 11. A single-cycle processor by hand'),
  lessons: M11_LESSONS.map((l) => l.id),
  exam: 'arch.exam.m11',
};

export const M11_EXPLAINERS: ExplainerReg[] = [
  engineScene({ ...DATAPATH_META, concepts: ['arch.datapath', 'arch.control-signals', 'arch.instruction-memory'] }, async () => (await import('./models/datapath')).datapathScene),
  engineScene({ ...LONGEST_META, concepts: ['arch.single-cycle-cpu', 'arch.critical-path'] }, async () => (await import('./models/longest')).longestScene),
];

export const M11_WIDGETS: WidgetReg[] = [
  lazyWidget('arch.m11.ctrl-table', async () => (await import('./ctrl-table')).mountCtrlTable as never),
];

export { M11_CONCEPTS, M11_EXAMS, M11_LESSONS, M11_QUIZ };

// Module 12 «Микропрограммное управление» (plan §6, module 12): the
// multicycle machine Krokha-8, microinstructions as rows of a diode
// matrix, the microsequencer, microcode today, a lab with a new instruction
// and the exam. The machine is a circuit of the logic engine (machine.ts);
// the models and the editor load the engine on first use, so the course
// chunk does not carry the simulator. The instruction set and the
// microinstruction format are described in README.md.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg } from '../../../core/types';
import { M12_CONCEPTS } from './concepts';
import { engineScene } from './engine';
import { M12_EXAMS } from './exam';
import { M12_LESSONS } from './lessons';
import { KROKHA_META, MATRIX_META } from './meta';
import { M12_QUIZ } from './quiz';
import { M12_WIDGETS } from './widgets';

export const M12_MODULE: CourseModule = {
  title: bi('Модуль 12. Микропрограммное управление', 'Module 12. Microprogrammed control'),
  lessons: M12_LESSONS.map((l) => l.id),
  exam: 'arch.exam.m12',
};

export const M12_EXPLAINERS: ExplainerReg[] = [
  engineScene({ ...KROKHA_META, concepts: ['arch.multicycle-cpu'] }, async () => (await import('./models/krokha')).krokhaScene),
  engineScene({ ...MATRIX_META, concepts: ['arch.microinstruction', 'arch.control-store'] }, async () => (await import('./models/matrix')).matrixScene),
];

export { M12_CONCEPTS, M12_EXAMS, M12_LESSONS, M12_QUIZ, M12_WIDGETS };

// Module 9 «От схемы к кремнию: HDL, FPGA, ASIC» (plan §6, module 9), an
// optional module without an exam. The circuits of the circuit editor are in
// logic-specs.ts, which the editor collects by file name. The models that
// compute with the logic engine (the Verilog text, the FPGA mapping and
// placement) load it when they open, so the course chunk does not carry it.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg } from '../../../core/types';
import { scene } from '../m02/kit';
import { M09_CONCEPTS } from './concepts';
import { lazyM09Scene } from './engine';
import { M09_LESSONS } from './lessons';
import { flowScene } from './models/flow';
import { FPGA_META, fpgaScene } from './models/fpga';
import { TEXT_META, textScene } from './models/text';
import { M09_QUIZ } from './quiz';

export const M09_MODULE: CourseModule = {
  title: bi('Модуль 9. От схемы к кремнию: HDL, FPGA, ASIC (по выбору)', 'Module 9. From schematic to silicon: HDL, FPGA, ASIC (optional)'),
  lessons: M09_LESSONS.map((l) => l.id),
};

export const M09_EXPLAINERS: ExplainerReg[] = [
  lazyM09Scene({ ...TEXT_META, concepts: ['arch.hdl', 'arch.synthesis'] }, textScene),
  lazyM09Scene({ ...FPGA_META, concepts: ['arch.lut', 'arch.fpga', 'arch.place-route'] }, fpgaScene),
  scene(flowScene, ['arch.asic-flow', 'arch.timing-closure', 'arch.tape-out']),
];

export { M09_CONCEPTS, M09_LESSONS, M09_QUIZ };

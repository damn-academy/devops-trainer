// Sources of the course arch (plan §14) that several lessons share, written
// once here. A link enters this file after the package that uses it has
// opened it; plan entries marked «по памяти» or «в выдаче» are checked on the
// primary source first (build/log-<package>.md records how). Chip figures
// live in data/chips.ts with their own sources.

import type { SourceLink, Sources } from '../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const S = {
  pattersonRiscv: s('Patterson D., Hennessy J. Computer Organization and Design RISC-V Edition, 2nd ed. Elsevier, 2020', 'https://shop.elsevier.com/books/computer-organization-and-design-risc-v-edition/patterson/978-0-12-820331-6'),
  hennessyQa: s('Hennessy J., Patterson D. Computer Architecture: A Quantitative Approach, 7th ed. Elsevier, 2025', 'https://shop.elsevier.com/books/computer-architecture/hennessy/978-0-443-15406-5'),
  harrisRiscv: s('Harris S., Harris D. Digital Design and Computer Architecture, RISC-V Edition. Elsevier, 2021', 'https://shop.elsevier.com/books/digital-design-and-computer-architecture-risc-v-edition/harris/978-0-12-820064-3'),
  csapp: s('Bryant R., O’Hallaron D. Computer Systems: A Programmer’s Perspective, 3rd ed.', 'https://csapp.cs.cmu.edu/'),
  riscvSpec: s('The RISC-V Instruction Set Manual (CC BY 4.0)', 'https://github.com/riscv/riscv-isa-manual'),
  mit6004: s('MIT 6.004 Computation Structures, spring 2017 (MIT OpenCourseWare)', 'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/'),
  cs61c: s('UC Berkeley CS61C Great Ideas in Computer Architecture', 'https://cs61c.org/'),
};

const list = [S.pattersonRiscv, S.hennessyQa, S.harrisRiscv, S.csapp, S.riscvSpec, S.mit6004, S.cs61c];
export const ARCH_SOURCES: Sources = { en: list, ru: list };

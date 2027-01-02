// Sources of module 11. Every link was opened on 2027-01-01, and what the
// lessons take from it was read there (build/log-w4-m11.md): the RISC-V
// Unprivileged specification (CC BY 4.0) for the encodings and for AUIPC,
// the riscv-tests repository (BSD) whose rv32ui suite the hidden test
// programs follow, and the publisher pages of the two textbooks whose
// single-cycle processors the module repeats (edition and year only; the
// lessons cite no figure from them).

import type { SourceLink, Sources } from '../../../core/types';
import { S } from '../sources';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M11 = {
  rv32: s('The RISC-V Instruction Set Manual, Volume I: Unprivileged Architecture, chapter “RV32I Base Integer Instruction Set” (LUI, AUIPC, the instruction formats; CC BY 4.0)', 'https://github.com/riscv/riscv-isa-manual/blob/main/src/unpriv/rv32.adoc'),
  rvTable: s('The RISC-V Instruction Set Manual, Volume I, “RV32/64G Instruction Set Listings” (opcodes of LUI 0110111 and AUIPC 0010111)', 'https://github.com/riscv/riscv-isa-manual/blob/main/src/unpriv/rv-32-64g.adoc'),
  riscvTests: s('riscv-tests: unit tests for RISC-V processors, the rv32ui suite (BSD license, The Regents of the University of California)', 'https://github.com/riscv-software-src/riscv-tests'),
  ph: s('Patterson D., Hennessy J. Computer Organization and Design RISC-V Edition: The Hardware Software Interface, 2nd ed. Morgan Kaufmann, 2020, chapter 4 “The RISC-V Processor”', 'https://shop.elsevier.com/books/computer-organization-and-design-risc-v-edition/patterson/978-0-12-820331-6'),
  hh: s('Harris S., Harris D. Digital Design and Computer Architecture, RISC-V Edition. Morgan Kaufmann, 2021, chapter 7 “Microarchitecture”', 'https://shop.elsevier.com/books/digital-design-and-computer-architecture-risc-v-edition/harris/978-0-12-820064-3'),
};

export const both = (...list: SourceLink[]): Sources => ({ ru: list, en: list });
export { S };

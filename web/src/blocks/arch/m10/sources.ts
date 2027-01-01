// Sources of module 10. Every link was opened on 2027-01-01, and what the
// lessons take from it was read there (build/log-w4-m10.md): the RISC-V
// Unprivileged specification (formats, immediates, the misaligned jump,
// byte order), the psABI calling convention, von Neumann's First Draft in
// the Internet Archive scan, the University of Manchester pages on the Baby,
// the Berkeley report on the origin of RISC-V and Backus’s Turing lecture. The figures of machines
// are in data/chips.ts with their quotes.

import type { SourceLink, Sources } from '../../../core/types';
import { S } from '../sources';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M10 = {
  rv32: s('The RISC-V Instruction Set Manual, Volume I: Unprivileged ISA, version 20260120, chapter «RV32I Base Integer Instruction Set» (formats, immediates, the instruction-address-misaligned exception)', 'https://docs.riscv.org/reference/isa/v20260120/unpriv/rv32.html'),
  colophon: s('The RISC-V Instruction Set Manual, Volume I, colophon and history of changes (the base ISA is little-endian)', 'https://docs.riscv.org/reference/isa/v20260120/unpriv/colophon.html'),
  psabi: s('RISC-V ABIs Specification, «RISC-V Calling Conventions» (riscv-elf-psabi-doc, riscv-cc.adoc; CC BY 4.0)', 'https://github.com/riscv-non-isa/riscv-elf-psabi-doc/blob/master/riscv-cc.adoc'),
  edvac: s('von Neumann J. First Draft of a Report on the EDVAC. Moore School of Electrical Engineering, University of Pennsylvania, June 30, 1945 (scan in the Internet Archive)', 'https://archive.org/details/firstdraftofrepo00vonn'),
  baby: s('The University of Manchester. How a 70-year-old Baby changed the face of modern computing (21 June 1948, the first stored program)', 'https://www.manchester.ac.uk/about/news/how-a-70-year-old-baby-changed-the-face-of-modern-computing/'),
  digital60: s('The University of Manchester, School of Computer Science. Digital 60: The Baby (the first program, the highest factor of 2¹⁸)', 'https://curation.cs.manchester.ac.uk/digital60/www.digital60.org/birth/thebaby/index.html'),
  nature: s('Williams F. C., Kilburn T. Electronic Digital Computers. Nature 162, 487 (1948)', 'https://doi.org/10.1038/162487a0'),
  berkeley: s('Asanović K., Patterson D. Instruction Sets Should Be Free: The Case For RISC-V. Technical Report UCB/EECS-2014-146, University of California, Berkeley, 2014', 'https://www2.eecs.berkeley.edu/Pubs/TechRpts/2014/EECS-2014-146.html'),
  backus: s('Backus J. Can Programming Be Liberated from the von Neumann Style? A Functional Style and Its Algebra of Programs. 1977 ACM Turing Award Lecture. Communications of the ACM 21(8), 1978 («I propose to call this tube the von Neumann bottleneck»)', 'https://doi.org/10.1145/359576.359579'),
  objdump: s('LLVM Project. llvm-objdump — LLVM’s object file dumper (command guide)', 'https://llvm.org/docs/CommandGuide/llvm-objdump.html'),
};

export const both = (...list: SourceLink[]): Sources => ({ ru: list, en: list });
export { S };

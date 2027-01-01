// Sources of module 7. Every link was opened on 2027-01-01, and what the
// lessons take from it was read there (build/log-w3-m07.md): von Neumann's
// First Draft of a Report on the EDVAC and the Moore School's Report on the
// ENIAC in scans on archive.org, Goldberg's paper on floating point in the
// Oracle edition, and the Texas Instruments data sheet of the SN74LS181 for
// the figures of a real ALU chip (data/chips.ts).

import type { SourceLink, Sources } from '../../../core/types';
import { S } from '../sources';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M7 = {
  edvac: s('von Neumann J. First Draft of a Report on the EDVAC. Moore School of Electrical Engineering, University of Pennsylvania, June 30, 1945 (§5.1–5.3: binary arithmetic; scan on archive.org)', 'https://archive.org/details/firstdraftofrepo00vonn'),
  eniac: s('A Report on the ENIAC (Electronic Numerical Integrator and Computer). Moore School of Electrical Engineering, University of Pennsylvania, 1946 (Part I, Technical Description: decade ring counters in the accumulators; scan on archive.org)', 'https://archive.org/details/ReportonENIACEl00MoorB'),
  goldberg: s('Goldberg D. What Every Computer Scientist Should Know About Floating-Point Arithmetic. ACM Computing Surveys, 1991; reprinted as Appendix D of the Sun/Oracle Numerical Computation Guide (round to even, the bias 127, special values)', 'https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html'),
  ls181: s('Texas Instruments. SN54LS181, SN74LS181 Arithmetic Logic Units/Function Generators, data sheet SDLS136 (4-bit ALU of 75 equivalent gates; typical addition times with ripple carry and full look-ahead)', 'https://www.ti.com/lit/ds/symlink/sn54ls181.pdf'),
};

export const both = (...list: SourceLink[]): Sources => ({ ru: list, en: list });
export { S };

// Sources of module 8. Every link was opened on 2027-01-01, and what the
// lessons take from it was read there (build/log-w3-m08.md): the Whirlwind
// reports of the MIT Servomechanisms Laboratory in the bitsavers scans (the
// block diagrams of 1947 with the flip-flop registers, Papian's thesis of
// 1950 on the coincident-current core memory), the Computer History Museum
// page on the first core memory in Whirlwind, the Crossref record of Chaney
// and Molnar's paper on synchronizer failures, and the Texas Instruments
// data sheet of the SN74HC74 flip-flop (data/chips.ts).

import type { SourceLink, Sources } from '../../../core/types';
import { S } from '../sources';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M8 = {
  r127: s('Everett R. R., Swain F. E. Whirlwind I Computer Block Diagrams, vol. 1. Report R-127, Servomechanisms Laboratory, MIT, September 4, 1947 (five flip-flop registers of 16 binary digits; storage of 2,048 numbers planned)', 'https://archive.decromancer.ca/bitsavers.org/pdf/mit/whirlwind/R-series/R-127_Whirlwind_I_Computer_Block_Diagrams_Volume_1_Sep47.pdf'),
  r192: s('Papian W. N. A Coincident-Current Magnetic Memory Unit. Report R-192, Project Whirlwind, Servomechanisms Laboratory, MIT, September 8, 1950 (S.M. thesis; metallic and ferrite cores)', 'https://ftp.mirrorservice.org/sites/www.bitsavers.org/pdf/mit/lincolnLaboratory/MC665/R-SERIES/R-192_A_COINCIDENT-CURRENT_MAGNETIC_MEMORY_UNIT_19500908.pdf'),
  chmCore: s('Computer History Museum. 1953: Whirlwind computer debuts core memory (The Storage Engine)', 'https://www.computerhistory.org/storageengine/whirlwind-computer-debuts-core-memory/'),
  chaney: s('Chaney T. J., Molnar C. E. Anomalous Behavior of Synchronizer and Arbiter Circuits. IEEE Transactions on Computers, vol. C-22, no. 4, 1973, pp. 421–422', 'https://doi.org/10.1109/T-C.1973.223730'),
  hc74: s('Texas Instruments. SNx4HC74 Dual D-Type Positive-Edge-Triggered Flip-Flops With Clear and Preset, data sheet SCLS094F (setup time 20 ns, hold time 0 ns, CLK to Q 35 ns max at 4.5 V and 25 °C)', 'https://www.ti.com/lit/ds/symlink/sn74hc74.pdf'),
  hc00: s('Texas Instruments. SNx4HC00 Quadruple 2-Input NAND Gates, data sheet SCLS181H (tpd 18 ns max at 4.5 V)', 'https://www.ti.com/lit/ds/symlink/sn74hc00.pdf'),
};

export const both = (...list: SourceLink[]): Sources => ({ ru: list, en: list });
export { S };

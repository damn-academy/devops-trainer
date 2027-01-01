// Sources of module 6. Every link was opened on 2027-01-01, and what the
// lessons take from it was read there (build/log-w2-m06.md): Shannon's paper
// in a scan of the journal, Boole's book in the Project Gutenberg edition,
// the Karnaugh paper's record in Crossref, and the Texas Instruments data
// sheets for the figures of real gates (data/chips.ts).

import type { SourceLink, Sources } from '../../../core/types';
import { S } from '../sources';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M6 = {
  shannon: s('Shannon C. E. A Symbolic Analysis of Relay and Switching Circuits. Transactions of the AIEE, vol. 57, no. 12, 1938, pp. 713–723 (the hindrance notation: + is a series connection, · a parallel one)', 'https://doi.org/10.1109/T-AIEE.1938.5057767'),
  shannonScan: s('Shannon C. E. A Symbolic Analysis of Relay and Switching Circuits, scan of the journal pages (University of Virginia, Great Works in Computer Science)', 'https://www.cs.virginia.edu/~evans/greatworks/shannon38.pdf'),
  shannonThesis: s('Shannon C. E. A symbolic analysis of relay and switching circuits. Thesis (M.S.), MIT, Dept. of Electrical Engineering, 1940 (DSpace@MIT)', 'https://dspace.mit.edu/handle/1721.1/11173'),
  boole: s('Boole G. An Investigation of the Laws of Thought. London: Walton and Maberly, 1854 (Project Gutenberg, ebook 15114: chapter II, x² = x; §15, the algebra of 0 and 1)', 'https://www.gutenberg.org/ebooks/15114'),
  karnaugh: s('Karnaugh M. The map method for synthesis of combinational logic circuits. Transactions of the AIEE, Part I, vol. 72, no. 5, 1953, pp. 593–599 (Bell Telephone Laboratories)', 'https://doi.org/10.1109/TCE.1953.6371932'),
  hc00: s('Texas Instruments. SNx4HC00 Quadruple 2-Input NAND Gates, data sheet SCLS181H (tpd 9 ns typical, 18 ns max at 4.5 V; fanout up to 10 LSTTL loads)', 'https://www.ti.com/lit/ds/symlink/sn74hc00.pdf'),
  hc125: s('Texas Instruments. SNx4HC125 Quadruple Buffers with 3-State Outputs, data sheet SCLS104F (the high-impedance state)', 'https://www.ti.com/lit/ds/symlink/sn74hc125.pdf'),
};

export const both = (...list: SourceLink[]): Sources => ({ ru: list, en: list });
export { S };

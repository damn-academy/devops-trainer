// Sources of module 12. Every link was opened on 2027-01-01, and what the
// lessons take from it was read there (build/log-w4-m12.md): Wilkes’s talk
// of 1951 in the scan of the Charles Babbage Institute reprint, the paper of
// Amdahl, Blaauw and Brooks on the architecture of System/360 with its
// table of six models, the Linux kernel documentation on the x86 microcode
// loader and the README of Intel’s microcode package for Linux. Machine
// figures live in data/chips.ts with their quotes.

import type { SourceLink, Sources } from '../../../core/types';
import { S } from '../sources';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M12 = {
  wilkes: s('Wilkes M. V. The Best Way to Design an Automatic Calculating Machine. Manchester University Computer Inaugural Conference, July 1951; reprinted in The Early British Computer Conferences, Charles Babbage Institute Reprint Series, vol. 14, pp. 182–184', 'https://www.cs.princeton.edu/courses/archive/fall09/cos375/BestWay.pdf'),
  s360: s('Amdahl G. M., Blaauw G. A., Brooks F. P. Architecture of the IBM System/360. IBM Journal of Research and Development, vol. 8, no. 2, April 1964, pp. 87–101', 'https://www.ece.ucdavis.edu/~vojin/CLASSES/EEC272/S2005/Papers/IBM360-Amdahl_april64.pdf'),
  linux: s('The Linux Microcode Loader. The Linux kernel documentation, Documentation/arch/x86/microcode.rst', 'https://docs.kernel.org/arch/x86/microcode.html'),
  intel: s('Intel Processor Microcode Package for Linux, README (github.com/intel/Intel-Linux-Processor-Microcode-Data-Files)', 'https://github.com/intel/Intel-Linux-Processor-Microcode-Data-Files'),
};

export const both = (...list: SourceLink[]): Sources => ({ ru: list, en: list });
export { S };

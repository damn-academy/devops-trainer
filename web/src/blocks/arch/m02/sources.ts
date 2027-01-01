// Sources of module 2, each opened on 2027-01-01 and recorded in
// foundations/arch/build/log-w1-m02.md with the words that hold the numbers.

import type { SourceLink, Sources } from '../../../core/types';
import { S } from '../sources';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const SRC = {
  cray: s('Russell R. M. The CRAY-1 Computer System. Communications of the ACM 21(1), 1978 (scan)', 'https://www.eecg.utoronto.ca/~moshovos/ACA05/read/cray1.pdf'),
  crayChm: s('Computer History Museum, Revolution: The Cray-1 Supercomputer', 'https://www.computerhistory.org/revolution/supercomputers/10/7'),
  density: s('HyperPhysics: Fermi Energies, Solid Properties (free electron number densities)', 'https://hyperphysics.gsu.edu/hbase/Tables/fermi.html'),
  resistivity: s('HyperPhysics: Table of Resistivity', 'https://hyperphysics.gsu.edu/hbase/Tables/rstiv.html'),
  ohmMicro: s('HyperPhysics: Ohm’s Law, Microscopic View', 'https://hyperphysics.gsu.edu/hbase/electric/ohmmic.html'),
  coax: s('Belden 8240 (RG-58A/U type) Detailed Specifications: nominal velocity of propagation 66 %', 'https://assets.rs-online.com/v1698679452/Datasheets/040775dd56a061dc8e4518cb8d20b9e0.pdf'),
  capEnergy: s('HyperPhysics: Energy Stored on a Capacitor', 'https://hyperphysics.gsu.edu/hbase/electric/capeng2.html'),
  harrisPower: s('Harris D. CMOS VLSI Design, 4th ed., Lecture 7: Power (Harvey Mudd College)', 'https://pages.hmc.edu/harris/cmosvlsi/4e/lect/lect7.pdf'),
  harrisWires: s('Harris D. CMOS VLSI Design, 4th ed., Lecture 14: Wires (Harvey Mudd College)', 'https://pages.hmc.edu/harris/cmosvlsi/4e/lect/lect14.pdf'),
  harrisDelay: s('Harris D. CMOS VLSI Design, 4th ed., Lecture 4: Delay (Harvey Mudd College): a 65 nm process at VDD = 1.0 V', 'https://pages.hmc.edu/harris/cmosvlsi/4e/lect/lect4.pdf'),
  futureWires: s('Ho R., Mai K., Horowitz M. The Future of Wires. Proceedings of the IEEE 89(4), 2001', 'https://seas.upenn.edu/~leebcc/teachdir/ece299_fall10/Ho01_ScalingWires.pdf'),
  hc00: s('Texas Instruments. SNx4HC00 Quadruple 2-Input NAND Gates, datasheet SCLS181H (2021)', 'https://www.ti.com/lit/ds/symlink/sn74hc00.pdf'),
  am625: s('Texas Instruments. AM62x Sitara Processors, datasheet SPRSP58D: VDD_CORE 0.75 V', 'https://www.ti.com/lit/ds/symlink/am625.pdf'),
};

export const both = (...xs: SourceLink[]): Sources => ({ ru: xs, en: xs });
export { S };

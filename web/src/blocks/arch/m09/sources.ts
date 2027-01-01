// Sources of module 9. Every link was opened on 2027-01-01, and what the
// lessons take from it was read there (build/log-w3-m09.md): Conway's
// report on the MIT course of 1978 and the multiproject chips MPC79; the Lattice iCE40 LP/HX data sheet for the
// four-input lookup table (data/chips.ts); the IEEE page of the Verilog
// standard; and the OpenROAD documentation for the steps of an open
// RTL-to-GDSII flow.

import type { SourceLink, Sources } from '../../../core/types';
import { S } from '../sources';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M9 = {
  mpc: s('Conway L. The MPC Adventures: Experiences with the Generation of VLSI Design and Implementation Methodologies. Xerox PARC, Technical Report VLSI-81-2, 1981 (the MIT course of 1978; MPC79: 82 projects from 124 designers, 12 die types, chips back 29 days after the deadline)', 'https://ftp.mirrorservice.org/sites/www.bitsavers.org/pdf/xerox/parc/techReports/VLSI-81-2_The_MPC_Adventures.pdf'),
  ice40: s('Lattice Semiconductor. iCE40 LP/HX Family Data Sheet, FPGA-DS-02029-4.3, February 2025 (the LUT4 as a 16 x 1 ROM; eight logic cells per PLB; 384 to 7,680 LUTs)', 'https://www.latticesemi.com/view_document?document_id=49312'),
  verilog: s('IEEE Std 1364-2005, IEEE Standard for Verilog Hardware Description Language', 'https://standards.ieee.org/ieee/1364/3641/'),
  openroad: s('The OpenROAD Project. OpenROAD documentation: an autonomous RTL-GDSII flow (floorplanning, placement, clock tree synthesis, routing, chip finishing)', 'https://openroad.readthedocs.io/en/latest/main/README.html'),
};

export const both = (...list: SourceLink[]): Sources => ({ ru: list, en: list });
export { S };

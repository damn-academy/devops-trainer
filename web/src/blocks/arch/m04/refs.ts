// Sources of module 4, each opened by the package that built the module on
// 2027-01-01 (foundations/arch/build/log-w2-m04.md): Harris's CMOS VLSI
// lecture slides for the device equations, the gates and power, Dennard's
// 1974 paper with the scaling table, Moore's 1965 and 1975 papers, Horowitz
// et al. 2005 on the end of voltage scaling, the vendor pages of TSMC N2,
// Intel 18A and the imec CFET, and the Computer History Museum pages.

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  harrisIntro: s('Harris D., Harris S. CMOS VLSI Design, 4th ed., lecture 0: Introduction (CMOS NAND and 3-input NAND gates)', 'https://pages.hmc.edu/harris/cmosvlsi/4e/lect/lect0.pdf'),
  harrisCircuits: s('Harris D., Harris S. CMOS VLSI Design, 4th ed., lecture 1: Circuits & Layout (complementary CMOS, pull-up and pull-down networks, conduction complements)', 'https://pages.hmc.edu/harris/cmosvlsi/4e/lect/lect1.pdf'),
  harrisTheory: s('Harris D., Harris S. CMOS VLSI Design, 4th ed., lecture 3: Transistor Theory (MOS capacitor, cutoff, linear and saturation I-V)', 'https://pages.hmc.edu/harris/cmosvlsi/4e/lect/lect3.pdf'),
  harrisPower: s('Harris D., Harris S. CMOS VLSI Design, 4th ed., lecture 7: Power (dynamic power αCV²f, static power and leakage)', 'https://pages.hmc.edu/harris/cmosvlsi/4e/lect/lect7.pdf'),
  dennard: s('Dennard R. H. et al. Design of ion-implanted MOSFET’s with very small physical dimensions. IEEE Journal of Solid-State Circuits SC-9(5), 1974, pp. 256–268 (Table I, p. 265)', 'https://www.eng.auburn.edu/~agrawvd/COURSE/READING/LOWP/Design%20of%20ion-implanted%20MOSFETs%20with%20very%20small%20physical%20dimensions.pdf'),
  moore1965: s('Moore G. E. Cramming more components onto integrated circuits. Electronics 38(8), April 19, 1965', 'https://www.cs.umd.edu/~gasarch/BLOGPAPERS/gmoore.pdf'),
  moore1975: s('Moore G. E. Progress in digital integrated electronics. IEDM Technical Digest 1975, pp. 11–13 (IEEE reprint)', 'https://www.eng.auburn.edu/~agrawvd/COURSE/E7770_Spr07/READ/Gordon_Moore_1975_Speech.pdf'),
  chmMoore: s('Computer History Museum, The Silicon Engine: 1965 — “Moore’s Law” Predicts the Future of Integrated Circuits', 'https://www.computerhistory.org/siliconengine/moores-law-predicts-the-future-of-integrated-circuits/'),
  horowitz: s('Horowitz M. et al. Scaling, power, and the future of CMOS. IEDM 2005, pp. 9–15', 'https://www.seas.upenn.edu/~leebcc/teachdir/ece252_fall11/Horowitz.pdf'),
  tsmcN2: s('TSMC: 2nm technology (N2)', 'https://www.tsmc.com/english/dedicatedFoundry/technology/logic/l_2nm'),
  intel18a: s('Intel Foundry: Intel 18A process (RibbonFET gate-all-around, PowerVia)', 'https://www.intel.com/content/www/us/en/foundry/process/18a.html'),
  imecCfet: s('imec press release, June 18, 2024: imec demonstrates functional monolithic CFET devices with stacked bottom and top contacts', 'https://www.imec-int.com/en/press/imec-demonstrates-functional-monolithic-cfet-devices-stacked-bottom-and-top-contacts'),
  chm4004: s('Computer History Museum, Revolution: Intel’s Microprocessor', 'https://www.computerhistory.org/revolution/story/285'),
  chm4004b: s('Computer History Museum, The Silicon Engine: 1971 — Microprocessor Integrates CPU Function onto a Single Chip', 'https://www.computerhistory.org/siliconengine/microprocessor-integrates-cpu-function-onto-a-single-chip/'),
  appleM4: s('Apple Newsroom: Apple introduces M4 chip (May 7, 2024)', 'https://www.apple.com/newsroom/2024/05/apple-introduces-m4-chip/'),
  sze: s('Sze S. M., Ng K. K. Physics of Semiconductor Devices, 3rd ed. Wiley, 2007 (chapter 6: MOSFETs)', 'https://openlibrary.org/isbn/9780471143239'),
};

export const both = (...xs: SourceLink[]) => ({ ru: xs, en: xs });

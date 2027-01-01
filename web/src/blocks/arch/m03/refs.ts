// Sources of module 3, each opened by the package that built the module on
// 2027-01-01 (foundations/arch/build/log-w1-m03.md): the silicon data pages
// of the Ioffe Institute archive, the Computer History Museum page on the
// point-contact transistor, the semiconductor device textbook and the
// datasheets the LED and diode numbers come from.

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  ioffeBasic: s('Ioffe Institute, NSM archive: Silicon — basic parameters (atoms per cm³, lattice constant, dielectric constant)', 'https://www.ioffe.ru/SVA/NSM/Semicond/Si/basic.html'),
  ioffeBand: s('Ioffe Institute, NSM archive: Silicon — band structure and carrier concentration (band gap, intrinsic concentration, donor and acceptor energies)', 'https://www.ioffe.ru/SVA/NSM/Semicond/Si/bandstr.html'),
  ioffeElectric: s('Ioffe Institute, NSM archive: Silicon — electrical properties (mobilities, diffusion coefficients, recombination)', 'https://www.ioffe.ru/SVA/NSM/Semicond/Si/electric.html'),
  chmTransistor: s('Computer History Museum, The Silicon Engine: 1947 — Invention of the Point-Contact Transistor', 'https://www.computerhistory.org/siliconengine/invention-of-the-point-contact-transistor/'),
  chmRectifier: s('Computer History Museum, The Silicon Engine: 1901 — Semiconductor Rectifiers Patented as “Cat’s Whisker” Detectors', 'https://www.computerhistory.org/siliconengine/semiconductor-rectifiers-patented-as-cats-whisker-detectors/'),
  sze: s('Sze S. M., Ng K. K. Physics of Semiconductor Devices, 3rd ed. Wiley, 2007 (chapter 2: p-n junctions)', 'https://openlibrary.org/isbn/9780471143239'),
  diode1n914: s('onsemi: 1N914/A/B, 1N916/A/B, 1N4148, 1N4448 small signal diode datasheet', 'https://www.onsemi.com/pdf/datasheet/1n914-d.pdf'),
  ledRed: s('Kingbright WP7113ID, 5 mm red LED datasheet', 'https://www.kingbrightusa.com/images/catalog/SPEC/WP7113ID.pdf'),
  ledGreen: s('Kingbright WP7113SGC, 5 mm green LED datasheet', 'https://www.kingbrightusa.com/images/catalog/SPEC/WP7113SGC.pdf'),
  ledBlue: s('Kingbright WP7113QBC/D, 5 mm blue LED datasheet', 'https://www.kingbrightusa.com/images/catalog/SPEC/WP7113QBC-D.pdf'),
};

// Sources of module 5, each opened by the package that built the module on
// 2027-01-01 (foundations/arch/build/log-w2-m05.md): ASML's pages on
// lithography principles and microchip manufacturing, its product pages for
// the EUV scanners, IEEE Spectrum, NIST and LLNL on EUV mirrors, the Poisson
// yield model from Berkeley and MIT course notes, the die-cost formula of
// Patterson and Hennessy, and the reports of Intel's High-NA acceptance and
// of TSMC's A14 plans.

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  asmlBasics: s('ASML: Microchip basics (silica sand, ingot, wafers)', 'https://www.asml.com/en/technology/all-about-microchips/microchip-basics'),
  asmlHowMade: s('ASML: How microchips are made (hundreds of steps, up to four months, ISO class 1 cleanrooms)', 'https://www.asml.com/en/technology/all-about-microchips/how-microchips-are-made'),
  asmlSteps: s('ASML: 6 crucial steps in semiconductor manufacturing (deposition, photoresist, lithography, etch, ion implantation, packaging)', 'https://www.asml.com/en/company/stories/2021/semiconductor-manufacturing-process-steps'),
  asmlLight: s('ASML: Light & lasers (g-line, i-line, KrF, ArF and EUV wavelengths; tin droplets of 25 µm at 70 m/s, 50,000 times a second)', 'https://www.asml.com/en/technology/lithography-principles/light-and-lasers'),
  asmlRayleigh: s('ASML: The Rayleigh criterion (CD = k1 · λ / NA, physical limit k1 = 0.25)', 'https://www.asml.com/en/technology/lithography-principles/rayleigh-criterion'),
  asmlLenses: s('ASML: Lenses & mirrors (NA 1.35 with water, multilayer mirrors in a vacuum for EUV, NA 0.33 and 0.55)', 'https://www.asml.com/en/technology/lithography-principles/lenses-and-mirrors'),
  asmlK1: s('ASML: Pushing k1 further (off-axis illumination, pupil shapes, optical proximity correction)', 'https://www.asml.com/en/technology/lithography-principles/pushing-k1-further'),
  asmlExe: s('ASML: TWINSCAN EXE:5200B (product page)', 'https://www.asml.com/en/products/euv-lithography-systems/twinscan-exe-5200b'),
  asmlNxe: s('ASML: TWINSCAN NXE:3800E (product page)', 'https://www.asml.com/en/products/euv-lithography-systems/twinscan-nxe-3800e'),
  asmlHighNa: s('ASML: 5 things you should know about High NA EUV lithography (2024; half-size exposure field)', 'https://www.asml.com/en/news/stories/2024/5-things-high-na-euv'),
  spectrumHighNa: s('IEEE Spectrum, J. van Schoot: This Machine Could Keep Moore’s Law on Track (2023; field of 26 × 33 mm and 26 × 16.5 mm)', 'https://spectrum.ieee.org/high-na-euv'),
  nistMirrors: s('NIST: Optics for Extreme Ultraviolet Lithography (2005; multilayer mirrors reflect about 70%)', 'https://www.nist.gov/node/730276'),
  llnlMirrors: s('Bajt S. et al., LLNL UCRL-JC-145925: Improved reflectance and stability of Mo/Si multilayers (2001; 70% reflectance at 13.5 nm)', 'https://digital.library.unt.edu/ark:/67531/metadc733828/m2/1/high_res_d/802924.pdf'),
  intelHighNa: s('Tom’s Hardware: Intel installs industry’s first commercial High-NA EUV lithography tool, ASML Twinscan EXE:5200B (2025-12-17; report of Intel’s announcement)', 'https://www.tomshardware.com/tech-industry/semiconductors/intel-installs-industrys-first-commercial-high-na-euv-lithography-tool-asml-twinscan-exe-5200b-sets-the-stage-for-14a'),
  trendIntel: s('TrendForce: Intel and ASML complete acceptance testing of the TWINSCAN EXE:5200B (2025-12-16)', 'https://www.trendforce.com/news/?p=50149'),
  trendTsmc: s('TrendForce: ASML confirms first High-NA EUV EXE:5200 shipment, reportedly prepping for Intel’s 14A in 2027 (2025-07-17; TSMC expected to bypass the tool for A14)', 'https://www.trendforce.com/news/2025/07/17/news-asml-confirms-first-high-na-euv-exe5200-shipment-reportedly-prepping-for-intels-14a-in-2027/'),
  panDpl: s('Pan D. Z., Yang J., Yuan K., Cho M., Ban Y. Layout Optimizations for Double Patterning Lithography. IEEE ASICON 2009 (NA 0.93 dry and 1.35 wet; LELE with two exposures and overlay control)', 'https://www.cerc.utexas.edu/utda/publications/ASICON09_August11_1PM.pdf'),
  spectrumNode: s('IEEE Spectrum: A Better Way to Measure Progress in Semiconductors (2020; node names no longer match gate length)', 'https://spectrum.ieee.org/a-better-way-to-measure-progress-in-semiconductors'),
  leachman: s('Leachman R. C. Yield Modeling and Analysis, IEOR 130, University of California, Berkeley, 2014 (the Poisson die yield model)', 'https://fog.misty.com/perry/cod/references/yield_models.pdf'),
  mitYield: s('MIT OpenCourseWare 2.830J, lecture 10: Yield models (2008)', 'https://ocw.mit.edu/courses/2-830j-control-of-manufacturing-processes-sma-6303-spring-2008/4aff1e21de13870355ef44dbe71f45c6_lecture10.pdf'),
  phCost: s('Patterson D., Hennessy J. Computer Organization and Design, 3rd ed.: In More Depth, Integrated Circuit Cost', 'https://course.ccs.neu.edu/cs3650/ssl/TEXT-CD/Content/COD3e/InMoreDepth/IMD1-Integrated-Circuit-Cost.pdf'),
};

// Sources of module 23, each opened by the package that built it
// (foundations/intro/build/log-w4.md). Sources that earlier modules
// opened are taken from their files, so a link is written once.

import type { SourceLink } from '../../../core/types';
import { S } from '../sources';
import { R as R14 } from '../m14/refs';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  turing1936: S.turing1936,
  sketch: S.sketch,
  chmBabbage: S.chmBabbage,
  chmDe2: S.chmDe2,
  wolframAda: S.wolframAda,
  bugLog: S.bugLog,
  bugSmithsonian: S.bugSmithsonian,
  church1936b: R14.church1936b,
  sepComputingHistory: R14.sepComputingHistory,
  leibniz1703: s('Leibniz G. W. Explication de l’arithmétique binaire (Mémoires de l’Académie royale des sciences, année 1703, pp. 85–89), scan on HAL', 'https://hal.science/ads-00104781'),
  leibniz1679: s('Serra Y. Le manuscrit «De progressione dyadica» de Leibniz (BibNum)', 'https://journals.openedition.org/bibnum/553'),
  boole1854: s('Boole G. An Investigation of the Laws of Thought (1854), Project Gutenberg', 'https://www.gutenberg.org/ebooks/15114'),
  shannon1937: s('Shannon C. E. A Symbolic Analysis of Relay and Switching Circuits (1937)', 'https://dspace.mit.edu/handle/1721.1/11173'),
  shannon1948: s('Shannon C. E. A Mathematical Theory of Communication. Bell System Technical Journal 27, 1948', 'https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf'),
  hamming1950: s('Hamming R. W. Error Detecting and Error Correcting Codes. Bell System Technical Journal 29(2), 1950', 'https://archive.org/details/bstj29-2-147'),
  huffman1952: s('Huffman D. A. A Method for the Construction of Minimum-Redundancy Codes. Proceedings of the IRE 40(9), 1952', 'https://doi.org/10.1109/JRPROC.1952.273898'),
  unicodeDates: s('Unicode Consortium: publication dates of the Unicode Standard', 'https://www.unicode.org/history/publicationdates.html'),
  censusHollerith: s('U.S. Census Bureau: The Hollerith Machine', 'https://www.census.gov/about/history/bureau-history/census-innovations/technology/hollerith-machine.html'),
  godel1931: s('Gödel K. Über formal unentscheidbare Sätze der Principia Mathematica und verwandter Systeme I. Monatshefte für Mathematik und Physik 38, 1931', 'https://doi.org/10.1007/BF01700692'),
  sepDecision: R14.sepDecision,
  church1936a: R14.church1936a,
  rado1962: s('Radó T. On Non-Computable Functions. Bell System Technical Journal 41(3), 1962, pp. 877–884', 'https://doi.org/10.1002/j.1538-7305.1962.tb00480.x'),
  bb5Paper: s('The bbchallenge Collaboration et al. Determination of the fifth Busy Beaver value. arXiv:2509.12337', 'https://arxiv.org/abs/2509.12337'),
  chmZ3: s('Computer History Museum: Timeline of Computer History, 1941 (Konrad Zuse finishes the Z3 Computer)', 'https://www.computerhistory.org/timeline/1941/'),
  dpmaZuse: s('German Patent and Trade Mark Office: Konrad Zuse, making history in the living room', 'https://www.dpma.de/en/explore/milestones/computer-pioneers/konrad-zuse'),
  rojasZ3: s('Rojas R. Konrad Zuse’s Legacy: The Architecture of the Z1 and Z3. IEEE Annals of the History of Computing 19(2), 1997, pp. 5–16', 'https://doi.org/10.1109/85.586067'),
  tnmocColossus: s('The National Museum of Computing: Colossus', 'https://www.tnmoc.org/colossus'),
  chmEniac: s('Computer History Museum: Revolution, ENIAC', 'https://www.computerhistory.org/revolution/birth-of-the-computer/4/78'),
  edvac: s('von Neumann J. First Draft of a Report on the EDVAC, 30 June 1945', 'https://web.mit.edu/STS.035/www/PDFs/edvac.pdf'),
  chmBaby: s('Computer History Museum: Timeline of Computer History, 1948', 'https://www.computerhistory.org/timeline/1948/'),
  chmA0: s('Computer History Museum: Timeline of Computer History, 1952', 'https://www.computerhistory.org/timeline/1952/'),
  ibmFortran: s('IBM History: Fortran', 'https://www.ibm.com/history/fortran'),
  mccarthy1960: s('McCarthy J. Recursive Functions of Symbolic Expressions and Their Computation by Machine, Part I. Communications of the ACM 3(4), 1960', 'https://www-formal.stanford.edu/jmc/recursive.pdf'),
  dartmouth: s('McCarthy J., Minsky M., Rochester N., Shannon C. A Proposal for the Dartmouth Summer Research Project on Artificial Intelligence, 31 August 1955', 'https://www-formal.stanford.edu/jmc/history/dartmouth/dartmouth.html'),
  dijkstra1959: s('Dijkstra E. W. A Note on Two Problems in Connexion with Graphs. Numerische Mathematik 1, 1959, pp. 269–271', 'https://ir.cwi.nl/pub/9256/9256D.pdf'),
  hoare1961: s('Hoare C. A. R. Algorithm 64: Quicksort. Communications of the ACM 4(7), 1961', 'https://dl.acm.org/doi/10.1145/366622.366644'),
  cook1971: s('Cook S. The Complexity of Theorem-Proving Procedures. STOC 1971', 'https://www.cs.toronto.edu/~sacook/homepage/1971.pdf'),
  dh1976: s('Diffie W., Hellman M. New Directions in Cryptography. IEEE Transactions on Information Theory 22(6), 1976', 'https://doi.org/10.1109/TIT.1976.1055638'),
  hopperYale: s('Yale University, Department of Computer Science: Grace Murray Hopper', 'https://cs.yale.edu/homes/tap/Files/hopper-story.html'),
  willow: s('Google: Meet Willow, our state-of-the-art quantum chip, 9 December 2024', 'https://blog.google/technology/research/google-willow-quantum-chip/'),
  helios: s('Quantinuum: commercial launch of the Helios quantum computer, 5 November 2025', 'https://www.quantinuum.com/press-releases/quantinuum-announces-commercial-launch-of-new-helios-quantum-computer-that-offers-unprecedented-accuracy-to-enable-generative-quantum-ai-genqai'),
  ibmStarling: s('IBM Quantum: IBM lays out a clear path to fault-tolerant quantum computing, 10 June 2025', 'https://www.ibm.com/quantum/blog/large-scale-ftqc'),
  halaPoint: s('Intel: Intel builds world’s largest neuromorphic system, 17 April 2024', 'https://www.intel.com/content/www/us/en/newsroom/news/intel-builds-worlds-largest-neuromorphic-system.html'),
  rva23: s('RISC-V International: RISC-V announces ratification of the RVA23 profile standard, 21 October 2024', 'https://riscv.org/blog/risc-v-announces-ratification-of-the-rva23-profile-standard/'),
  mathlib: s('mathlib: statistics', 'https://mathlib.org/mathlib_stats.html'),
  wasm3: s('WebAssembly: Wasm 3.0 completed, 17 September 2025', 'https://webassembly.org/news/2025-09-17-wasm-3.0/'),
};

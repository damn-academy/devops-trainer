// Sources only module 15 uses, each opened and recorded in
// foundations/math/build/log-w2-b.md.

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M15 = {
  stigler: s('Stigler S. M. Gauss and the Invention of Least Squares. The Annals of Statistics 9 (3), 1981, 465–474', 'https://doi.org/10.1214/aos/1176345451'),
  legendre: s('MacTutor History of Mathematics: Adrien-Marie Legendre', 'https://mathshistory.st-andrews.ac.uk/Biographies/Legendre/'),
  gauss: s('MacTutor History of Mathematics: Johann Carl Friedrich Gauss', 'https://mathshistory.st-andrews.ac.uk/Biographies/Gauss/'),
};

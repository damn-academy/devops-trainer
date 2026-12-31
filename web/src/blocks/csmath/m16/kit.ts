// Sources only module 16 uses, each opened and recorded in
// foundations/math/build/log-w2-b.md.

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M16 = {
  eckartYoung: s('Eckart C., Young G. The approximation of one matrix by another of lower rank. Psychometrika 1(3), 211–218, 1936', 'https://doi.org/10.1007/BF02288367'),
  npSolve: s('NumPy reference: numpy.linalg.solve', 'https://numpy.org/doc/stable/reference/generated/numpy.linalg.solve.html'),
};

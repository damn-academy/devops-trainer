// Sources only module 14 uses, each opened and recorded in
// foundations/math/build/log-w2-b.md.

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M14 = {
  strang: s('Strang G. Introduction to Linear Algebra, 6th ed., 2023', 'https://math.mit.edu/~gs/linearalgebra/ila6/indexila6.html'),
  matrices: s('MacTutor History of Mathematics: Matrices and determinants', 'https://mathshistory.st-andrews.ac.uk/HistTopics/Matrices_and_determinants/'),
};

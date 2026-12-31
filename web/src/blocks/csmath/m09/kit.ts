// Sources of module 9, each opened and recorded in
// foundations/math/build/log-w2-a.md (phase 4).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const CO = {
  blockStacking: s('Wikipedia: Block-stacking problem', 'https://en.wikipedia.org/wiki/Block-stacking_problem'),
  overhang: s('Paterson M., Peres Y., Thorup M., Winkler P., Zwick U. Maximum overhang (arXiv:0710.2357, 2007)', 'https://arxiv.org/abs/0710.2357'),
  fibonacci: s('MacTutor History of Mathematics: Leonardo Pisano Fibonacci', 'https://mathshistory.st-andrews.ac.uk/Biographies/Fibonacci/'),
  knuthBigO: s('Knuth D. E. Big Omicron and Big Omega and Big Theta. SIGACT News 8(2), 1976, 18–24', 'https://doi.org/10.1145/1008328.1008329'),
  bentley: s('Bentley J. L., Haken D., Saxe J. B. A general method for solving divide-and-conquer recurrences. SIGACT News 12(3), 1980, 36–44', 'https://doi.org/10.1145/1008861.1008865'),
  akraBazzi: s('Akra M., Bazzi L. On the solution of linear recurrence equations. Computational Optimization and Applications 10(2), 1998, 195–210', 'https://doi.org/10.1023/A:1018373005182'),
  mergeSort: s('Wikipedia: Merge sort', 'https://en.wikipedia.org/wiki/Merge_sort'),
  pythonFunctools: s('Python documentation: functools.lru_cache', 'https://docs.python.org/3/library/functools.html#functools.lru_cache'),
};

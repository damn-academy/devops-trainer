// Sources of module 10, each opened and recorded in
// foundations/math/build/log-w2-b.md (phase 6).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const GR = {
  euler: s('Euler L. Solutio problematis ad geometriam situs pertinentis (E53), written 1735. Commentarii academiae scientiarum Petropolitanae 8 (1741), 128–140 (Euler Archive)', 'https://scholarlycommons.pacific.edu/euler-works/53/'),
  kruskal: s('Kruskal J. B. On the shortest spanning subtree of a graph and the traveling salesman problem. Proceedings of the AMS 7 (1956), 48–50', 'https://doi.org/10.1090/S0002-9939-1956-0078686-7'),
  hall: s('Hall P. On Representatives of Subsets. Journal of the London Mathematical Society s1-10 (1935), 26–30', 'https://doi.org/10.1112/jlms/s1-10.37.26'),
  galeShapley: s('Gale D., Shapley L. S. College Admissions and the Stability of Marriage. The American Mathematical Monthly 69 (1962), 9–15', 'https://doi.org/10.1080/00029890.1962.11989827'),
  nobel2012: s('The Prize in Economic Sciences 2012: summary. NobelPrize.org', 'https://www.nobelprize.org/prizes/economic-sciences/2012/summary/'),
  nobelPopular: s('The Prize in Economic Sciences 2012: popular information. NobelPrize.org', 'https://www.nobelprize.org/prizes/economic-sciences/2012/popular-information/'),
  kahn: s('Kahn A. B. Topological sorting of large networks. Communications of the ACM 5 (1962), 558–562', 'https://doi.org/10.1145/368996.369025'),
  pythonDeque: s('Python documentation: collections.deque', 'https://docs.python.org/3/library/collections.html#collections.deque'),
};

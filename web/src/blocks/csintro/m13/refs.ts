// Sources of module 13, each opened by the package that built the module
// (foundations/intro/build/log-w3-a.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  cook1971: s('S. A. Cook. The Complexity of Theorem-Proving Procedures. Proceedings of the Third Annual ACM Symposium on Theory of Computing, 1971, pp. 151–158', 'https://www.cs.toronto.edu/~sacook/homepage/1971.pdf'),
  karp1972: s('R. M. Karp. Reducibility Among Combinatorial Problems. In: Complexity of Computer Computations, Plenum, 1972, pp. 85–103', 'https://doi.org/10.1007/978-1-4684-2001-2_9'),
  levin1973: s('Л. А. Левин. Универсальные задачи перебора. Проблемы передачи информации 9(3), 1973, с. 115–116', 'https://www.mathnet.ru/rus/ppi914'),
  clay: s('Clay Mathematics Institute: The Millennium Prize Problems', 'https://www.claymath.org/millennium-problems/'),
  clayPnp: s('Clay Mathematics Institute: P vs NP', 'https://www.claymath.org/millennium/p-vs-np/'),
  pyItertools: s('Python documentation: itertools.permutations', 'https://docs.python.org/3/library/itertools.html#itertools.permutations'),
};

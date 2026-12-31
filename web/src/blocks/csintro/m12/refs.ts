// Sources of module 12, each opened by the package that built the module
// (foundations/intro/build/log-w3-a.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  euler: s('L. Euler. Solutio problematis ad geometriam situs pertinentis (E53). Commentarii academiae scientiarum Petropolitanae 8 (for 1736, printed 1741), pp. 128–140. The Euler Archive', 'https://scholarlycommons.pacific.edu/euler-works/53/'),
  dijkstra1959: s('E. W. Dijkstra. A Note on Two Problems in Connexion with Graphs. Numerische Mathematik 1, 1959, pp. 269–271', 'https://ir.cwi.nl/pub/9256/9256D.pdf'),
  franaMisa: s('P. L. Frana, T. J. Misa. An Interview with Edsger W. Dijkstra. Communications of the ACM 53(8), 2010, pp. 41–47', 'https://doi.org/10.1145/1787234.1787249'),
  ewd1166: s('E. W. Dijkstra. From my Life (EWD1166). E. W. Dijkstra Archive, University of Texas at Austin', 'https://www.cs.utexas.edu/~EWD/transcriptions/EWD11xx/EWD1166.html'),
  hartNilssonRaphael: s('P. E. Hart, N. J. Nilsson, B. Raphael. A Formal Basis for the Heuristic Determination of Minimum Cost Paths. IEEE Transactions on Systems Science and Cybernetics 4(2), 1968, pp. 100–107', 'https://doi.org/10.1109/TSSC.1968.300136'),
  pyHeapq: s('Python documentation: heapq — Heap queue algorithm', 'https://docs.python.org/3/library/heapq.html'),
  pyDeque: s('Python documentation: collections.deque', 'https://docs.python.org/3/library/collections.html#collections.deque'),
  redBlob: s('Amit Patel. Introduction to the A* Algorithm. Red Blob Games', 'https://www.redblobgames.com/pathfinding/a-star/introduction.html'),
};

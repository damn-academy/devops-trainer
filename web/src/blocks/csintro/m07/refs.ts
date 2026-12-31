// Sources of module 7 «Рекурсия», each opened by the package that built the
// module (foundations/intro/build/log-w2-a.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  sicpRecursion: s('Abelson H., Sussman G. J., Sussman J. Structure and Interpretation of Computer Programs, 2nd ed., 1.2 Procedures and the Processes They Generate', 'https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/6515/sicp.zip/full-text/book/book-Z-H-11.html'),
  composingRecursion: s('DeNero J. Composing Programs, 1.7 Recursive Functions', 'https://www.composingprograms.com/pages/17-recursive-functions.html'),
  csForAllRecursion: s('CS for All (Harvey Mudd), Chapter 2: Functional Programming, recursion', 'https://www.cs.hmc.edu/csforall/FunctionalProgramming/functionalprogramming.html'),
  sedgewickRecursion: s('Sedgewick R., Wayne K. Computer Science: An Interdisciplinary Approach, 2.3 Recursion', 'https://introcs.cs.princeton.edu/java/23recursion/'),
  pySys: s('Python documentation: sys.getrecursionlimit()', 'https://docs.python.org/3/library/sys.html#sys.getrecursionlimit'),
  pyRecursionError: s('Python documentation: RecursionError', 'https://docs.python.org/3/library/exceptions.html#RecursionError'),
  pyLruCache: s('Python documentation: functools.lru_cache', 'https://docs.python.org/3/library/functools.html#functools.lru_cache'),
  pyTurtle: s('Python documentation: turtle — Turtle graphics', 'https://docs.python.org/3/library/turtle.html'),
  pyType: s('Python documentation: type()', 'https://docs.python.org/3/library/functions.html#type'),
};

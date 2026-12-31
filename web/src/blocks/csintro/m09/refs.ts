// Sources of module 9, each opened by the package that built the module
// (foundations/intro/build/log-w2-b.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  pyBisect: s('Python documentation: bisect — Array bisection algorithm', 'https://docs.python.org/3/library/bisect.html'),
  pyPerfCounter: s('Python documentation: time.perf_counter()', 'https://docs.python.org/3/library/time.html#time.perf_counter'),
  pySeqOps: s('Python documentation: Common Sequence Operations (x in s, s.count(x))', 'https://docs.python.org/3/library/stdtypes.html#common-sequence-operations'),
  pyDict: s('Python documentation: Mapping Types — dict', 'https://docs.python.org/3/library/stdtypes.html#mapping-types-dict'),
  pyTimeit: s('Python documentation: timeit — Measure execution time of small code snippets', 'https://docs.python.org/3/library/timeit.html'),
};

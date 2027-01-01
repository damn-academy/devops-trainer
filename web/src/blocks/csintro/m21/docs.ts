// The offline documentation page of the module 21 exam's beyond tasks:
// random.choices and the class random.Random, quoted from
// https://docs.python.org/3/library/random.html (docs.python.org/3 served
// Python 3.15 on 31.12.2026; the course test runs the reference solutions in
// the Python of the code runner).

import type { DocPage } from '../../../core/types';

export const CHOICES_DOC: DocPage = {
  id: 'web/docs.python.org/3/library/random-choices',
  source: 'docs.python.org',
  title: 'random.choices — Python 3 documentation',
  url: 'https://docs.python.org/3/library/random.html#random.choices',
  version: '3',
  license: 'Python Software Foundation License Version 2; © Python Software Foundation',
  sections: [
    { id: 'CHOICES', title: 'random.choices(population, weights=None, *, cum_weights=None, k=1)', body: 'random.choices(population, weights=None, *, cum_weights=None, k=1)\n\n    Return a k sized list of elements chosen from the population with replacement. If the population is empty, raises IndexError.\n\n    If a weights sequence is specified, selections are made according to the relative weights. Alternatively, if a cum_weights sequence is given, the selections are made according to the cumulative weights (perhaps computed using itertools.accumulate()). For example, the relative weights [10, 5, 30, 5] are equivalent to the cumulative weights [10, 15, 45, 50]. Internally, the relative weights are converted to cumulative weights before making selections, so supplying the cumulative weights saves work.\n\n    If neither weights nor cum_weights are specified, selections are made with equal probability. If a weights sequence is supplied, it must be the same length as the population sequence. It is a TypeError to specify both weights and cum_weights.\n\n    The weights or cum_weights can use any numeric type that interoperates with the float values returned by random() (that includes integers, floats, and fractions but excludes decimals). Weights are assumed to be non-negative and finite. A ValueError is raised if all weights are zero.\n\n    For a given seed, the choices() function with equal weighting typically produces a different sequence than repeated calls to choice(). The algorithm used by choices() uses floating-point arithmetic for internal consistency and speed. The algorithm used by choice() defaults to integer arithmetic with repeated selections to avoid small biases from round-off error.\n\n    Added in version 3.6.\n\n    Changed in version 3.9: Raises a ValueError if all weights are zero.' },
    { id: 'RANDOM', title: 'class random.Random([seed])', body: 'class random.Random([seed])\n\n    Class that implements the default pseudo-random number generator used by the random module.' },
  ],
};

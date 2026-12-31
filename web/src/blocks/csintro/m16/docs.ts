// The offline documentation page for the beyond task of the module 16 exam:
// functools.reduce. The text is quoted from
// https://docs.python.org/3/library/functools.html#functools.reduce
// (checked on 31.12.2026, the page of Python 3.15.3), without the
// hyperlink markup. The "roughly equivalent" code is quoted as printed
// there; `sentinel` is a name of that page's Python version.

import type { DocPage } from '../../../core/types';

export const REDUCE_DOC: DocPage = {
  id: 'web/docs.python.org/3/library/functools/reduce',
  source: 'docs.python.org',
  title: 'functools.reduce — Higher-order functions and operations on callable objects — Python 3 documentation',
  url: 'https://docs.python.org/3/library/functools.html#functools.reduce',
  version: '3',
  license: 'Python Software Foundation License Version 2; © Python Software Foundation',
  sections: [
    { id: 'SYNOPSIS', title: 'Signature', body: 'functools.reduce(function, iterable, /[, initial])' },
    {
      id: 'DESCRIPTION',
      title: 'Description',
      body: `Apply function of two arguments cumulatively to the items of iterable, from left to right, so as to reduce the iterable to a single value. For example, reduce(lambda x, y: x+y, [1, 2, 3, 4, 5]) calculates ((((1+2)+3)+4)+5). The left argument, x, is the accumulated value and the right argument, y, is the update value from the iterable. If the optional initial is present, it is placed before the items of the iterable in the calculation, and serves as a default when the iterable is empty. If initial is not given and iterable contains only one item, the first item is returned.

Roughly equivalent to:

initial_missing = sentinel('initial_missing')

def reduce(function, iterable, /, initial=initial_missing):
    it = iter(iterable)
    if initial is initial_missing:
        value = next(it)
    else:
        value = initial
    for element in it:
        value = function(value, element)
    return value

See itertools.accumulate() for an iterator that yields all intermediate values.

Changed in version 3.14: initial is now supported as a keyword argument.`,
    },
  ],
};

// The offline documentation page for the beyond task of the part 4 exam:
// functools.partial. The text is quoted from
// https://docs.python.org/3/library/functools.html#functools.partial
// (checked on 31.12.2026, the page of Python 3.15.3), without the
// hyperlink markup and without the part about Placeholder, which the task
// does not need.

import type { DocPage } from '../../../core/types';

export const PARTIAL_DOC: DocPage = {
  id: 'web/docs.python.org/3/library/functools/partial',
  source: 'docs.python.org',
  title: 'functools.partial — Higher-order functions and operations on callable objects — Python 3 documentation',
  url: 'https://docs.python.org/3/library/functools.html#functools.partial',
  version: '3',
  license: 'Python Software Foundation License Version 2; © Python Software Foundation',
  sections: [
    { id: 'SYNOPSIS', title: 'Signature', body: 'functools.partial(func, /, *args, **keywords)' },
    {
      id: 'DESCRIPTION',
      title: 'Description',
      body: `Return a new partial object which when called will behave like func called with the positional arguments args and keyword arguments keywords. If more arguments are supplied to the call, they are appended to args. If additional keyword arguments are supplied, they extend and override keywords. Roughly equivalent to:

def partial(func, /, *args, **keywords):
    def newfunc(*more_args, **more_keywords):
        return func(*args, *more_args, **(keywords | more_keywords))
    newfunc.func = func
    newfunc.args = args
    newfunc.keywords = keywords
    return newfunc

The partial() function is used for partial function application which “freezes” some portion of a function’s arguments and/or keywords resulting in a new object with a simplified signature. For example, partial() can be used to create a callable that behaves like the int() function where the base argument defaults to 2:

>>> basetwo = partial(int, base=2)
>>> basetwo.__doc__ = 'Convert base 2 string to an int.'
>>> basetwo('10010')
18`,
    },
  ],
};

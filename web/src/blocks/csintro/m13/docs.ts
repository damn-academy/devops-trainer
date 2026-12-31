// The offline documentation page of the module 13 exam's beyond tasks: the
// function itertools.permutations, quoted from
// https://docs.python.org/3/library/itertools.html#itertools.permutations
// (docs.python.org/3 served Python 3.15 on 31.12.2026; permutations behaves
// the same in the Python 3.14 of the code runner).

import type { DocPage } from '../../../core/types';

export const PERMUTATIONS_DOC: DocPage = {
  id: 'web/docs.python.org/3/library/itertools-permutations',
  source: 'docs.python.org',
  title: 'itertools.permutations — Python 3 documentation',
  url: 'https://docs.python.org/3/library/itertools.html#itertools.permutations',
  version: '3',
  license: 'Python Software Foundation License Version 2; © Python Software Foundation',
  sections: [
    { id: 'PERMUTATIONS', title: 'itertools.permutations(iterable, r=None)', body: "itertools.permutations(iterable, r=None)\n\n    Return successive r length permutations of elements from the iterable.\n\n    If r is not specified or is None, then r defaults to the length of the iterable and all possible full-length permutations are generated.\n\n    The output is a subsequence of product() where entries with repeated elements have been filtered out. The length of the output is given by math.perm() which computes n! / (n - r)! when 0 ≤ r ≤ n or zero when r > n.\n\n    The permutation tuples are emitted in lexicographic order according to the order of the input iterable. If the input iterable is sorted, the output tuples will be produced in sorted order.\n\n    Elements are treated as unique based on their position, not on their value. If the input elements are unique, there will be no repeated values within a permutation.\n\n    Roughly equivalent to:\n\n        def permutations(iterable, r=None):\n            # permutations('ABCD', 2) → AB AC AD BA BC BD CA CB CD DA DB DC\n            # permutations(range(3)) → 012 021 102 120 201 210\n\n            pool = tuple(iterable)\n            n = len(pool)\n            r = n if r is None else r\n            if r > n:\n                return\n\n            indices = list(range(n))\n            cycles = list(range(n, n-r, -1))\n            yield tuple(pool[i] for i in indices[:r])\n\n            while n:\n                for i in reversed(range(r)):\n                    cycles[i] -= 1\n                    if cycles[i] == 0:\n                        indices[i:] = indices[i+1:] + indices[i:i+1]\n                        cycles[i] = n - i\n                    else:\n                        j = cycles[i]\n                        indices[i], indices[-j] = indices[-j], indices[i]\n                        yield tuple(pool[i] for i in indices[:r])\n                        break\n                else:\n                    return" },
  ],
};

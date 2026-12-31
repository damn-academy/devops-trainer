// The offline documentation page of the module 10 exam's beyond tasks: the
// method list.sort, quoted from
// https://docs.python.org/3/library/stdtypes.html#list.sort (checked on
// 31.12.2026; the same in the Python 3.14 of the code runner), without the
// hyperlink markup and the links to other pages.

import type { DocPage } from '../../../core/types';

export const LIST_SORT_DOC: DocPage = {
  id: 'web/docs.python.org/3/library/stdtypes-list-sort',
  source: 'docs.python.org',
  title: 'Built-in Types: Lists — list.sort() — Python 3 documentation',
  url: 'https://docs.python.org/3/library/stdtypes.html#list.sort',
  version: '3',
  license: 'Python Software Foundation License Version 2; © Python Software Foundation',
  sections: [
    { id: 'LIST-SORT', title: 'list.sort(*, key=None, reverse=False)', body: "sort(*, key=None, reverse=False)\nThis method sorts the list in place, using only < comparisons between items. Exceptions are not suppressed - if any comparison operations fail, the entire sort operation will fail (and the list will likely be left in a partially modified state).\n\nsort() accepts two arguments that can only be passed by keyword (keyword-only arguments):\n\nkey specifies a function of one argument that is used to extract a comparison key from each list element (for example, key=str.lower). The key corresponding to each item in the list is calculated once and then used for the entire sorting process. The default value of None means that list items are sorted directly without calculating a separate key value.\n\nThe functools.cmp_to_key() utility is available to convert a 2.x style cmp function to a key function.\n\nreverse is a boolean value. If set to True, then the list elements are sorted as if each comparison were reversed.\n\nThis method modifies the sequence in place for economy of space when sorting a large sequence. To remind users that it operates by side effect, it does not return the sorted sequence (use sorted() to explicitly request a new sorted list instance).\n\nThe sort() method is guaranteed to be stable. A sort is stable if it guarantees not to change the relative order of elements that compare equal — this is helpful for sorting in multiple passes (for example, sort by department, then by salary grade).\n\nCPython implementation detail: While a list is being sorted, the effect of attempting to mutate, or even inspect, the list is undefined. The C implementation of Python makes the list appear empty for the duration, and raises ValueError if it can detect that the list has been mutated during a sort." },
  ],
};

// Sources of module 11, each opened by the package that built the module
// (foundations/intro/build/log-w3-a.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  pyDict: s('Python documentation: Mapping Types — dict', 'https://docs.python.org/3/library/stdtypes.html#mapping-types-dict'),
  pyHashable: s('Python documentation: Glossary — hashable', 'https://docs.python.org/3/glossary.html#term-hashable'),
  pyHash: s('Python documentation: hash()', 'https://docs.python.org/3/library/functions.html#hash'),
  pyDeque: s('Python documentation: collections.deque', 'https://docs.python.org/3/library/collections.html#collections.deque'),
  pyHeapq: s('Python documentation: heapq — Heap queue algorithm', 'https://docs.python.org/3/library/heapq.html'),
  pyFaqLists: s('Python documentation: Design and History FAQ — How are lists implemented in CPython?', 'https://docs.python.org/3/faq/design.html#how-are-lists-implemented-in-cpython'),
  pyFaqDict: s('Python documentation: Design and History FAQ — How are dictionaries implemented in CPython?', 'https://docs.python.org/3/faq/design.html#how-are-dictionaries-implemented-in-cpython'),
  pyFaqKeys: s('Python documentation: Design and History FAQ — Why must dictionary keys be immutable?', 'https://docs.python.org/3/faq/design.html#why-must-dictionary-keys-be-immutable'),
};

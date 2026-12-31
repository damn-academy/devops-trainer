// Sources of module 8 «Данные: строки, списки, словари и ссылки», each
// opened by the package that built the module (foundations/intro/build/
// log-w2-a.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  pyStrings: s('Python documentation: An Informal Introduction to Python, Text', 'https://docs.python.org/3/tutorial/introduction.html#text'),
  pyLists: s('Python documentation: An Informal Introduction to Python, Lists', 'https://docs.python.org/3/tutorial/introduction.html#lists'),
  pyDataStructures: s('Python documentation: Data Structures', 'https://docs.python.org/3/tutorial/datastructures.html'),
  pyDicts: s('Python documentation: Data Structures, Dictionaries', 'https://docs.python.org/3/tutorial/datastructures.html#dictionaries'),
  pyMapping: s('Python documentation: Mapping Types — dict', 'https://docs.python.org/3/library/stdtypes.html#mapping-types-dict'),
  pySequence: s('Python documentation: Common Sequence Operations', 'https://docs.python.org/3/library/stdtypes.html#common-sequence-operations'),
  pyIdentity: s('Python documentation: Identity comparisons', 'https://docs.python.org/3/reference/expressions.html#is-not'),
  pyObjects: s('Python documentation: Objects, values and types', 'https://docs.python.org/3/reference/datamodel.html#objects-values-and-types'),
  pyCopy: s('Python documentation: copy — Shallow and deep copy operations', 'https://docs.python.org/3/library/copy.html'),
  pyFiles: s('Python documentation: Reading and Writing Files', 'https://docs.python.org/3/tutorial/inputoutput.html#reading-and-writing-files'),
  pyCounter: s('Python documentation: collections.Counter', 'https://docs.python.org/3/library/collections.html#collections.Counter'),
  composingSequences: s('DeNero J. Composing Programs, 2.3 Sequences', 'https://www.composingprograms.com/pages/23-sequences.html'),
  composingMutable: s('DeNero J. Composing Programs, 2.4 Mutable Data', 'https://www.composingprograms.com/pages/24-mutable-data.html'),
};

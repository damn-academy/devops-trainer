// The offline documentation pages of the final exam (csintro.exam.final):
// the standard library functions that positions 5, 7 and 14 require and the
// course never taught. The texts are quoted from docs.python.org/3 (the pages
// of Python 3.15.3, fetched on 01.01.2027), without the hyperlink markup and
// shortened to the entry the task needs; every function here behaves the same
// in the Python 3.14 of the code runner (the reference solutions run there).

import type { DocPage } from '../../../core/types';

const page = (id: string, title: string, url: string, sections: DocPage['sections']): DocPage => ({
  id: `web/docs.python.org/3/library/${id}`,
  source: 'docs.python.org',
  title,
  url,
  version: '3',
  license: 'Python Software Foundation License Version 2; © Python Software Foundation',
  sections,
});

export const MEDIAN_DOC = page("statistics/median", "statistics.median — Mathematical statistics functions — Python 3 documentation", "https://docs.python.org/3/library/statistics.html#statistics.median", [
  { id: "MEDIAN", title: "statistics.median(data)", body: "statistics.median(data)\n\nReturn the median (middle value) of numeric data, using the common “mean of middle two” method. If data is empty, StatisticsError is raised. data can be a sequence or iterable.\n\nThe median is a robust measure of central location and is less affected by the presence of outliers. When the number of data points is odd, the middle data point is returned:\n\n>>> median([1, 3, 5])\n3\n\nWhen the number of data points is even, the median is interpolated by taking the average of the two middle values:\n\n>>> median([1, 3, 5, 7])\n4.0\n\nThis is suited for when your data is discrete, and you don’t mind that the median may not be an actual data point.\n\nIf the data is ordinal (supports order operations) but not numeric (doesn’t support addition), consider using median_low() or median_high() instead." },
]);

export const FROMISO_DOC = page("datetime/date-fromisoformat", "datetime.date.fromisoformat — Basic date and time types — Python 3 documentation", "https://docs.python.org/3/library/datetime.html#datetime.date.fromisoformat", [
  { id: "FROMISOFORMAT", title: "date.fromisoformat(date_string)", body: "classmethod date.fromisoformat(date_string)\n\nReturn a date corresponding to a date_string given in any valid ISO 8601 format, with the following exceptions:\n\n-\nReduced precision dates are not currently supported (YYYY-MM, YYYY).\n\n-\nExtended date representations are not currently supported (±YYYYYY-MM-DD).\n\n-\nOrdinal dates are not currently supported (YYYY-OOO).\n\nExamples:\n\n>>> import datetime as dt\n>>> dt.date.fromisoformat('2019-12-04')\ndatetime.date(2019, 12, 4)\n>>> dt.date.fromisoformat('20191204')\ndatetime.date(2019, 12, 4)\n>>> dt.date.fromisoformat('2021-W01-1')\ndatetime.date(2021, 1, 4)\n\nAdded in version 3.7.\n\nChanged in version 3.11: Previously, this method only supported the format YYYY-MM-DD." },
  { id: "OPERATIONS", title: "Supported operations of date objects (excerpt)", body: "timedelta = date1 - date2\n\nThis is exact, and cannot overflow. timedelta.seconds and timedelta.microseconds are 0, and date2 + timedelta == date1 after." },
]);

export const PAIRWISE_DOC = page("itertools/pairwise", "itertools.pairwise — Functions creating iterators for efficient looping — Python 3 documentation", "https://docs.python.org/3/library/itertools.html#itertools.pairwise", [
  { id: "PAIRWISE", title: "itertools.pairwise(iterable)", body: "itertools.pairwise(iterable)\n\nReturn successive overlapping pairs taken from the input iterable.\n\nThe number of 2-tuples in the output iterator will be one fewer than the number of inputs. It will be empty if the input iterable has fewer than two values.\n\nRoughly equivalent to:\n\ndef pairwise(iterable):\n    # pairwise('ABCDEFG') → AB BC CD DE EF FG\n\n    iterator = iter(iterable)\n    a = next(iterator, None)\n\n    for b in iterator:\n        yield a, b\n        a = b\n\nAdded in version 3.10." },
]);

export const GROUPBY_DOC = page("itertools/groupby", "itertools.groupby — Functions creating iterators for efficient looping — Python 3 documentation", "https://docs.python.org/3/library/itertools.html#itertools.groupby", [
  { id: "GROUPBY", title: "itertools.groupby(iterable, key=None)", body: "itertools.groupby(iterable, key=None)\n\nMake an iterator that returns consecutive keys and groups from the iterable. The key is a function computing a key value for each element. If not specified or is None, key defaults to an identity function and returns the element unchanged. Generally, the iterable needs to already be sorted on the same key function.\n\nThe operation of groupby() is similar to the uniq filter in Unix. It generates a break or new group every time the value of the key function changes (which is why it is usually necessary to have sorted the data using the same key function). That behavior differs from SQL’s GROUP BY which aggregates common elements regardless of their input order.\n\nThe returned group is itself an iterator that shares the underlying iterable with groupby(). Because the source is shared, when the groupby() object is advanced, the previous group is no longer visible. So, if that data is needed later, it should be stored as a list:\n\ngroups = []\nuniquekeys = []\ndata = sorted(data, key=keyfunc)\nfor k, g in groupby(data, keyfunc):\n    groups.append(list(g))      # Store group iterator as a list\n    uniquekeys.append(k)" },
]);

export const ORDERED_DOC = page("collections/OrderedDict", "collections.OrderedDict — Container datatypes — Python 3 documentation", "https://docs.python.org/3/library/collections.html#collections.OrderedDict", [
  { id: "MOVE_TO_END", title: "move_to_end(key, last=True)", body: "move_to_end(key, last=True)\n\nMove an existing key to either end of an ordered dictionary. The item is moved to the right end if last is true (the default) or to the beginning if last is false. Raises KeyError if the key does not exist:\n\n>>> d = OrderedDict.fromkeys('abcde')\n>>> d.move_to_end('b')\n>>> ''.join(d)\n'acdeb'\n>>> d.move_to_end('b', last=False)\n>>> ''.join(d)\n'bacde'\n\nAdded in version 3.2." },
  { id: "POPITEM", title: "popitem(last=True)", body: "popitem(last=True)\n\nThe popitem() method for ordered dictionaries returns and removes a (key, value) pair. The pairs are returned in LIFO order if last is true or FIFO order if false." },
]);

export const ACCUMULATE_DOC = page("itertools/accumulate", "itertools.accumulate — Functions creating iterators for efficient looping — Python 3 documentation", "https://docs.python.org/3/library/itertools.html#itertools.accumulate", [
  { id: "ACCUMULATE", title: "itertools.accumulate(iterable[, function, *, initial=None])", body: "itertools.accumulate(iterable[, function, *, initial=None])\n\nMake an iterator that returns accumulated sums or accumulated results from other binary functions.\n\nThe function defaults to addition. The function should accept two arguments, an accumulated total and a value from the iterable.\n\nIf an initial value is provided, the accumulation will start with that value and the output will have one more element than the input iterable.\n\nRoughly equivalent to:\n\ndef accumulate(iterable, function=operator.add, *, initial=None):\n    'Return running totals'\n    # accumulate([1,2,3,4,5]) → 1 3 6 10 15\n    # accumulate([1,2,3,4,5], initial=100) → 100 101 103 106 110 115\n    # accumulate([1,2,3,4,5], operator.mul) → 1 2 6 24 120\n\n    iterator = iter(iterable)\n    total = initial\n    if initial is None:\n        try:\n            total = next(iterator)\n        except StopIteration:\n            return\n\n    yield total\n    for element in iterator:\n        total = function(total, element)\n        yield total\n\nTo compute a running minimum, set function to min(). For a running maximum, set function to max(). Or for a running product, set function to operator.mul()." },
]);

export const FROZENSET_DOC = page("stdtypes-frozenset", "Set Types — set, frozenset — Built-in Types — Python 3 documentation", "https://docs.python.org/3/library/stdtypes.html#set-types-set-frozenset", [
  { id: "SETS", title: "Set Types — set, frozenset (excerpt)", body: "A set object is an unordered collection of distinct hashable objects. Common uses include membership testing, removing duplicates from a sequence, and computing mathematical operations such as intersection, union, difference, and symmetric difference.\n\nThere are currently two built-in set types, set and frozenset. The set type is mutable — the contents can be changed using methods like add() and remove(). Since it is mutable, it has no hash value and cannot be used as either a dictionary key or as an element of another set. The frozenset type is immutable and hashable — its contents cannot be altered after it is created; it can therefore be used as a dictionary key or as an element of another set." },
  { id: "FROZENSET", title: "class frozenset(iterable=(), /)", body: "class frozenset(iterable=(), /)\n\nReturn a new set or frozenset object whose elements are taken from iterable. The elements of a set must be hashable. To represent sets of sets, the inner sets must be frozenset objects. If iterable is not specified, a new empty set is returned." },
]);

export const CASEFOLD_DOC = page("stdtypes-str-casefold", "str.casefold — Built-in Types — Python 3 documentation", "https://docs.python.org/3/library/stdtypes.html#str.casefold", [
  { id: "CASEFOLD", title: "str.casefold()", body: "str.casefold()\n\nReturn a casefolded copy of the string. Casefolded strings may be used for caseless matching.\n\nCasefolding is similar to lowercasing but more aggressive because it is intended to remove all case distinctions in a string. For example, the German lowercase letter 'ß' is equivalent to \"ss\". Since it is already lowercase, lower() would do nothing to 'ß'; casefold() converts it to \"ss\". For example:\n\n>>> 'straße'.lower()\n'straße'\n>>> 'straße'.casefold()\n'strasse'\n\nThe casefolding algorithm is described in section 3.13.3 ‘Default Case Folding’ of the Unicode Standard.\n\nAdded in version 3.3." },
]);

export const ZFILL_DOC = page("stdtypes-str-zfill", "str.zfill — Built-in Types — Python 3 documentation", "https://docs.python.org/3/library/stdtypes.html#str.zfill", [
  { id: "ZFILL", title: "str.zfill(width, /)", body: "str.zfill(width, /)\n\nReturn a copy of the string left filled with ASCII '0' digits to make a string of length width. A leading sign prefix ('+'/'-') is handled by inserting the padding after the sign character rather than before. The original string is returned if width is less than or equal to len(s).\n\nFor example:\n\n>>> \"42\".zfill(5)\n'00042'\n>>> \"-42\".zfill(5)\n'-0042'\n\nSee also rjust()." },
]);

export const PROD_DOC = page("math/prod", "math.prod — Mathematical functions — Python 3 documentation", "https://docs.python.org/3/library/math.html#math.prod", [
  { id: "PROD", title: "math.prod(iterable, *, start=1)", body: "math.prod(iterable, *, start=1)\n\nCalculate the product of all the elements in the input iterable. The default start value for the product is 1.\n\nWhen the iterable is empty, return the start value. This function is intended specifically for use with numeric values and may reject non-numeric types.\n\nAdded in version 3.8." },
]);

export const WRAP_DOC = page("textwrap/wrap", "textwrap.wrap — Text wrapping and filling — Python 3 documentation", "https://docs.python.org/3/library/textwrap.html#textwrap.wrap", [
  { id: "WRAP", title: "textwrap.wrap(text, width=70, ...)", body: "textwrap.wrap(text, width=70, *, initial_indent='', subsequent_indent='', expand_tabs=True, replace_whitespace=True, fix_sentence_endings=False, break_long_words=True, drop_whitespace=True, break_on_hyphens=True, tabsize=8, max_lines=None, placeholder=' [...]')\n\nWraps the single paragraph in text (a string) so every line is at most width characters long. Returns a list of output lines, without final newlines.\n\nOptional keyword arguments correspond to the instance attributes of TextWrapper, documented below.\n\nSee the TextWrapper.wrap() method for additional details on how wrap() behaves." },
]);

export const CENTER_DOC = page("stdtypes-str-center", "str.center — Built-in Types — Python 3 documentation", "https://docs.python.org/3/library/stdtypes.html#str.center", [
  { id: "CENTER", title: "str.center(width, fillchar=' ', /)", body: "str.center(width, fillchar=' ', /)\n\nReturn centered in a string of length width. Padding is done using the specified fillchar (default is an ASCII space). The original string is returned if width is less than or equal to len(s). For example:\n\n>>> 'Python'.center(10)\n'  Python  '\n>>> 'Python'.center(10, '-')\n'--Python--'\n>>> 'Python'.center(4)\n'Python'" },
]);

export const FINAL_DOCS: DocPage[] = [MEDIAN_DOC, FROMISO_DOC, PAIRWISE_DOC, GROUPBY_DOC, ORDERED_DOC, ACCUMULATE_DOC, FROZENSET_DOC, CASEFOLD_DOC, ZFILL_DOC, PROD_DOC, WRAP_DOC, CENTER_DOC];

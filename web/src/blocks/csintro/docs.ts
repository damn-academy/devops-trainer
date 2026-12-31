// Pages of the Python documentation for the offline viewer of csintro exams
// (`allowedDocs: ['docs.python.org']`): the built-in functions the beyond
// tasks ask the learner to work out from the documentation. The text is
// quoted from https://docs.python.org/3/library/functions.html (checked on
// 31.12.2026, the page of Python 3.15.3; these entries are the same in the
// Python of the code runner), without the hyperlink markup.

import type { DocPage } from '../../core/types';

const LICENSE = 'Python Software Foundation License Version 2; © Python Software Foundation';
const URL = 'https://docs.python.org/3/library/functions.html';

const fn = (name: string, signature: string, body: string): DocPage => ({
  id: `web/docs.python.org/3/library/functions/${name}`,
  source: 'docs.python.org',
  title: `${name}() — Built-in Functions — Python 3 documentation`,
  url: `${URL}#${name}`,
  version: '3',
  license: LICENSE,
  sections: [
    { id: 'SYNOPSIS', title: 'Signature', body: signature },
    { id: 'DESCRIPTION', title: 'Description', body },
  ],
});

export const CSINTRO_DOCS: DocPage[] = [
  fn('abs', 'abs(number, /)', 'Return the absolute value of a number. The argument may be an integer, a floating-point number, or an object implementing __abs__(). If the argument is a complex number, its magnitude is returned.'),
  fn('divmod', 'divmod(a, b, /)', 'Take two (non-complex) numbers as arguments and return a pair of numbers consisting of their quotient and remainder when using integer division. With mixed operand types, the rules for binary arithmetic operators apply. For integers, the result is the same as (a // b, a % b). For floating-point numbers the result is (q, a % b), where q is usually math.floor(a / b) but may be 1 less than that. In any case q * b + a % b is very close to a, if a % b is non-zero it has the same sign as b, and 0 <= abs(a % b) < abs(b).'),
  fn('max', 'max(iterable, /, *, key=None)\nmax(iterable, /, *, default, key=None)\nmax(arg1, arg2, /, *args, key=None)', 'Return the largest item in an iterable or the largest of two or more arguments.\n\nIf one positional argument is provided, it should be an iterable. The largest item in the iterable is returned. If two or more positional arguments are provided, the largest of the positional arguments is returned.\n\nThere are two optional keyword-only arguments. The key argument specifies a one-argument ordering function like that used for list.sort(). The default argument specifies an object to return if the provided iterable is empty. If the iterable is empty and default is not provided, a ValueError is raised.\n\nIf multiple items are maximal, the function returns the first one encountered.'),
  fn('min', 'min(iterable, /, *, key=None)\nmin(iterable, /, *, default, key=None)\nmin(arg1, arg2, /, *args, key=None)', 'Return the smallest item in an iterable or the smallest of two or more arguments.\n\nIf one positional argument is provided, it should be an iterable. The smallest item in the iterable is returned. If two or more positional arguments are provided, the smallest of the positional arguments is returned.\n\nThere are two optional keyword-only arguments. The key argument specifies a one-argument ordering function like that used for list.sort(). The default argument specifies an object to return if the provided iterable is empty. If the iterable is empty and default is not provided, a ValueError is raised.\n\nIf multiple items are minimal, the function returns the first one encountered.'),
  fn('round', 'round(number, ndigits=None)', 'Return number rounded to ndigits precision after the decimal point. If ndigits is omitted or is None, it returns the nearest integer to its input.\n\nFor the built-in types supporting round(), values are rounded to the closest multiple of 10 to the power minus ndigits; if two multiples are equally close, rounding is done toward the even choice (so, for example, both round(0.5) and round(-0.5) are 0, and round(1.5) is 2). Any integer value is valid for ndigits (positive, zero, or negative). The return value is an integer if ndigits is omitted or None. Otherwise, the return value has the same type as number.\n\nNote: the behavior of round() for floats can be surprising: for example, round(2.675, 2) gives 2.67 instead of the expected 2.68. This is not a bug: it\'s a result of the fact that most decimal fractions can\'t be represented exactly as a float.'),
  fn('sorted', 'sorted(iterable, /, *, key=None, reverse=False)', 'Return a new sorted list from the items in iterable.\n\nHas two optional arguments which must be specified as keyword arguments.\n\nkey specifies a function of one argument that is used to extract a comparison key from each element in iterable (for example, key=str.lower). The default value is None (compare the elements directly).\n\nreverse is a boolean value. If set to True, then the list elements are sorted as if each comparison were reversed.\n\nThe built-in sorted() function is guaranteed to be stable. A sort is stable if it guarantees not to change the relative order of elements that compare equal.'),
  fn('help', 'help()\nhelp(request)', 'Invoke the built-in help system. (This function is intended for interactive use.) If no argument is given, the interactive help system starts on the interpreter console. If the argument is a string, then the string is looked up as the name of a module, function, class, method, keyword, or documentation topic, and a help page is printed on the console. If the argument is any other kind of object, a help page on the object is generated.\n\nNote that if a slash(/) appears in the parameter list of a function when invoking help(), it means that the parameters prior to the slash are positional-only.'),
];

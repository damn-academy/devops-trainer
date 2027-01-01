// The error explainer: an error of the learner's program, explained in the
// language of the page. The core holds the explanations of the common
// errors of Python and JavaScript and of the runner's own stops; a course
// adds or replaces explanations with registerExplanation as its lessons
// meet new errors (csintro §10.1: about 25 types, written in the course
// block). An error without an explanation gets the general one on how to
// read an error message.

import { bi, type Bi } from '../../core/i18n';
import type { ErrInfo, LangId } from './types';

const table = new Map<string, Bi>();

/** `lang` '*' applies to every language. Placeholders: {line}, {name}, {message}. */
export function registerExplanation(lang: LangId | '*', type: string, text: Bi): void {
  table.set(`${lang}:${type}`, text);
}

const py = (type: string, ru: string, en: string) => registerExplanation('python', type, bi(ru, en));
const js = (type: string, ru: string, en: string) => registerExplanation('javascript', type, bi(ru, en));
const all = (type: string, ru: string, en: string) => registerExplanation('*', type, bi(ru, en));

// ── the runner's own stops ──
all(
  'TimeLimit',
  'Программа работала дольше отведённого ей времени, и её остановили. Похоже, цикл не кончается: проверьте, что условие цикла когда-нибудь станет ложным, то есть что переменная из условия меняется внутри цикла и движется в нужную сторону.',
  'The program ran longer than the time it is given, so it was stopped. It looks like a loop never ends: make sure the loop condition becomes false at some point, that is, the variable in the condition changes inside the loop and moves in the right direction.',
);
all(
  'MemoryLimit',
  'Программа заняла больше памяти, чем ей отведено, и её остановили. Обычно память съедает список или строка, которые растут внутри цикла, у которого нет конца.',
  'The program used more memory than it is given, so it was stopped. Usually a list or a string grows inside a loop that never ends.',
);
all('Stopped', 'Вы остановили программу кнопкой «Стоп».', 'You stopped the program with the Stop button.');
all(
  'OutputLimit',
  'Программа напечатала слишком много текста, и её остановили. Обычно это вывод внутри бесконечного цикла.',
  'The program printed too much text, so it was stopped. Usually this is printing inside an endless loop.',
);
all(
  'StepLimit',
  'Пошаговый просмотр записывает не больше 2000 шагов, а программа сделала больше, поэтому запись оборвалась. Уменьшите входные данные, чтобы увидеть программу до конца.',
  'Step-by-step view records at most 2,000 steps, and the program took more, so the recording was cut short. Make the input smaller to see the program to the end.',
);
all(
  'MissingFunction',
  'В программе нет функции `{name}`, которую вызывает проверка. Имя функции должно совпадать с условием задания буква в букву, включая регистр.',
  'The program has no function `{name}`, which the check calls. The function name must match the task exactly, letter case included.',
);
all(
  'TaskError',
  'Проверка этого задания не смогла запуститься. Это ошибка курса, а не ваша: пожалуйста, сообщите о ней кнопкой «Сообщить о проблеме».',
  'The check of this task could not start. This is a mistake in the course, not yours: please report it with the “Report a problem” button.',
);

// ── Python ──
py(
  'SyntaxError',
  'Python не смог прочитать программу: в строке {line} нарушены правила записи языка. Чаще всего это пропущенное двоеточие после `if`, `for`, `while` или `def`, незакрытая скобка или кавычка. Посмотрите и на строку перед ней: незакрытая скобка там обнаруживается только на следующей строке.',
  'Python could not read the program: line {line} breaks the rules of the language. Most often this is a missing colon after `if`, `for`, `while` or `def`, or an unclosed bracket or quote. Look at the line before it too: an unclosed bracket there is only noticed on the next line.',
);
py(
  'IndentationError',
  'Отступ в Python показывает, какие строки входят в блок после `if`, `for` или `def`. В строке {line} отступ не совпадает с соседними строками того же блока. Строки одного блока должны начинаться на одном уровне, а табуляцию с пробелами лучше не смешивать.',
  'In Python, indentation shows which lines belong to the block after `if`, `for` or `def`. The indentation of line {line} does not match the other lines of its block. Lines of one block must start at the same level, and tabs and spaces are best not mixed.',
);
py(
  'TabError',
  'В строке {line} отступ сделан табуляцией, а в соседних строках пробелами, и Python не может понять, на каком уровне стоит эта строка. Сделайте все отступы пробелами.',
  'Line {line} is indented with a tab while the lines around it use spaces, so Python cannot tell which level the line is on. Indent everything with spaces.',
);
py(
  'NameError',
  'В строке {line} программа обратилась к имени `{name}`, которого Python не знает. Так бывает, когда переменную ещё не создали (присваивание стоит ниже по тексту), когда в имени опечатка или другой регистр букв и когда вокруг текста забыли кавычки.',
  'On line {line} the program used the name `{name}`, which Python does not know. This happens when the variable has not been created yet (the assignment comes later in the text), when the name has a typo or different letter case, and when quotes around a piece of text were forgotten.',
);
py(
  'UnboundLocalError',
  'Внутри функции этой переменной присваивается значение, поэтому Python считает её локальной переменной функции, но в строке {line} её читают раньше, чем присвоили.',
  'The variable is assigned inside the function, so Python treats it as the function’s local variable, but line {line} reads it before it is assigned.',
);
py(
  'TypeError',
  'Операция в строке {line} получила значение такого типа, с которым она не работает: например, программа складывает число с текстом в кавычках. Сообщение Python называет типы, которые встретились: `int` означает целое число, `float` дробное число, а `str` текст.',
  'The operation on line {line} got a value of a type it cannot work with: for example, the program adds a number to text in quotes. The message from Python names the types it met: `int` is a whole number, `float` a fraction, and `str` text.',
);
py(
  'ValueError',
  'Тип значения в строке {line} подходит, а само значение нет: например, `int("abc")` не может превратить буквы в число. Посмотрите, какое значение пришло в эту строку, и проверьте его до преобразования.',
  'The type of the value on line {line} is right but the value itself is not: for example, `int("abc")` cannot turn letters into a number. Look at the value that reached this line and check it before converting.',
);
py(
  'IndexError',
  'Программа обратилась к элементу списка или строки по номеру, которого нет. Номера начинаются с нуля, поэтому у списка из трёх элементов последний имеет номер 2. Сравните номер в строке {line} с длиной списка, которую возвращает `len`.',
  'The program asked for an element of a list or string by a position that does not exist. Positions start at zero, so the last element of a three-element list is at position 2. Compare the position on line {line} with the length that `len` returns.',
);
py(
  'KeyError',
  'В словаре нет ключа, который запросила строка {line}. Проверьте ключ на опечатку и на тип: `1` и `"1"` — разные ключи. Метод `get` возвращает запасное значение вместо ошибки, если ключа нет.',
  'The dictionary has no key that line {line} asked for. Check the key for a typo and for its type: `1` and `"1"` are different keys. The `get` method returns a fallback value instead of an error when the key is missing.',
);
py(
  'ZeroDivisionError',
  'В строке {line} программа делит на ноль, а у этой операции нет результата. Найдите, откуда в делителе взялся ноль, и обработайте этот случай отдельно.',
  'On line {line} the program divides by zero, which has no result. Find where the zero in the divisor came from and handle that case separately.',
);
py(
  'AttributeError',
  'У значения в строке {line} нет атрибута или метода, к которому обратилась программа: например, у списка нет метода `push`, а у числа нет метода `append`. Проверьте имя метода и тип значения.',
  'The value on line {line} has no attribute or method the program asked for: for example, a list has no `push` method and a number has no `append`. Check the method name and the type of the value.',
);
py(
  'RecursionError',
  'Функция вызывала саму себя так много раз, что Python остановил программу: глубина вызовов превысила предел в 1000. Обычно у такой рекурсии нет базового случая или он недостижим, потому что аргумент не приближается к нему от вызова к вызову.',
  'The function called itself so many times that Python stopped the program: the depth of calls went over the limit of 1,000. Usually such recursion has no base case, or the base case is never reached because the argument does not get closer to it from call to call.',
);
py(
  'EOFError',
  'Программа вызвала `input()`, а строк ввода больше нет. Проверка задания даёт программе ровно те строки, которые описаны в условии, поэтому лишний вызов `input()` приводит к этой ошибке.',
  'The program called `input()`, but there are no more input lines. The check gives the program exactly the lines described in the task, so an extra call to `input()` leads to this error.',
);
py(
  'ModuleNotFoundError',
  'Такого модуля нет в этой среде. Программы здесь работают без интернета, поэтому доступна стандартная библиотека Python, но не пакеты, которые обычно ставят отдельно.',
  'This module is not available here. Programs run without the internet, so the Python standard library is available, but not packages that are usually installed separately.',
);
py(
  'AssertionError',
  'Условие `assert` в строке {line} оказалось ложным. Так проверка сообщает, что значение не такое, какого от него ждали.',
  'The `assert` condition on line {line} turned out false. This is how a check reports that a value is not what it was expected to be.',
);
py(
  'OverflowError',
  'Результат вычисления в строке {line} слишком велик для числа с плавающей точкой. Целые числа в Python растут без предела, а числа с плавающей точкой ограничены примерно значением 1,8·10³⁰⁸.',
  'The result on line {line} is too large for a floating-point number. Integers in Python grow without limit, but floating-point numbers stop at about 1.8·10³⁰⁸.',
);
py(
  'MemoryError',
  'Программа попыталась занять больше памяти, чем есть у интерпретатора. Обычно это список или строка, которые растут в цикле без конца.',
  'The program tried to take more memory than the interpreter has. Usually a list or a string grows in a loop without end.',
);

// ── JavaScript and TypeScript ──
js(
  'SyntaxError',
  'JavaScript не смог прочитать программу: в строке {line} нарушены правила записи языка. Чаще всего это незакрытая скобка или кавычка, лишняя или пропущенная запятая. Посмотрите и на строки выше: незакрытая скобка обнаруживается позже того места, где её забыли.',
  'JavaScript could not read the program: line {line} breaks the rules of the language. Most often this is an unclosed bracket or quote, or a missing or extra comma. Look at the lines above too: an unclosed bracket is noticed later than where it was forgotten.',
);
js(
  'ReferenceError',
  'В строке {line} программа обратилась к имени `{name}`, которого в этом месте нет. Так бывает, когда в имени опечатка или другой регистр букв и когда переменной, объявленной через `let` или `const`, пользуются раньше строки с объявлением.',
  'On line {line} the program used the name `{name}`, which does not exist at that point. This happens when the name has a typo or different letter case, and when a variable declared with `let` or `const` is used before the line that declares it.',
);
js(
  'TypeError',
  'Значение в строке {line} не умеет того, что с ним делают: `{message}`. Чаще всего программа читает свойство у `undefined` или `null` (значение не нашлось) или вызывает как функцию то, что функцией не является.',
  'The value on line {line} cannot do what the program asks of it: `{message}`. Most often the program reads a property of `undefined` or `null` (a value was not found) or calls something that is not a function.',
);
js(
  'RangeError',
  'Значение вышло за допустимые пределы: `{message}`. Если в сообщении говорится о стеке вызовов, функция вызывала саму себя без конца: у рекурсии нет базового случая или он недостижим.',
  'A value went out of its allowed range: `{message}`. If the message mentions the call stack, a function called itself without end: the recursion has no base case, or it is never reached.',
);
js(
  'ImportError',
  'Подключать модули здесь нельзя: программа работает сама по себе, без файлов и пакетов вокруг неё. Всё нужное для задания уже есть в программе или в её заготовке.',
  'Modules cannot be imported here: the program runs on its own, without files or packages around it. Everything the task needs is already in the program or its starter code.',
);
js(
  'Thrown',
  'Программа выбросила значение, которое не является ошибкой: `{message}`. Выбрасывать лучше объект `Error`, тогда сообщение покажет строку, где это случилось.',
  'The program threw a value that is not an error: `{message}`. It is better to throw an `Error` object, so that the message shows the line where it happened.',
);

const GENERAL = bi(
  'Сообщение об ошибке читается снизу вверх. Последняя строка называет тип ошибки и коротко объясняет её, а строки выше показывают, через какие вызовы программа пришла к этому месту. Номер строки указывает, где ошибку заметили; её причина может быть выше.',
  'An error message is read from the bottom up. The last line names the type of the error and explains it briefly, and the lines above show the calls through which the program got there. The line number says where the error was noticed; its cause may be higher up.',
);

/**
 * Python's syntax errors told apart by their message: «invalid character '«'» from typographic
 * quotes typed by a beginner got only the general text about colons and brackets, under an English
 * message nobody translated (persona round of 31.12.2026). {char} is the character Python named.
 */
const PY_SYNTAX: [RegExp, Bi][] = [
  [/invalid character '([«»“”„‘’])'/, bi(
    'В строке {line} стоит типографская кавычка {char}, а Python понимает только прямые кавычки `"` и `\'`. Такие кавычки подставляет текстовый редактор или клавиатура телефона. Сотрите кавычку и наберите прямую: на клавиатуре это клавиша с двумя короткими чёрточками, а на телефоне её можно поставить кнопкой `"` в ряду символов под редактором.',
    'Line {line} has the typographic quote {char}, while Python understands only the straight quotes `"` and `\'`. Word processors and phone keyboards put such quotes in. Delete it and type a straight quote: on a phone, use the `"` key in the row of symbols under the editor.')],
  [/invalid character '(.)'/, bi(
    'В строке {line} стоит символ {char}, которого не может быть в коде на Python вне кавычек. Чаще всего он попадает в программу вместе со скопированным текстом. Удалите его или возьмите текст в кавычки, если это часть строки.',
    'Line {line} has the character {char}, which cannot appear in Python code outside quotes. Most often it comes in with copied text. Delete it, or put the text in quotes if it is part of a string.')],
  [/unterminated string literal|EOL while scanning string literal/, bi(
    'В строке {line} кавычка открыта, но не закрыта: Python дошёл до конца строки и не нашёл второй кавычки. Поставьте такую же кавычку в конце текста.',
    'In line {line} a quote is opened but not closed: Python reached the end of the line without finding the second quote. Put the same quote at the end of the text.')],
  [/'\(' was never closed|'\[' was never closed|'\{' was never closed/, bi(
    'В строке {line} скобка открыта, но не закрыта. Посчитайте открывающие и закрывающие скобки в этой строке: их должно быть поровну.',
    'In line {line} a bracket is opened but never closed. Count the opening and closing brackets on that line: there must be as many of each.')],
  [/expected ':'/, bi(
    'В конце строки {line} не хватает двоеточия. После `if`, `else`, `for`, `while` и `def` Python ждёт двоеточие, а следующие строки блока пишутся с отступом.',
    'Line {line} is missing a colon at its end. After `if`, `else`, `for`, `while` and `def` Python expects a colon, and the lines of the block below are indented.')],
];

/**
 * Python errors of other types told apart by their message, for the mistakes of a beginner who writes
 * numbers the way school taught: `months_to_fill(1,2, 10, 0,08)` got «leading zeros in decimal integer
 * literals…» with advice about a missing colon, and the `...` gaps of a starter gave a bare TypeError
 * (UX round of csmath, 31.12.2026). {a} and {b} are the numbers Python named.
 */
const PY_MESSAGE: [string, RegExp, Bi][] = [
  ['SyntaxError', /leading zeros in decimal integer literals/, bi(
    'В строке {line} дробное число, похоже, записано через запятую. В Python дробную часть отделяют точкой: `0.08`, а не `0,08`. Запятая в Python разделяет аргументы, поэтому `0,08` читается как два числа, 0 и 08, а число 08 с ведущим нулём Python не принимает.',
    'On line {line} a fraction seems to be written with a comma. In Python the fractional part is separated with a point: `0.08`, not `0,08`. A comma in Python separates arguments, so `0,08` reads as two numbers, 0 and 08, and Python does not accept 08 with a leading zero.')],
  ['TypeError', /takes (\d+) positional arguments? but (\d+) (?:were|was) given/, bi(
    'В строке {line} функцию вызвали с другим числом аргументов, чем она принимает: она ждёт {a}, а получила {b}. Сравните вызов с заголовком `def`: сколько имён стоит в скобках заголовка, столько значений нужно передать при вызове. Если в вызове есть дробные числа, проверьте, что они записаны через точку: `1.2`, а не `1,2`. Запятая в Python разделяет аргументы, поэтому `1,2` Python читает как два аргумента, 1 и 2.',
    'On line {line} the function was called with a different number of arguments than it takes: it expects {a} and got {b}. Compare the call with the `def` header: pass as many values as there are names in the brackets of the header. If the call has fractions, make sure they are written with a point: `1.2`, not `1,2`. A comma in Python separates arguments, so `1,2` is two arguments, 1 and 2.')],
  ['TypeError', /'ellipsis'/, bi(
    'В строке {line} программе встретилось многоточие `...` там, где нужно значение. Так заготовка отмечает места, которые нужно дописать. Замените каждое `...` выражением, о котором говорит комментарий рядом, и запустите программу снова.',
    'On line {line} the program met an ellipsis `...` where a value is needed. This is how the starter marks the places you need to fill in. Replace each `...` with the expression the comment next to it describes, and run the program again.')],
];

/**
 * Names of the module `math` a beginner writes without the module: `log(x)` copied from a formula gave
 * a NameError about typos and quotes, which never said to write `math.log` (UX round of csmath,
 * 31.12.2026). `ln` is the school name of `math.log`.
 */
const MATH_NAMES = new Set(['log', 'log2', 'log10', 'log1p', 'exp', 'sqrt', 'ceil', 'floor', 'trunc', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'pi', 'tau', 'inf', 'factorial', 'gcd', 'lcm', 'comb', 'perm', 'hypot', 'isclose', 'fsum', 'prod', 'radians', 'degrees', 'isqrt', 'dist']);
const PY_MATH_NAME = bi(
  'В строке {line} программа обратилась к имени `{name}`, которого Python не знает. Такая функция есть в модуле `math`, поэтому напишите `math.{name}` и проверьте, что в начале программы стоит строка `import math`: без неё модуль не подключён.',
  'On line {line} the program used the name `{name}`, which Python does not know. The module `math` has it, so write `math.{name}` and make sure the program starts with the line `import math`: without it the module is not available.',
);
const PY_LN = bi(
  'В строке {line} программа обратилась к имени `ln`, которого Python не знает. Натуральный логарифм в Python записывается как `math.log`: напишите `math.log(...)` вместо `ln(...)` и проверьте, что в начале программы стоит строка `import math`.',
  'On line {line} the program used the name `ln`, which Python does not know. In Python the natural logarithm is written `math.log`: write `math.log(...)` instead of `ln(...)` and make sure the program starts with the line `import math`.',
);

/** The explanation of an error in both languages, placeholders filled. */
// An AttributeError that names the type and the method gets an explanation about that pair: «у списка нет push»
// said nothing to a learner who called append on a set (teen persona, lesson 15.1, 01.01.2027).
const PY_ATTR: [RegExp, Bi][] = [
  [/'set' object has no attribute 'append'/, bi('Множество в строке {line} не умеет `append`: у множества нет порядка, поэтому элемент в него добавляют методом `add`, например `seen.add(x)`.', 'The set on line {line} has no `append`: a set has no order, so an element is added to it with `add`, for example `seen.add(x)`.')],
  [/'list' object has no attribute 'add'/, bi('Список в строке {line} не умеет `add`: в конец списка элемент добавляют методом `append`, например `items.append(x)`.', 'The list on line {line} has no `add`: an element is added to the end of a list with `append`, for example `items.append(x)`.')],
];

// A TypeError about a call names functions and arguments; every other one is explained in words of values and
// types, because the first TypeError of the course comes in module 5, before functions (accountant persona, 01.01.2027).
const PY_TYPE: [RegExp, Bi][] = [
  [/positional argument|takes \d+ |missing \d+ required|unexpected keyword argument/, bi(
    'Функцию в строке {line} вызвали с другим числом значений в скобках, чем она принимает. Сравните вызов с заголовком `def`: сколько имён стоит в скобках заголовка, столько значений нужно передать при вызове.',
    'The function on line {line} was called with a different number of values in the brackets than it takes. Compare the call with the `def` header: pass as many values as there are names in the brackets of the header.',
  )],
];

// Indentation is the commonest beginner error after a colon, and the general SyntaxError text sent the accountant
// persona looking for a colon, a bracket or a quote she had not touched (lesson 6.1, 01.01.2027).
const PY_INDENT: [RegExp, Bi][] = [
  [/expected an indented block/, bi(
    'После строки с двоеточием перед строкой {line} Python ждёт строки с отступом, а следующая строка начинается с того же уровня. Сдвиньте строки, которые входят в блок после `if`, `for` или `def`, на четыре пробела вправо, клавишей Tab.',
    'After the line with a colon before line {line}, Python expects indented lines, but the next line starts at the same level. Move the lines that belong to the block after `if`, `for` or `def` four spaces to the right with the Tab key.')],
  [/unexpected indent/, bi(
    'Строка {line} сдвинута вправо, хотя над ней нет строки с двоеточием, которая открывает блок. Уберите у неё лишний отступ клавишами Shift+Tab, чтобы она начиналась на одном уровне с соседними строками.',
    'Line {line} is indented although no line with a colon above it opens a block. Remove the extra indent with Shift+Tab so that it starts at the same level as the lines around it.')],
  [/unindent does not match/, bi(
    'Отступ строки {line} не совпадает ни с одним уровнем выше: строка сдвинута не на четыре пробела, а на другое число. Выровняйте её по строкам того блока, к которому она относится.',
    'The indent of line {line} matches no level above: it is shifted by some number of spaces other than four. Line it up with the lines of the block it belongs to.')],
];

// Reading a variable before it got a value inside a function: most often the line that sets it stands inside a loop
// or an `if` that did not run, because of its indent (teen persona, lesson 15.1, 01.01.2027).
const PY_UNBOUND: [RegExp, Bi][] = [
  [/local variable '([^']+)'/, bi(
    'В строке {line} функция читает переменную `{char}`, которой ещё не присвоено значение. Чаще всего строка, которая её задаёт, стоит внутри цикла или `if` и в этом прогоне не выполнилась, например из-за пустого списка. Проверьте отступы: строка, которая работает с `{char}`, должна стоять внутри того блока, где `{char}` получает значение.',
    'On line {line} the function reads the variable `{char}`, which has no value yet. Most often the line that sets it stands inside a loop or an `if` that did not run this time, for example because the list was empty. Check the indents: the line that uses `{char}` must stand inside the block where `{char}` gets its value.')],
];

export function explain(e: ErrInfo, lang: LangId): Bi {
  const l = lang === 'typescript' ? 'javascript' : lang;
  const syntax = l === 'python' && e.type === 'SyntaxError' ? PY_SYNTAX.find(([re]) => re.test(e.message)) ?? PY_INDENT.find(([re]) => re.test(e.message))
    // A TypeError explained by its message names the expected and given counts and the decimal-comma cause, and keeps the `def` advice.
    : l === 'python' && e.type === 'TypeError' && !PY_MESSAGE.some(([type, re]) => type === e.type && re.test(e.message)) ? PY_TYPE.find(([re]) => re.test(e.message))
    : l === 'python' && e.type === 'AttributeError' ? PY_ATTR.find(([re]) => re.test(e.message))
    : l === 'python' && e.type === 'IndentationError' ? PY_INDENT.find(([re]) => re.test(e.message))
    : l === 'python' && e.type === 'UnboundLocalError' ? PY_UNBOUND.find(([re]) => re.test(e.message)) : undefined;
  if (syntax) {
    const char = e.message.match(syntax[0])?.[1] ?? '';
    const fillS = (x: string) => x.replace(/\{line\}/g, e.line ? String(e.line) : '?').replace(/\{char\}/g, char);
    return { ru: fillS(syntax[1].ru), en: fillS(syntax[1].en) };
  }
  const byMessage = l === 'python' ? PY_MESSAGE.find(([type, re]) => type === e.type && re.test(e.message)) : undefined;
  if (byMessage) {
    const m = e.message.match(byMessage[1]);
    const fillM = (x: string) => x.replace(/\{line\}/g, e.line ? String(e.line) : '?').replace(/\{a\}/g, m?.[1] ?? '?').replace(/\{b\}/g, m?.[2] ?? '?');
    return { ru: fillM(byMessage[2].ru), en: fillM(byMessage[2].en) };
  }
  const mathName = l === 'python' && e.type === 'NameError' && e.name ? (e.name === 'ln' ? PY_LN : MATH_NAMES.has(e.name) ? PY_MATH_NAME : undefined) : undefined;
  const text = mathName ?? table.get(`${l}:${e.type}`) ?? table.get(`*:${e.type}`) ?? GENERAL;
  const fill = (s: string) =>
    s
      .replace(/\{line\}/g, e.line ? String(e.line) : '?')
      .replace(/\{name\}/g, e.name ?? '?')
      .replace(/\{message\}/g, e.message.replace(/`/g, "'"));
  return { ru: fill(text.ru), en: fill(text.en) };
}

/** True when the core or a course has an explanation of its own for this error. */
export function hasExplanation(e: ErrInfo, lang: LangId): boolean {
  const l = lang === 'typescript' ? 'javascript' : lang;
  return table.has(`${l}:${e.type}`) || table.has(`*:${e.type}`);
}

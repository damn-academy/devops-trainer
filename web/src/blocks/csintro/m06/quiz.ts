// Bank items of module 6: the quizzes inside lessons 6.1–6.4, the final quiz
// of the module and the quiz tasks of the exam. "What will it print" items
// are checked against real Python by the course test.

import { bi } from '../../../core/i18n';
import type { LabelItem, OrderItem, QuizItem } from '../../../core/types';
import { mcq, options, predict } from '../shared';

const L = (id: string) => `csintro.m06.${id}`;

// ── 6.1 ──

export const FARE_PREDICT = predict(
  L('fare-predict'),
  bi('Функция `fare` та же, что в программе выше, а вызовы другие. Что напечатает эта программа?', 'The function `fare` is the same as in the program above, but the calls are different. What will this program print?'),
  'def fare(age):\n    if age < 7:\n        return 0\n    if age >= 65:\n        return 15\n    return 30\n\nprint(fare(66))\nprint(fare(6) + fare(7))\n',
  {
    options: options(
      '15\n30',
      ['30\n30', bi('Для возраста 66 первое условие ложно, а второе, `age >= 65`, верно, поэтому функция возвращает 15 и до последней строки не доходит.', 'For the age 66 the first condition is false and the second, `age >= 65`, is true, so the function returns 15 and never reaches the last line.')],
      ['15\n0\n30', bi('Вызовы `fare(6)` и `fare(7)` стоят в одном выражении: сначала каждый заменяется своим значением, 0 и 30, а затем `print` печатает их сумму одной строкой.', 'The calls `fare(6)` and `fare(7)` are in one expression: first each is replaced by its value, 0 and 30, and then `print` prints their sum on one line.')],
      ['15\n60', bi('Для шестилетнего пассажира условие `age < 7` верно, и функция возвращает 0. Семилетнему оно уже не подходит, и он платит 30.', 'For a six-year-old the condition `age < 7` holds, and the function returns 0. A seven-year-old no longer fits it and pays 30.')],
    ),
    explain: bi('Каждый вызов `fare(...)` выполняет тело функции с новым значением `age`, и инструкция `return` подставляет результат на место вызова. Поэтому `fare(6) + fare(7)` превращается в `0 + 30`.', 'Each call `fare(...)` runs the body of the function with a new value of `age`, and the `return` statement puts the result in place of the call. So `fare(6) + fare(7)` becomes `0 + 30`.'),
    concepts: ['csintro.function', 'csintro.return-value'],
  },
);

export const PARAM_ARG = mcq(
  L('param-arg'),
  bi('Программа вызывает `fare(40)` и затем `fare(70)`. Что происходит с именем `age` в заголовке `def fare(age):`?', 'The program calls `fare(40)` and then `fare(70)`. What happens to the name `age` in the header `def fare(age):`?'),
  options(
    bi('При каждом вызове появляется новый кадр, и в нём `age` связано со своим числом: сначала с 40, потом с 70. После вызова кадр исчезает вместе с `age`.', 'Each call gets a new frame in which `age` is bound to its own number: first 40, then 70. After the call the frame disappears together with `age`.'),
    [bi('`age` один раз получает значение 40 и остаётся в глобальном кадре, поэтому второй вызов тоже считает для 40', '`age` gets the value 40 once and stays in the global frame, so the second call also computes for 40'), bi('Параметр живёт в кадре вызова, а не в глобальном кадре. Второй вызов заводит новый кадр, где `age` равно 70.', 'A parameter lives in the frame of the call, not in the global frame. The second call sets up a new frame where `age` is 70.')],
    [bi('`age` не получает значения: число из скобок попадает прямо в `return`', '`age` gets no value: the number in the brackets goes straight into `return`'), bi('Число из скобок вызова связывается с параметром `age`, и тело функции работает уже с `age`.', 'The number in the brackets of the call is bound to the parameter `age`, and the body of the function works with `age`.')],
  ),
  { concepts: ['csintro.parameter', 'csintro.argument'] },
);

export const PRINT_NONE = predict(
  L('print-none'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'def double(x):\n    print(x * 2)\n\ny = double(4)\nprint(y)\n',
  {
    options: options(
      '8\nNone',
      ['8\n8', bi('Функция печатает 8, но ничего не возвращает: в ней нет `return`, поэтому вызов даёт `None`, и это значение получает `y`.', 'The function prints 8 but returns nothing: it has no `return`, so the call gives `None`, and that is the value `y` gets.')],
      ['8', bi('Вторая строка `print(y)` тоже печатает: значение `y` равно `None`, и Python выводит это слово.', 'The second line `print(y)` prints too: the value of `y` is `None`, and Python prints that word.')],
      ['None\n8', bi('Сначала выполняется вызов `double(4)`, и печать внутри функции происходит в этот момент, то есть раньше, чем `print(y)`.', 'The call `double(4)` runs first, and the printing inside the function happens at that moment, before `print(y)`.')],
    ),
    explain: bi('`print` показывает значение человеку, а `return` отдаёт его программе. Функция без `return` возвращает `None`.', '`print` shows a value to a person, and `return` gives it to the program. A function without `return` returns `None`.'),
    concepts: ['csintro.return-value', 'csintro.print'],
  },
);

export const PRINT_BUG: QuizItem = {
  id: L('print-bug'),
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Программа должна напечатать, сколько стоят три поездки взрослого пассажира, но завершается ошибкой `TypeError`. Python сообщает об ошибке в строке 6, где умножается результат вызова. В какой строке причина ошибки, то есть строка, которую нужно исправить?', 'The program must print how much three rides of an adult passenger cost, but it ends with a `TypeError`. Python reports the error in line 6, where the result of the call is multiplied. Which line holds the cause, that is, the line that has to be fixed?'),
  code: 'def fare(age):\n    if age < 7:\n        return 0\n    print(30)\n\ntotal = fare(40) * 3\nprint(total)',
  bug: [4],
  why: {
    4: bi('Для взрослого функция печатает 30, но не возвращает его, поэтому `fare(40)` даёт `None`, а умножить `None` на 3 нельзя. Нужно `return 30`.', 'For an adult the function prints 30 but does not return it, so `fare(40)` gives `None`, and `None` cannot be multiplied by 3. It must be `return 30`.'),
    6: bi('Об ошибке Python сообщает здесь, но исправлять нужно не эту строку, а причину выше: в этой строке умножается то, что вернула функция, а вернула она `None`.', 'Python reports the error here, but the cause is above: this line multiplies what the function returned, and it returned `None`.'),
    3: bi('Эта строка верна: детям до 7 лет функция возвращает 0.', 'This line is correct: for children under 7 the function returns 0.'),
  },
  concepts: ['csintro.return-value'],
};

// ── 6.2 ──

export const SHADOW_PREDICT = predict(
  L('shadow-predict'),
  bi('Что напечатает эта программа? Обратите внимание, что имя `x` есть в трёх местах.', 'What will this program print? Notice that the name `x` appears in three places.'),
  'x = 10\n\ndef a():\n    x = 1\n    return x + b()\n\ndef b():\n    x = 100\n    return x\n\nprint(a())\nprint(x)\n',
  {
    options: options(
      '101\n10',
      ['200\n100', bi('У каждого вызова свой кадр: присваивание `x = 100` внутри `b` создаёт `x` в кадре `b` и не трогает `x` в кадре `a`, где по-прежнему 1.', 'Each call has its own frame: the assignment `x = 100` inside `b` makes `x` in the frame of `b` and does not touch `x` in the frame of `a`, which still holds 1.')],
      ['101\n100', bi('Присваивание внутри функции создаёт локальную переменную, поэтому глобальное `x` после вызовов остаётся равным 10.', 'An assignment inside a function makes a local variable, so the global `x` stays 10 after the calls.')],
      ['110\n10', bi('В `a` имя `x` означает локальное `x`, равное 1, а не глобальное: Python ищет имя сначала в кадре функции.', 'In `a` the name `x` means the local `x`, equal to 1, not the global one: Python looks for a name in the function’s frame first.')],
    ),
    explain: bi('Три `x` в этой программе — это три разных имени в трёх кадрах: глобальном, кадре `a` и кадре `b`. Каждая функция видит своё имя, а глобальное имя остаётся нетронутым.', 'The three `x` are three different names in three frames: the global frame, the frame of `a` and the frame of `b`. A function sees its own name, and the global one stays untouched.'),
    concepts: ['csintro.local-scope', 'csintro.stack-frame'],
  },
);

export const GLOBAL_READ = predict(
  L('global-read'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'rate = 30\n\ndef cost(rides):\n    return rides * rate\n\nrate = 25\nprint(cost(2))\n',
  {
    options: options(
      '50',
      ['60', bi('Функция читает глобальное имя `rate` в момент вызова, а к этому моменту ему уже присвоено 25.', 'The function reads the global name `rate` at the moment of the call, and by then it has already been assigned 25.')],
      ['NameError: name \'rate\' is not defined', bi('Имя `rate` создано на верхнем уровне программы, а такие имена функция видит.', 'The name `rate` is made at the top level of the program, and a function sees such names.')],
    ),
    explain: bi('Читать глобальные имена функция может, и читает их значения на момент вызова, а не на момент определения.', 'A function may read global names, and it reads their values at the moment of the call, not at the moment of the definition.'),
    concepts: ['csintro.global-scope'],
  },
);

export const UNBOUND_PREDICT = predict(
  L('unbound'),
  bi('Что напечатает эта программа? Если Python остановится с ошибкой, выберите строку с ошибкой.', 'What will this program print? If Python stops with an error, choose the line with the error.'),
  'count = 0\n\ndef tick():\n    count = count + 1\n\ntick()\nprint(count)\n',
  {
    options: options(
      "UnboundLocalError: cannot access local variable 'count' where it is not associated with a value",
      ['1', bi('Внутри функции есть присваивание `count = ...`, поэтому Python считает `count` локальной переменной во всём теле функции, а справа от знака равенства у неё ещё нет значения.', 'There is an assignment `count = ...` inside the function, so Python treats `count` as a local variable in the whole body, and on the right of the equals sign it has no value yet.')],
      ['0', bi('До `print` дело не доходит: вызов `tick()` завершается ошибкой.', 'The program never reaches `print`: the call `tick()` ends with an error.')],
    ),
    explain: bi('Если функция присваивает имени значение, это имя локально для всей функции. Чтобы изменить счётчик, функция должна получить его параметром и вернуть новое значение.', 'If a function assigns a value to a name, that name is local to the whole function. To change a counter, the function must take it as a parameter and return the new value.'),
    concepts: ['csintro.local-scope', 'csintro.global-scope'],
  },
);

const frameLabel = (id: string, prompt: ReturnType<typeof bi>, slots: [string, string, string], labels: LabelItem['labels']): LabelItem => ({
  id,
  kind: 'label',
  prompt,
  diagram: {
    width: 420,
    height: 230,
    slots: [
      { id: 'top', x: 30, y: 10, w: 360, h: 60, answer: slots[0], family: 'process' },
      { id: 'mid', x: 30, y: 85, w: 360, h: 60, answer: slots[1], family: 'process' },
      { id: 'bottom', x: 30, y: 160, w: 360, h: 60, answer: slots[2], family: 'kernel' },
    ],
  },
  labels,
  concepts: ['csintro.call-stack', 'csintro.stack-frame'],
});

export const STACK_LABEL = frameLabel(
  L('stack-label'),
  bi(
    'Программа ниже выполняется, и Python как раз дошёл до строки `return price` внутри `fare`. Подпишите кадры стопки сверху вниз.\n\n```python\ndef fare(age):\n    price = 30\n    if age < 7:\n        price = 0\n    return price\n\ndef trip(age, rides):\n    one = fare(age)\n    total = one * rides\n    return total\n\ncost = trip(40, 3)\n```',
    'The program below is running, and Python has just reached the line `return price` inside `fare`. Label the frames of the pile from top to bottom.\n\n```python\ndef fare(age):\n    price = 30\n    if age < 7:\n        price = 0\n    return price\n\ndef trip(age, rides):\n    one = fare(age)\n    total = one * rides\n    return total\n\ncost = trip(40, 3)\n```',
  ),
  ['fare', 'trip', 'global'],
  [
    { id: 'fare', text: bi('кадр fare: age = 40, price = 30', 'frame of fare: age = 40, price = 30') },
    { id: 'trip', text: bi('кадр trip: age = 40, rides = 3', 'frame of trip: age = 40, rides = 3') },
    { id: 'global', text: bi('глобальный кадр: fare и trip, имени cost ещё нет', 'global frame: fare and trip, no name cost yet') },
    { id: 'trip-done', text: bi('кадр trip: age = 40, rides = 3, one = 30, total = 90', 'frame of trip: age = 40, rides = 3, one = 30, total = 90'), why: bi('Имена `one` и `total` появятся в кадре `trip` только после того, как `fare` вернёт значение, а она ещё работает.', 'The names `one` and `total` appear in the frame of `trip` only after `fare` returns a value, and it is still running.') },
    { id: 'cost', text: bi('глобальный кадр: fare, trip и cost = 90', 'global frame: fare, trip and cost = 90'), why: bi('Имя `cost` получит значение, только когда `trip` вернёт результат, то есть после того, как оба верхних кадра исчезнут.', 'The name `cost` gets its value only when `trip` returns its result, that is, after both upper frames are gone.') },
  ],
);

export const STACK_LABEL_EXAM = frameLabel(
  L('stack-label-exam'),
  bi(
    'Программа ниже выполняется, и Python во второй раз дошёл до строки `return h * 60 + m`, то есть вычисляет `end`. Подпишите кадры стопки сверху вниз.\n\n```python\ndef minutes(h, m):\n    return h * 60 + m\n\ndef between(h1, m1, h2, m2):\n    start = minutes(h1, m1)\n    end = minutes(h2, m2)\n    return end - start\n\nd = between(7, 50, 8, 15)\n```',
    'The program below is running, and Python has reached the line `return h * 60 + m` for the second time, that is, it is computing `end`. Label the frames of the pile from top to bottom.\n\n```python\ndef minutes(h, m):\n    return h * 60 + m\n\ndef between(h1, m1, h2, m2):\n    start = minutes(h1, m1)\n    end = minutes(h2, m2)\n    return end - start\n\nd = between(7, 50, 8, 15)\n```',
  ),
  ['minutes', 'between', 'global'],
  [
    { id: 'minutes', text: bi('кадр minutes: h = 8, m = 15', 'frame of minutes: h = 8, m = 15') },
    { id: 'between', text: bi('кадр between: h1 = 7, m1 = 50, h2 = 8, m2 = 15, start = 470', 'frame of between: h1 = 7, m1 = 50, h2 = 8, m2 = 15, start = 470') },
    { id: 'global', text: bi('глобальный кадр: minutes и between, имени d ещё нет', 'global frame: minutes and between, no name d yet') },
    { id: 'first', text: bi('кадр minutes: h = 7, m = 50', 'frame of minutes: h = 7, m = 50'), why: bi('Такой кадр был у первого вызова `minutes`, и он исчез, когда вызов вернул 470, и для второго вызова создан новый кадр.', 'This is the frame of the first call of `minutes`: it disappeared when the call returned 470, and a new frame was made for the second call.') },
    { id: 'end', text: bi('кадр between: start = 470, end = 495', 'frame of between: start = 470, end = 495'), why: bi('Имя `end` появится в кадре `between` только после того, как второй вызов `minutes` вернёт значение.', 'The name `end` appears in the frame of `between` only after the second call of `minutes` returns a value.') },
  ],
);

export const STACK_LABEL_EXAM2 = frameLabel(
  L('stack-label-exam2'),
  bi(
    'Программа ниже выполняется, и Python как раз дошёл до строки `return str(h) + ...` внутри `clock`. Подпишите кадры стопки сверху вниз.\n\n```python\ndef clock(t):\n    h = t // 60\n    m = t % 60\n    return str(h) + ":" + str(m // 10) + str(m % 10)\n\ndef show(dep, now):\n    w = dep - now\n    text = clock(dep)\n    return text + " " + str(w)\n\nline = show(424, 423)\n```',
    'The program below is running, and Python has just reached the line `return str(h) + ...` inside `clock`. Label the frames of the pile from top to bottom.\n\n```python\ndef clock(t):\n    h = t // 60\n    m = t % 60\n    return str(h) + ":" + str(m // 10) + str(m % 10)\n\ndef show(dep, now):\n    w = dep - now\n    text = clock(dep)\n    return text + " " + str(w)\n\nline = show(424, 423)\n```',
  ),
  ['clock', 'show', 'global'],
  [
    { id: 'clock', text: bi('кадр clock: t = 424, h = 7, m = 4', 'frame of clock: t = 424, h = 7, m = 4') },
    { id: 'show', text: bi('кадр show: dep = 424, now = 423, w = 1', 'frame of show: dep = 424, now = 423, w = 1') },
    { id: 'global', text: bi('глобальный кадр: clock и show, имени line ещё нет', 'global frame: clock and show, no name line yet') },
    { id: 'text', text: bi('кадр show: dep = 424, now = 423, w = 1, text = "7:04"', 'frame of show: dep = 424, now = 423, w = 1, text = "7:04"'), why: bi('Имя `text` появится в кадре `show` только после того, как `clock` вернёт значение, а она ещё работает.', 'The name `text` appears in the frame of `show` only after `clock` returns a value, and it is still running.') },
    { id: 'now', text: bi('кадр clock: t = 423, h = 7, m = 3', 'frame of clock: t = 423, h = 7, m = 3'), why: bi('В `clock` передано `dep`, то есть 424, а не `now`.', '`clock` was given `dep`, which is 424, not `now`.') },
  ],
);

// ── 6.3 ──

export const PARSONS: OrderItem = {
  id: L('parsons'),
  kind: 'order',
  prompt: bi(
    'Соберите функцию `next_departure(now, first, last, step)`: расставьте строки в правильном порядке. Строки с пометкой «в теле цикла» записываются с отступом внутри `while`.',
    'Assemble the function `next_departure(now, first, last, step)`: put the lines in the right order. Lines marked “in the loop body” are written with an indent inside `while`.',
  ),
  steps: [
    { id: 'def', text: '`def next_departure(now, first, last, step):`' },
    { id: 'init', text: bi('`t = first`', '`t = first`') },
    { id: 'while', text: bi('`while t < now:`', '`while t < now:`') },
    { id: 'inc', text: bi('`t = t + step` — в теле цикла', '`t = t + step` — in the loop body') },
    { id: 'check', text: bi('`if t > last:`', '`if t > last:`') },
    { id: 'none', text: bi('`return None` — внутри `if`', '`return None` — inside `if`') },
    { id: 'ret', text: bi('`return t`', '`return t`') },
  ],
  explain: bi('Функция начинает с первого трамвая, затем перебирает рейсы по расписанию, пока не дойдёт до времени `now`, и только после цикла проверяет, не вышла ли она за последний рейс.', 'First the function starts from the first tram, then steps through the timetable until it reaches `now`, and only after the loop checks whether it has gone past the last tram.'),
  concepts: ['csintro.function', 'csintro.while-loop'],
};

export const ABSTRACTION_MCQ = mcq(
  L('abstraction'),
  bi('Коллега пишет программу табло и хочет вызвать вашу функцию `clock(t)`. Что ему нужно знать, чтобы ею пользоваться?', 'A colleague is writing the program of a station screen and wants to call your function `clock(t)`. What does he need to know to use it?'),
  options(
    bi('Что функция получает минуты от полуночи и возвращает запись вида 7:05', 'That the function takes minutes since midnight and returns text like 7:05'),
    [bi('Как устроено тело функции: где деление и где остаток', 'How the body of the function is built: where the division and the remainder are'), bi('Чтобы пользоваться функцией, достаточно знать, что она делает, а это описывает строка документации. Тело функции можно переписать, и программа коллеги этого не заметит.', 'To use a function, it is enough to know what it does: that is what the docstring describes. The body can be rewritten, and the colleague’s program will not notice.')],
    [bi('Имена переменных внутри функции, чтобы не назвать свои так же', 'The names of the variables inside the function, so as not to give his own the same names'), bi('Имена внутри функции локальны и не пересекаются с именами в программе коллеги, даже если совпадают.', 'The names inside the function are local and do not clash with the names in the colleague’s program, even if they are the same.')],
  ),
  { concepts: ['csintro.abstraction', 'csintro.docstring'] },
);

export const KEY_PREDICT = predict(
  L('key-predict'),
  bi('Что напечатает эта программа? Функция `sorted` упорядочивает числа по значению, которое для каждого из них возвращает `last_digit`.', 'What will this program print? The function `sorted` orders the numbers by the value `last_digit` returns for each of them.'),
  'def last_digit(n):\n    return n % 10\n\nprint(sorted([25, 31, 12, 40], key=last_digit))\n',
  {
    options: options(
      '[40, 31, 12, 25]',
      ['[12, 25, 31, 40]', bi('В таком порядке числа шли бы, если бы `sorted` сравнивала сами числа, а здесь она сравнивает последние цифры: 0, 1, 2 и 5.', 'That would be the order of the numbers themselves, but here `sorted` compares the last digits: 0, 1, 2 and 5.')],
      ['[0, 1, 2, 5]', bi('Функция `key` только определяет порядок, а в результате остаются сами числа.', 'The `key` function only tells the order, and the answer holds the numbers themselves.')],
    ),
    concepts: ['csintro.higher-order-function'],
  },
);

// ── 6.4 ──

export const ASSERT_PREDICT = predict(
  L('assert-predict'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'def wait(now, dep):\n    return dep - now\n\nprint(wait(10, 25))\nw = wait(30, 25)\nassert w >= 0, w\nprint(w)\n',
  {
    options: options(
      '15\nAssertionError: -5',
      ['15\n-5', bi('Условие `w >= 0` ложно, поэтому `assert` останавливает программу раньше, чем она дойдёт до последнего `print`.', 'The condition `w >= 0` is false, so `assert` stops the program before it reaches the last `print`.')],
      ['AssertionError: -5', bi('Первый `print` выполняется до проверки и успевает напечатать 15.', 'The first `print` runs before the check and has time to print 15.')],
    ),
    explain: bi('`assert условие, сообщение` ничего не делает, если условие верно, а если оно ложно, останавливает программу ошибкой `AssertionError` с этим сообщением.', '`assert condition, message` does nothing if the condition holds, and if it is false, it stops the program with an `AssertionError` carrying that message.'),
    concepts: ['csintro.assert'],
  },
);

export const EDGE_MCQ = mcq(
  L('edge'),
  bi('В функции тарифа вместо `age < 18` написано `age < 17`, и семнадцатилетние платят как взрослые. Какой тест поймает эту ошибку?', 'In the fare function, `age < 17` is written instead of `age < 18`, and seventeen-year-olds pay like adults. Which test will catch this mistake?'),
  options(
    '`assert f(17) == 20`',
    ['`assert f(12) == 20`', bi('Для двенадцатилетнего обе версии возвращают 20, так что тест пройдёт и на неверной функции: ошибка прячется на границе тарифа, у возраста 17.', 'For a twelve-year-old both versions return 20, so the test passes on the wrong function too: the mistake hides at the edge of the fare, at age 17.')],
    ['`assert f(40) == 30`', bi('Для взрослого обе версии возвращают верную цену, потому что ошибка касается только возраста 17.', 'For an adult both versions return the right price, because the mistake affects only age 17.')],
  ),
  { concepts: ['csintro.test-case'] },
);

export const TRY_PREDICT = predict(
  L('try-predict'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'for text in ["12", "abc", "7"]:\n    try:\n        print(int(text) + 1)\n    except ValueError:\n        print(0)\n',
  {
    options: options(
      '13\n0\n8',
      ['13\nValueError: invalid literal for int() with base 10: \'abc\'', bi('Ошибку `ValueError` перехватывает `except`, поэтому программа печатает 0 и идёт дальше.', 'The `except` catches the `ValueError`, so the program prints 0 and goes on.')],
      ['13\n1\n8', bi('Когда `int("abc")` завершается ошибкой, до `+ 1` дело не доходит: Python сразу переходит в ветку `except`.', 'When `int("abc")` ends with an error, the program never gets to `+ 1`: Python goes straight to the `except` branch.')],
    ),
    concepts: ['csintro.exception'],
  },
);

// ── final ──

export const FINAL_SHADOW = predict(
  L('final-shadow'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'n = 5\n\ndef grow(n):\n    n = n + 1\n    return n\n\nprint(grow(n))\nprint(n)\n',
  {
    options: options(
      '6\n5',
      ['6\n6', bi('Параметр `n` — это имя в кадре `grow`, и присваивание ему не меняет глобальное `n`.', 'The parameter `n` is a name in the frame of `grow`; assigning to it does not change the global `n`.')],
      ['5\n5', bi('Функция возвращает новое значение своего `n`, то есть 6.', 'The function returns the new value of its own `n`, which is 6.')],
    ),
    concepts: ['csintro.local-scope', 'csintro.parameter'],
    key: true,
  },
);

export const FINAL_PRINT: QuizItem = {
  id: L('final-print'),
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Программа должна напечатать время прибытия 612, но завершается ошибкой `TypeError`. Python сообщает об ошибке в строке 6, где умножается результат вызова. В какой строке причина ошибки, то есть строка, которую нужно исправить?', 'The program must print the arrival time 612, but it ends with a `TypeError`. Python reports the error in line 6, where the result of the call is multiplied. Which line holds the cause, that is, the line that has to be fixed?'),
  code: 'def travel(stops, per_stop):\n    print(stops * per_stop)\n\ndef arrival(dep, stops, per_stop):\n    return dep + travel(stops, per_stop)\n\nprint(arrival(600, 4, 3))',
  bug: [2],
  why: {
    2: bi('`travel` печатает 12, но возвращает `None`, и в `arrival` к числу 600 прибавляется `None`. Нужно `return stops * per_stop`.', '`travel` prints 12 but returns `None`, and `arrival` adds `None` to 600. It must be `return stops * per_stop`.'),
    5: bi('Python сообщает об ошибке в этой строке, но сама строка верна: она складывает то, что вернула `travel`.', 'Python reports the error on this line, but the line itself is right: it adds what `travel` returned.'),
    7: bi('Вызов в этой строке верен: 600, 4 и 3 становятся значениями параметров `dep`, `stops` и `per_stop`.', 'The call is right: 600, 4 and 3 become the values of the parameters `dep`, `stops` and `per_stop`.'),
  },
  concepts: ['csintro.return-value'],
  key: true,
};

export const FINAL_CALL_ORDER: OrderItem = {
  id: L('final-call-order'),
  kind: 'order',
  prompt: bi('Python выполняет строку `price = fare(40)`. Расставьте события в том порядке, в каком они происходят.', 'Python runs the line `price = fare(40)`. Put the events in the order in which they happen.'),
  steps: [
    { id: 'frame', text: bi('Появляется новый кадр функции `fare`', 'A new frame of the function `fare` appears') },
    { id: 'bind', text: bi('В новом кадре имя `age` связывается со значением 40', 'In the new frame the name `age` is bound to the value 40') },
    { id: 'body', text: bi('Выполняются строки тела `fare`', 'The lines of the body of `fare` run') },
    { id: 'return', text: bi('`return` отдаёт значение, и кадр `fare` исчезает', '`return` gives back the value, and the frame of `fare` disappears') },
    { id: 'assign', text: bi('Имя `price` связывается с возвращённым значением', 'The name `price` is bound to the returned value') },
  ],
  concepts: ['csintro.call-stack', 'csintro.stack-frame'],
};

export const FINAL_TESTS_MCQ = mcq(
  L('final-tests'),
  bi('Все семь `assert` к функции тарифа прошли. Что это доказывает?', 'All seven asserts for the fare function passed. What does this prove?'),
  options(
    bi('Что функция верна на этих семи возрастах, а на остальных ошибка ещё возможна', 'That the function is right for these seven ages; a mistake is still possible for the others'),
    [bi('Что функция верна для любого возраста', 'That the function is right for any age'), bi('Тест проверяет только те случаи, которые в нём записаны. Поэтому тесты пишут на границах, где ошибаются чаще всего, но доказательством верности они не становятся.', 'A test checks only the cases written in it. That is why tests are written at the edges, where mistakes happen most often, but they do not become a proof of correctness.')],
    [bi('Ничего: `assert` проверяет только, что программа запускается', 'Nothing: `assert` checks only that the program starts'), bi('`assert` проверяет условие: если `fare(17)` вернёт не 20, программа остановится с `AssertionError`.', '`assert` checks a condition: if `fare(17)` returns something other than 20, the program stops with an `AssertionError`.')],
  ),
  { concepts: ['csintro.test-case'] },
);

export const FINAL_SCOPE_MCQ = mcq(
  L('final-scope'),
  bi('В программе есть глобальное имя `total = 0`, а внутри функции `board` написано `total = 12`. Что станет с глобальным `total` после вызова `board()`?', 'The program has a global name `total = 0`, and the function `board` contains `total = 12`. What happens to the global `total` after the call `board()`?'),
  options(
    bi('Останется равным 0: функция создала свою локальную переменную `total`', 'It stays 0: the function made its own local variable `total`'),
    [bi('Станет равным 12', 'It becomes 12'), bi('Присваивание внутри функции создаёт имя в её кадре, и глобальное имя оно не трогает. Изменить глобальное имя изнутри функции можно только инструкцией `global`, но лучше вернуть значение через `return`.', 'An assignment inside a function makes a name in its frame and does not touch the global name. It can be changed only with the `global` statement, and it is better to return the value with `return`.')],
    [bi('Python остановится с ошибкой, потому что имя уже занято', 'Python stops with an error because the name is taken'), bi('Одно и то же имя может существовать в разных кадрах, и ошибки в этом нет.', 'The same name can live in different frames, and that is not an error.')],
  ),
  { concepts: ['csintro.local-scope', 'csintro.global-scope'] },
);

// ── exam ──

export const EXAM_ABSTRACTION = mcq(
  L('exam-abstraction'),
  bi('Депо переписало тело функции `fare`: раньше она проверяла возраст цепочкой `if`, теперь считает иначе, но для любого возраста возвращает ту же цену. Что нужно поменять в двадцати местах программы, где вызывается `fare`?', 'The depot rewrote the body of the function `fare`: it used to check the age with a chain of `if`, now it computes differently, but for any age it returns the same price. What has to change in the twenty places of the program that call `fare`?'),
  options(
    bi('Ничего: места вызова зависят только от того, что функция получает и возвращает', 'Nothing: the places that call it depend only on what the function takes and returns'),
    [bi('Каждое место вызова, потому что поменялась функция', 'Every place that calls it, because the function changed'), bi('Поменялось то, как функция считает, а то, что она делает, осталось прежним. Вызывающий код видит только второе, и в этом состоит смысл абстракции.', 'What changed is how the function computes, and what it does stayed the same. The calling code sees only the latter: that is the point of abstraction.')],
    [bi('Имена переменных в местах вызова, чтобы они совпадали с новыми именами внутри функции', 'The variable names at the calling places, so that they match the new names inside the function'), bi('Имена внутри функции локальны, и вызывающему коду до них нет дела.', 'The names inside the function are local, and the calling code does not care about them.')],
  ),
  { concepts: ['csintro.abstraction'] },
);

export const M06_QUIZ_ITEMS: QuizItem[] = [
  FARE_PREDICT, PARAM_ARG, PRINT_NONE, PRINT_BUG,
  SHADOW_PREDICT, GLOBAL_READ, UNBOUND_PREDICT, STACK_LABEL,
  PARSONS, ABSTRACTION_MCQ, KEY_PREDICT,
  ASSERT_PREDICT, EDGE_MCQ, TRY_PREDICT,
  FINAL_SHADOW, FINAL_PRINT, FINAL_CALL_ORDER, FINAL_TESTS_MCQ, FINAL_SCOPE_MCQ,
];

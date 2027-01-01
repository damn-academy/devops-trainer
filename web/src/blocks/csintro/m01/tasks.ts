// Code tasks of module 1: the editors of lessons 1.1 and 1.2, the warehouse
// lab and the exam variants. Programs of this module have no input() and no
// functions yet, so the checks look at what a program prints: fixed outputs
// through `layer:csintro.output` (it accepts the Russian and the English
// text of a starter), and computations through `layer:csintro.inputs`,
// which puts other numbers into the first lines of the program.

import { bi } from '../../../core/i18n';
import type { InputsTest, OutputTest } from '../layer';
import type { CsTask } from '../shared';

const out = (id: string, o: Omit<OutputTest, 'kind' | 'id'>): OutputTest => ({ kind: 'layer:csintro.output', id, ...o });
const inputs = (id: string, names: string[], sets: (number | string)[][], ref: string): InputsTest => ({ kind: 'layer:csintro.inputs', id, names, sets, ref });
const L = ['csintro'];

// ── Lesson 1.1 ──

export const RUN: CsTask = {
  id: 'csintro.m01.run',
  trace: false,
  title: bi('Первая программа', 'The first program'),
  prompt: bi('Нажмите «Запустить» и посмотрите, что программа напечатает в панели вывода.', 'Press Run and see what the program prints in the output panel.'),
  starter: bi(
    'print("Привет, Северная пристань!")\nprint("Секунд в году:")\nprint(365 * 24 * 60 * 60)\n',
    'print("Hello, North Wharf!")\nprint("Seconds in a year:")\nprint(365 * 24 * 60 * 60)\n',
  ),
};

export const GREET: CsTask = {
  id: 'csintro.m01.greet',
  trace: false,
  title: bi('Приветствие для Милы', 'A greeting for Mila'),
  prompt: bi('Измените первую строку так, чтобы программа печатала `Привет, Мила!`, а вторую строку оставьте как есть.', 'Change the first line so that the program prints `Hello, Mila!`, and leave the second line as it is.'),
  starter: bi('print("Привет, Северная пристань!")\nprint("Заказов за ночь: 1200")\n', 'print("Hello, North Wharf!")\nprint("Orders overnight: 1200")\n'),
  tests: [out('greet', { any: ['Привет, Мила!\nЗаказов за ночь: 1200', 'Hello, Mila!\nOrders overnight: 1200'] })],
  layers: L,
  pass: ['print("Привет, Мила!")\nprint("Заказов за ночь: 1200")\n', "print('Hello, Mila!')\nprint('Orders overnight: 1200')\n"],
  fail: ['print("Привет, Мила")\nprint("Заказов за ночь: 1200")\n', 'print("Hello, Mila!")\n', 'print(Hello, Mila!)\nprint("Orders overnight: 1200")\n'],
};

export const LEAP: CsTask = {
  id: 'csintro.m01.leap',
  trace: false,
  title: bi('Секунды високосного года', 'Seconds in a leap year'),
  prompt: bi('В високосном году 366 дней. Измените программу так, чтобы она считала и печатала, сколько секунд в таком году.', 'A leap year has 366 days. Change the program so that it computes and prints how many seconds such a year has.'),
  starter: 'print(365 * 24 * 60 * 60)\n',
  tests: [out('leap', { any: ['31622400'] })],
  layers: L,
  pass: ['print(366 * 24 * 60 * 60)\n', 'print(366 * 86400)\n'],
  fail: ['print("366 * 24 * 60 * 60")\n', 'print(366 * 24 * 60)\n'],
};

export const OWN: CsTask = {
  id: 'csintro.m01.own',
  trace: false,
  title: bi('Своя строка', 'A line of your own'),
  prompt: bi('Допишите третью строку, которая напечатает любой текст на ваш выбор. Текст ставится в кавычки внутри скобок, как в первых двух строках.', 'Add a third line that prints any text you like. The text goes in quotation marks inside the brackets, as in the first two lines.'),
  starter: bi('print("Склад открыт")\nprint("Смена начинается в 22:00")\n', 'print("The warehouse is open")\nprint("The shift starts at 22:00")\n'),
  tests: [out('own', { lines: 3 })],
  layers: L,
  pass: ['print("Склад открыт")\nprint("Смена начинается в 22:00")\nprint("Мила на месте")\n', 'print("The warehouse is open")\nprint("The shift starts at 22:00")\nprint(2 * 21)\n'],
  fail: ['print("Склад открыт")\nprint("Смена начинается в 22:00")\nprint(Мила на месте)\n'],
};

// ── Lesson 1.2 ──

export const QUOTE: CsTask = {
  id: 'csintro.m01.quote',
  trace: false,
  title: bi('Потерянная кавычка', 'A lost quotation mark'),
  prompt: bi('Запустите программу, прочитайте сообщение об ошибке и исправьте строку, на которую оно указывает.', 'Run the program, read the error message and fix the line it points to.'),
  starter: bi('print("Склад открыт)\n', 'print("The warehouse is open)\n'),
  tests: [out('quote', { any: ['Склад открыт', 'The warehouse is open'] })],
  layers: L,
  pass: ['print("Склад открыт")\n', "print('The warehouse is open')\n"],
  fail: ['print(Склад открыт)\n', 'print("Склад открыт)")\n'],
};

export const NAME: CsTask = {
  id: 'csintro.m01.name',
  trace: false,
  title: bi('Имя с опечаткой', 'A name with a typo'),
  prompt: bi('Программа должна напечатать 1200, но останавливается с ошибкой. Найдите по сообщению, какое имя Python не узнал, и исправьте опечатку.', 'The program should print 1200, but it stops with an error. Use the message to find which name Python did not recognise, and fix the typo.'),
  starter: 'orders = 1200\nprint(order)\n',
  tests: [out('name', { any: ['1200'] })],
  layers: L,
  pass: ['orders = 1200\nprint(orders)\n', 'order = 1200\nprint(order)\n'],
  fail: ['orders = 1200\nprint("orders")\n', 'orders = 1200\nprint(Orders)\n'],
};

export const GLUE: CsTask = {
  id: 'csintro.m01.glue',
  trace: false,
  title: bi('Текст и число', 'Text and a number'),
  prompt: bi('Программа должна напечатать строку с текстом и числом заказов, но Python отказывается складывать текст с числом. Исправьте строку так, чтобы напечаталось то же самое без ошибки.', 'The program should print a line with text and the number of orders, but Python refuses to add text to a number. Fix the line so that the same thing is printed without an error.'),
  starter: bi('print("Заказов: " + 1200)\n', 'print("Orders: " + 1200)\n'),
  tests: [out('glue', { any: ['Заказов: 1200', 'Orders: 1200'] })],
  layers: L,
  pass: ['print("Заказов:", 1200)\n', 'print("Orders: " + "1200")\n', 'print("Заказов: " + str(1200))\n'],
  fail: ['print("Заказов: " + 1200)\n', 'print("Заказов: ", 1200)\n'],
};

// ── Lab 1.L ──

const LAB_REF = 'from math import ceil\norders = 1200\nspeed = 50\nhours = orders / speed\nprint(hours)\nprint(ceil(hours / 6))\n';
const LAB_HEAD = 'from math import ceil\norders = 1200\nspeed = 50\n';

export const LAB: CsTask = {
  id: 'csintro.m01.lab',
  trace: false,
  title: bi('Калькулятор склада', 'The warehouse calculator'),
  prompt: bi(
    'Первые строки уже готовы: за ночь пришло 1200 заказов, а один сборщик собирает 50 заказов в час. Допишите программу так, чтобы она печатала две строки: сколько часов займёт вся работа у одного сборщика и сколько сборщиков нужно вызвать, чтобы уложиться в смену из шести часов. Людей бывает только целое число, поэтому второе число округляйте вверх: если по расчёту выходит 4.5 сборщика, вызвать нужно пятерых. Округляет вверх `ceil`, который подключает первая строка программы: `ceil(4.5)` даёт 5, а `ceil(4.0)` даёт 4. Программа должна вычислять оба числа из значений `orders` и `speed`, потому что проверка подставит в эти строки другие числа.',
    'The first lines are ready: 1200 orders came in overnight, and one picker picks 50 orders an hour. Finish the program so that it prints two lines: how many hours the whole job takes one picker, and how many pickers to call in to finish within a six-hour shift. People come only in whole numbers, so round the second number up: if the calculation gives 4.5 pickers, you need to call in five. Rounding up is done by `ceil`, which the first line of the program brings in: `ceil(4.5)` gives 5, and `ceil(4.0)` gives 4. The program must compute both numbers from the values of `orders` and `speed`, because the check will put other numbers into those lines.',
  ),
  starter: bi(`${LAB_HEAD}# часов у одного сборщика:\n\n# сборщиков на смену в 6 часов, округлено вверх:\n\n`, `${LAB_HEAD}# hours for one picker:\n\n# pickers for a 6-hour shift, rounded up:\n\n`),
  goals: [
    { id: 'given', label: bi('Вывод для 1200 заказов и скорости 50 верен', 'The output for 1200 orders at speed 50 is right'), check: { when: 'code.tasks[id="csintro.m01.lab"].tests[id=given].pass = true' } },
    { id: 'other', label: bi('Вывод верен и для четырёх других наборов чисел, в том числе с дробным числом сборщиков', 'The output is also right for four other sets of numbers, including one with a fractional number of pickers'), check: { when: 'code.tasks[id="csintro.m01.lab"].tests[id=other].pass = true' } },
  ],
  tests: [
    { ...inputs('given', ['orders', 'speed'], [[1200, 50]], LAB_REF), title: bi('Числа из задания: 1200 заказов, 50 в час', 'The numbers of the task: 1200 orders, 50 an hour') },
    { ...inputs('other', ['orders', 'speed'], [[900, 30], [1000, 40], [1500, 25], [480, 40]], LAB_REF), title: bi('Другие числа в строках orders и speed', 'Other numbers in the lines orders and speed') },
  ],
  layers: L,
  pass: [
    LAB_REF,
    `${LAB_HEAD}print(orders / speed)\nprint(ceil(orders / speed / 6))\n`,
    `${LAB_HEAD}h = orders / speed\nprint(h)\nprint(ceil(orders / (speed * 6)))\n`,
  ],
  fail: [
    `${LAB_HEAD}print(24.0)\nprint(4)\n`,
    `${LAB_HEAD}print(orders / speed)\nprint(orders / speed / 6)\n`,
    `${LAB_HEAD}print(orders / speed)\nprint(round(orders / speed / 6))\n`,
    `${LAB_HEAD}print(orders / speed)\nprint(ceil(orders / 6))\n`,
  ],
};

// ── Exam: fix a program (critical) ──

const fixTask = (id: string, title: [string, string], prompt: [string, string], starter: string | [string, string], any: string[], pass: string[], fail: string[]): CsTask => ({
  id: `csintro.exam.m01.${id}`,
  title: bi(...title),
  prompt: bi(...prompt),
  starter: typeof starter === 'string' ? starter : bi(...starter),
  tests: [out(id, { any })],
  layers: L,
  pass,
  fail,
});

export const FIX: CsTask[] = [
  fixTask(
    'fix-a',
    ['Смена Милы', 'Mila’s shift'],
    ['Программа должна напечатать две строки: `Смена: 6` и число `360`, но не запускается. Найдите ошибки и исправьте их.', 'The program should print two lines, `Shift: 6` and the number `360`, but it does not run. Find the errors and fix them.'],
    ['hours = 6\nprint("Смена: " + hours)\nprint(hours * 60\n', 'hours = 6\nprint("Shift: " + hours)\nprint(hours * 60\n'],
    ['Смена: 6\n360', 'Shift: 6\n360'],
    ['hours = 6\nprint("Смена:", hours)\nprint(hours * 60)\n', 'hours = 6\nprint("Shift: " + str(hours))\nprint(hours * 60)\n'],
    ['hours = 6\nprint("Смена:", hours)\nprint(hours * 6)\n', 'hours = 6\nprint("Смена: " + hours)\nprint(hours * 60)\n'],
  ),
  fixTask(
    'fix-b',
    ['Палеты', 'Pallets'],
    ['Программа должна напечатать `Палет: 12`, а в следующей строке число `480`, то есть сколько коробок лежит на этих палетах. Найдите ошибку и исправьте её.', 'The program should print `Pallets: 12` and then, on the next line, `480`, the number of boxes on those pallets. Find the error and fix it.'],
    ['pallets = 12\nprint("Палет:", palets)\nprint(pallets * 40)\n', 'pallets = 12\nprint("Pallets:", palets)\nprint(pallets * 40)\n'],
    ['Палет: 12\n480', 'Pallets: 12\n480'],
    ['pallets = 12\nprint("Палет:", pallets)\nprint(pallets * 40)\n', 'palets = 12\nprint("Pallets:", palets)\nprint(palets * 40)\n'],
    ['pallets = 12\nprint("Палет:", "pallets")\nprint(pallets * 40)\n', 'pallets = 12\nprint("Палет:", pallets)\nprint(pallets + 40)\n'],
  ),
  fixTask(
    'fix-c',
    ['Ворота склада', 'The loading dock'],
    ['Программа должна напечатать `Ворота открыты` и в следующей строке `с 22:00`. Найдите ошибку и исправьте её.', 'The program should print `The dock is open` and on the next line `from 22:00`. Find the error and fix it.'],
    ['print("Ворота открыты)\nprint("с 22:00")\n', 'print("The dock is open)\nprint("from 22:00")\n'],
    ['Ворота открыты\nс 22:00', 'The dock is open\nfrom 22:00'],
    ['print("Ворота открыты")\nprint("с 22:00")\n', "print('The dock is open')\nprint('from 22:00')\n"],
    ['print("Ворота открыты с 22:00")\n', 'print("Ворота открыты)")\nprint("с 22:00")\n'],
  ),
  fixTask(
    'fix-d',
    ['Ночные заказы', 'Night orders'],
    ['Программа должна напечатать `Заказов: 1200`, а в следующей строке число `150.0`: столько заказов в среднем приходится на каждый из восьми ночных часов. Найдите ошибки и исправьте их.', 'The program should print `Orders: 1200` and then, on the next line, `150.0`, the average number of orders for each of the eight night hours. Find the errors and fix them.'],
    ['orders = 1200\nprint("Заказов: " + orders)\nprint(Orders / 8)\n', 'orders = 1200\nprint("Orders: " + orders)\nprint(Orders / 8)\n'],
    ['Заказов: 1200\n150.0', 'Orders: 1200\n150.0'],
    ['orders = 1200\nprint("Заказов:", orders)\nprint(orders / 8)\n', 'orders = 1200\nprint("Orders: " + str(orders))\nprint(orders / 8)\n'],
    ['orders = 1200\nprint("Заказов:", orders)\nprint(orders * 8)\n', 'orders = 1200\nprint("Заказов:", orders)\nprint(Orders / 8)\n'],
  ),
];

// ── Exam: write a program with a computation ──

const calcTask = (id: string, title: [string, string], prompt: [string, string], names: string[], first: (number | string)[], sets: (number | string)[][], ref: string, pass: string[], fail: string[]): CsTask => {
  const head = names.map((n, i) => `${n} = ${first[i]}`).join('\n') + '\n';
  return {
    id: `csintro.exam.m01.${id}`,
    title: bi(...title),
    prompt: bi(...prompt),
    starter: head,
    tests: [inputs(id, names, [first, ...sets], head + ref)],
    layers: L,
    pass: pass.map((x) => head + x),
    fail: fail.map((x) => head + x),
  };
};

export const CALC: CsTask[] = [
  calcTask('calc-a', ['Заказы в час', 'Orders per hour'], ['За смену в `hours` часов склад отправил `orders` заказов. Допишите программу так, чтобы она печатала, сколько заказов склад отправлял в среднем за час. Программа должна вычислять это число из значений в первых строках.', 'During a shift of `hours` hours the warehouse sent out `orders` orders. Finish the program so that it prints how many orders the warehouse sent out per hour on average. The program must compute the number from the values in the first lines.'], ['orders', 'hours'], [960, 8], [[700, 7], [1000, 8], [360, 6]], 'print(orders / hours)\n', ['print(orders / hours)\n', 'avg = orders / hours\nprint(avg)\n'], ['print(120.0)\n', 'print(hours / orders)\n']),
  calcTask('calc-b', ['Вес груза', 'The weight of a load'], ['На палете `boxes` коробок, каждая весит `weight` килограммов. Допишите программу так, чтобы она печатала вес всех коробок на палете.', 'A pallet holds `boxes` boxes, each weighing `weight` kilograms. Finish the program so that it prints the weight of all the boxes on the pallet.'], ['boxes', 'weight'], [48, 12.5], [[10, 3], [36, 20.5], [7, 1.25]], 'print(boxes * weight)\n', ['print(boxes * weight)\n', 'print(weight * boxes)\n'], ['print(600.0)\n', 'print(boxes + weight)\n']),
  calcTask('calc-c', ['Минуты смены', 'Minutes of a shift'], ['Смена длится `hours` часов, а перерывы занимают `rest` минут. Допишите программу так, чтобы она печатала, сколько минут смены остаётся на работу.', 'A shift lasts `hours` hours, and breaks take `rest` minutes. Finish the program so that it prints how many minutes of the shift are left for work.'], ['hours', 'rest'], [8, 45], [[6, 30], [10, 60], [7, 0]], 'print(hours * 60 - rest)\n', ['print(hours * 60 - rest)\n', 'print(60 * hours - rest)\n'], ['print(435)\n', 'print((hours - rest) * 60)\n']),
  calcTask('calc-d', ['Место на полках', 'Room on the shelves'], ['В секции `shelves` полок, на каждую помещается `per_shelf` коробок, а `taken` мест уже занято. Допишите программу так, чтобы она печатала, сколько коробок ещё поместится.', 'A section has `shelves` shelves, each holds `per_shelf` boxes, and `taken` places are already filled. Finish the program so that it prints how many more boxes will fit.'], ['shelves', 'per_shelf', 'taken'], [12, 20, 130], [[5, 10, 0], [8, 15, 100], [20, 30, 599]], 'print(shelves * per_shelf - taken)\n', ['print(shelves * per_shelf - taken)\n', 'free = shelves * per_shelf - taken\nprint(free)\n'], ['print(110)\n', 'print(shelves * per_shelf)\n']),
];

// ── Exam beyond: abs() and max() from the built-in help ──

export const BEYOND: CsTask[] = [
  { ...calcTask('abs-a', ['Расстояние между стеллажами', 'The distance between racks'], ['Стеллажи пронумерованы вдоль прохода. Сборщик стоит у стеллажа `a`, а следующий заказ лежит у стеллажа `b`. Напечатайте, сколько стеллажей ему нужно пройти, в какую бы сторону он ни шёл. Функцию, которая отбрасывает знак числа, найдите во встроенной справке: `help(abs)`.', 'The racks are numbered along the aisle. A picker stands at rack `a`, and the next order is at rack `b`. Print how many racks he has to walk past, whichever way he goes. Find the function that drops the sign of a number in the built-in help: `help(abs)`.'], ['a', 'b'], [17, 9], [[3, 40], [25, 25], [0, 12]], 'print(abs(a - b))\n', ['print(abs(a - b))\n', 'print(abs(b - a))\n'], ['print(a - b)\n', 'print(8)\n']) },
  { ...calcTask('abs-b', ['Ошибка весов', 'The scale’s error'], ['Коробка должна весить `expected` килограммов, а весы показали `shown`. Напечатайте, на сколько килограммов весы ошиблись, без знака. Функцию, которая отбрасывает знак, найдите во встроенной справке: `help(abs)`.', 'A box should weigh `expected` kilograms, and the scale showed `shown`. Print by how many kilograms the scale was off, without a sign. Find the function that drops the sign in the built-in help: `help(abs)`.'], ['expected', 'shown'], [20, 18.5], [[12, 13.25], [5, 5], [40, 37]], 'print(abs(shown - expected))\n', ['print(abs(shown - expected))\n', 'print(abs(expected - shown))\n'], ['print(expected - shown)\n', 'print(1.5)\n']) },
  { ...calcTask('max-a', ['Самая длинная очередь', 'The longest queue'], ['У трёх ворот склада стоят очереди из `a`, `b` и `c` машин. Напечатайте длину самой длинной очереди. Функцию, которая выбирает наибольшее из чисел, найдите во встроенной справке: `help(max)`.', 'Three gates of the warehouse have queues of `a`, `b` and `c` trucks. Print the length of the longest queue. Find the function that picks the largest of the numbers in the built-in help: `help(max)`.'], ['a', 'b', 'c'], [4, 9, 6], [[1, 1, 1], [12, 3, 5], [0, 2, 7]], 'print(max(a, b, c))\n', ['print(max(a, b, c))\n', 'print(max(c, max(a, b)))\n'], ['print(9)\n', 'print(max(a, b))\n']) },
  { ...calcTask('max-b', ['Самый загруженный час', 'The busiest hour'], ['За первые три часа ночи пришло `h1`, `h2` и `h3` заказов. Напечатайте, сколько заказов пришло в самый загруженный из этих часов. Функцию, которая выбирает наибольшее из чисел, найдите во встроенной справке: `help(max)`.', 'In the first three hours of the night `h1`, `h2` and `h3` orders came in. Print how many orders came in during the busiest of these hours. Find the function that picks the largest of the numbers in the built-in help: `help(max)`.'], ['h1', 'h2', 'h3'], [130, 210, 175], [[300, 20, 10], [5, 5, 6], [0, 0, 0]], 'print(max(h1, h2, h3))\n', ['print(max(h1, h2, h3))\n', 'print(max(h3, h2, h1))\n'], ['print(210)\n', 'print(h1 + h2 + h3)\n']) },
];

export const M01_TASKS: CsTask[] = [RUN, GREET, LEAP, OWN, QUOTE, NAME, GLUE, LAB, ...FIX, ...CALC, ...BEYOND];

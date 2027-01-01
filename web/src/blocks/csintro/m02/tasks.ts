// Code tasks of module 2 «Биты и числа». Functions, loops and conditions come
// in modules 5 and 6, so every task here changes the first lines of a ready
// program, as in module 1: the check `layer:csintro.inputs` puts other
// numbers into those lines and compares the output with the reference. The
// Leibniz table gives its loop ready-made, and the lab gives ready skeletons
// with `def` and `if`, where the learner writes only the calculations.

import { bi } from '../../../core/i18n';
import type { ValuesTest } from '../../../engine/code/types';
import type { InputsTest, OutputTest } from '../layer';
import type { CsTask } from '../shared';

const L = ['csintro'];
const inputs = (id: string, names: string[], sets: (number | string)[][], ref: string): InputsTest => ({ kind: 'layer:csintro.inputs', id, names, sets, ref });
const out = (id: string, o: Omit<OutputTest, 'kind' | 'id'>): OutputTest => ({ kind: 'layer:csintro.output', id, ...o });

// ── 2.1 ──

export const POW: CsTask = {
  id: 'csintro.m02.pow',
  trace: false,
  title: bi('Сколько комбинаций', 'How many combinations'),
  prompt: bi(
    'Первая строка `lamps = 3` даёт числу 3 имя `lamps`: дальше в программе можно писать `lamps`, и Python подставит вместо этого имени число 3. Программа должна печатать, сколько разных комбинаций может показать ряд из `lamps` ламп. Сейчас она перемножает три двойки и верна только для трёх ламп. Запишите вычисление через `lamps`, чтобы оно годилось для любого числа ламп: знак `**` возводит в степень, `2 ** 3` равно 8. Проверка подставит в первую строку другие числа.',
    'The first line `lamps = 3` gives the number 3 the name `lamps`: further on the program can write `lamps`, and Python puts the number 3 in place of that name. The program should print how many different combinations a row of `lamps` lamps can show. Now it multiplies three twos and is right only for three lamps. Write the calculation with `lamps` so that it works for any number of lamps: the sign `**` raises to a power, and `2 ** 3` is 8. The check will put other numbers into the first line.',
  ),
  starter: 'lamps = 3\nprint(2 * 2 * 2)\n',
  tests: [inputs('pow', ['lamps'], [[3], [8], [1], [16], [10]], 'lamps = 3\nprint(2 ** lamps)\n')],
  layers: L,
  pass: ['lamps = 3\nprint(2 ** lamps)\n', 'lamps = 3\nprint(pow(2, lamps))\n'],
  fail: ['lamps = 3\nprint(8)\n', 'lamps = 3\nprint(2 * lamps)\n', 'lamps = 3\nprint(lamps ** 2)\n'],
};

// ── 2.2 ──

const leibnizRow = (n: number) => `${n.toString(2).padStart(6, '0')} ${n}`;
export const LEIBNIZ_TABLE = Array.from({ length: 33 }, (_, n) => leibnizRow(n)).join('\n');

export const LEIBNIZ: CsTask = {
  id: 'csintro.m02.leibniz',
  trace: false,
  title: bi('Таблица Лейбница', 'Leibniz’s table'),
  prompt: bi(
    'Программа печатает числа от 0 до 32, как таблица в статье Лейбница: слева шесть двоичных цифр, справа то же число в десятичной записи. Строка с `for` уже написана: она повторяет `print` для каждого числа n, а как она устроена, курс покажет в модуле 5. Каждая цифра получается делением: запись `n // 32 % 2` даёт цифру разряда веса 32, где `//` делит нацело, а `%` даёт остаток от деления. Четыре старшие цифры программа уже печатает. Допишите две младшие, веса 2 и 1, и сверьте вывод с таблицей на скане.',
    'The program prints the numbers from 0 to 32, like the table in Leibniz’s paper: six binary digits on the left and the same number in decimal on the right. The `for` line is already written: it repeats `print` for each number n, and the course shows how it works in module 5. Each digit comes from division: `n // 32 % 2` gives the digit of the place of weight 32, where `//` divides without a remainder and `%` gives the remainder. The program already prints the four high digits. Add the two low ones, of weights 2 and 1, and compare the output with the table in the scan.',
  ),
  starter: 'for n in range(33):\n    print(str(n // 32 % 2) + str(n // 16 % 2) + str(n // 8 % 2) + str(n // 4 % 2), n)\n',
  tests: [out('table', { any: [LEIBNIZ_TABLE] })],
  layers: L,
  pass: [
    'for n in range(33):\n    print(str(n // 32 % 2) + str(n // 16 % 2) + str(n // 8 % 2) + str(n // 4 % 2) + str(n // 2 % 2) + str(n % 2), n)\n',
    "for n in range(33):\n    print(format(n, '06b'), n)\n",
  ],
  fail: [
    'for n in range(33):\n    print(str(n // 32 % 2) + str(n // 16 % 2) + str(n // 8 % 2) + str(n // 4 % 2) + str(n % 2) + str(n // 2 % 2), n)\n',
    'for n in range(33):\n    print(str(n // 32 % 2) + str(n // 16 % 2) + str(n // 8 % 2) + str(n // 4 % 2) + str(n // 2) + str(n % 2), n)\n',
  ],
};

// ── 2.3 ──

export const HEX_PLAY: CsTask = {
  id: 'csintro.m02.hex-play',
  trace: false,
  title: bi('Переводы в Python', 'Conversions in Python'),
  prompt: bi(
    'Запустите программу и сравните вывод с одометром. `hex` записывает число в шестнадцатеричной записи, `bin` записывает его в двоичной, а `int` с основанием читает запись обратно в число. Приставки `0x` и `0b` Python ставит, чтобы было видно основание. Поменяйте числа и проверьте свои ручные переводы.',
    'Run the program and compare the output with the odometer. `hex` writes a number in hexadecimal, `bin` in binary, and `int` with a base reads a written number back. Python puts the prefixes `0x` and `0b` so that the base is visible. Change the numbers and check your own conversions.',
  ),
  starter: "print(hex(255))\nprint(bin(10))\nprint(int('ff', 16))\nprint(int('1010', 2))\n",
};

export const COLOR: CsTask = {
  id: 'csintro.m02.color',
  trace: false,
  title: bi('Цвет как три байта', 'A colour as three bytes'),
  prompt: bi(
    'Цвет `#1E90FF` записан тремя парами шестнадцатеричных цифр: красный `1E`, зелёный `90` и синий `FF`. Каждая пара цифр занимает один байт. Допишите программу так, чтобы она печатала три яркости десятичными числами через пробел, например `30 144 255`. Проверка подставит в первые строки другие цвета.',
    'The colour `#1E90FF` is written as three pairs of hexadecimal digits: red `1E`, green `90` and blue `FF`. Each pair of digits takes one byte. Finish the program so that it prints the three brightnesses as decimal numbers separated by spaces, for example `30 144 255`. The check will put other colours into the first lines.',
  ),
  starter: "r = '1E'\ng = '90'\nb = 'FF'\n",
  tests: [inputs('color', ['r', 'g', 'b'], [['1E', '90', 'FF'], ['FF', '00', '00'], ['0A', 'C3', '7F'], ['80', '80', '80']], "r = '1E'\ng = '90'\nb = 'FF'\nprint(int(r, 16), int(g, 16), int(b, 16))\n")],
  layers: L,
  pass: ["r = '1E'\ng = '90'\nb = 'FF'\nprint(int(r, 16), int(g, 16), int(b, 16))\n", "r = '1E'\ng = '90'\nb = 'FF'\nprint(int('0x' + r, 16), int(g, base=16), int(b, 16))\n"],
  fail: ["r = '1E'\ng = '90'\nb = 'FF'\nprint(30, 144, 255)\n", "r = '1E'\ng = '90'\nb = 'FF'\nprint(int(r, 16), int(b, 16), int(g, 16))\n", "r = '1E'\ng = '90'\nb = 'FF'\nprint(int(r, 2), int(g, 2), int(b, 2))\n"],
};

// ── 2.4 ──

const REG_REF = 'a = 200\nb = 100\nprint((a + b) % 256)\nprint((a + b) // 256)\n';

export const REG8: CsTask = {
  id: 'csintro.m02.reg8',
  trace: false,
  title: bi('Восемь ламп суммы', 'Eight lamps of the sum'),
  prompt: bi(
    'Допишите программу так, чтобы она печатала две строки: какое число покажут восемь ламп суммы `a + b` и горит ли лампа переполнения: 1, если она горит, и 0, если не горит. Восемь ламп хранят остаток от деления суммы на 256, а перенос за край равен целой части того же деления: знак `%` даёт остаток, а знак `//` делит нацело. Для 200 и 100 программа печатает 44 и 1. Проверка подставит в первые строки другие слагаемые от 0 до 255.',
    'Finish the program so that it prints two lines: which number the eight lamps of the sum `a + b` will show, and whether the overflow lamp is lit: 1 if it is lit and 0 if it is dark. The eight lamps hold the remainder of the sum divided by 256, and the carry past the edge is the whole part of the same division: `%` gives the remainder and `//` divides without a remainder. For 200 and 100 the program prints 44 and 1. The check will put other addends from 0 to 255 into the first lines.',
  ),
  starter: 'a = 200\nb = 100\n',
  tests: [inputs('reg8', ['a', 'b'], [[200, 100], [255, 1], [12, 30], [128, 128], [0, 0], [127, 128]], REG_REF)],
  layers: L,
  pass: [REG_REF, 'a = 200\nb = 100\ns = a + b\nprint(s % 256)\nprint(s // 256)\n', 'a = 200\nb = 100\nprint((a + b) & 255)\nprint((a + b) >> 8)\n'],
  fail: ['a = 200\nb = 100\nprint(a + b)\nprint(0)\n', 'a = 200\nb = 100\nprint(44)\nprint(1)\n', 'a = 200\nb = 100\nprint((a + b) % 255)\nprint((a + b) // 255)\n'],
};

// ── 2.5 ──

const TWOS_REF = 'x = -5\ncode = x % 256\nprint(code)\nprint(bin(code))\n';

export const TWOS: CsTask = {
  id: 'csintro.m02.twos',
  trace: false,
  title: bi('Код отрицательного числа', 'The code of a negative number'),
  prompt: bi(
    'Восемь битов в дополнительном коде хранят числа от −128 до 127. Допишите строку с `code` так, чтобы она вычисляла код числа `x` как число от 0 до 255: для отрицательного x код равен 256 + x, а для неотрицательного x код равен самому x. Подсказка: в Python остаток от деления на 256, `x % 256`, даёт такой код для любого x, и отрицательного, и неотрицательного. Две последние строки печатают код числом и битами. Проверка подставит в первую строку числа от −128 до 127.',
    'Eight bits in two’s complement hold the numbers from −128 to 127. Finish the line with `code` so that it computes the code of the number `x` as a number from 0 to 255: for a negative x it is 256 + x, and for a non-negative x it is x itself. A hint: the remainder of division by 256, `x % 256`, gives this code in Python for any x, negative or not. The last two lines print the code as a number and as bits. The check will put numbers from −128 to 127 into the first line.',
  ),
  starter: 'x = -5\ncode = 0\nprint(code)\nprint(bin(code))\n',
  tests: [inputs('twos', ['x'], [[-5], [-128], [0], [127], [-1], [37]], TWOS_REF)],
  layers: L,
  pass: [TWOS_REF, 'x = -5\ncode = (x + 256) % 256\nprint(code)\nprint(bin(code))\n', 'x = -5\ncode = x & 255\nprint(code)\nprint(bin(code))\n'],
  fail: ['x = -5\ncode = 256 + x\nprint(code)\nprint(bin(code))\n', 'x = -5\ncode = 251\nprint(code)\nprint(bin(code))\n', 'x = -5\ncode = 255 - x\nprint(code)\nprint(bin(code))\n'],
};

// ── 2.6 ──

const PACK_REF = 'heat = 1\nrain = 0\nwind = 1\nprint(heat | rain << 1 | wind << 2)\n';

export const PACK: CsTask = {
  id: 'csintro.m02.pack',
  trace: false,
  title: bi('Три флага в одном числе', 'Three flags in one number'),
  prompt: bi(
    'Метеостанция передаёт три флага режима: обогрев датчика `heat`, датчик дождя `rain` и датчик ветра `wind`, каждый 0 или 1. Упакуйте их в одно число: флаг обогрева займёт бит веса 1, флаг дождя займёт бит веса 2, а флаг ветра займёт бит веса 4. Сдвиньте флаги на их места знаком `<<` и соберите их знаком `|`. Для 1, 0, 1 программа печатает 5. Проверка подставит в первые строки другие флаги и потребует сдвига в решении.',
    'The weather station sends three mode flags: the sensor heater `heat`, the rain sensor `rain` and the wind sensor `wind`, each 0 or 1. Pack them into one number: the heater flag takes the bit of weight 1, the rain flag the bit of weight 2, and the wind flag the bit of weight 4. Move the flags into their places with `<<` and put them together with `|`. For 1, 0, 1 the program prints 5. The check will put other flags into the first lines and requires a shift in the solution.',
  ),
  starter: 'heat = 1\nrain = 0\nwind = 1\n',
  tests: [
    inputs('pack', ['heat', 'rain', 'wind'], [[1, 0, 1], [0, 0, 0], [1, 1, 1], [0, 1, 0], [0, 0, 1], [1, 1, 0]], PACK_REF),
    { kind: 'structure', id: 'shift', rules: [{ rule: { node: 'LShift' }, say: bi('Задание требует разместить флаги сдвигом, поэтому в решении нужен знак `<<`.', 'The task is to place the flags with a shift, so the solution needs the sign `<<`.') }] },
  ],
  layers: L,
  pass: [PACK_REF, 'heat = 1\nrain = 0\nwind = 1\nprint((wind << 2) + (rain << 1) + heat)\n'],
  fail: ['heat = 1\nrain = 0\nwind = 1\nprint(5)\n', 'heat = 1\nrain = 0\nwind = 1\nprint(heat << 2 | rain << 1 | wind)\n', 'heat = 1\nrain = 0\nwind = 1\nprint(heat + 2 * rain + 4 * wind)\n'],
};

const UNPACK_REF = 'mode = 5\nprint(mode & 1)\nprint(mode >> 1 & 1)\nprint(mode >> 2 & 1)\n';

export const UNPACK: CsTask = {
  id: 'csintro.m02.unpack',
  trace: false,
  title: bi('Распаковать флаги', 'Unpack the flags'),
  prompt: bi(
    'Приёмник получил число `mode` и должен напечатать три флага по одному в строке: флаг обогрева, флаг дождя и флаг ветра. Маска `& 1` оставляет от числа только младший бит, а сдвиг `>>` перед ней приводит нужный бит на младшее место. Для 5 программа печатает 1, 0 и 1.',
    'The receiver has got the number `mode` and must print the three flags, one per line: the heater flag, the rain flag and the wind flag. The mask `& 1` keeps only the lowest bit of the number, and a shift `>>` before it brings the bit you need into the lowest place. For 5 the program prints 1, 0 and 1.',
  ),
  starter: 'mode = 5\n',
  tests: [
    inputs('unpack', ['mode'], [[5], [0], [7], [2], [4], [6]], UNPACK_REF),
    { kind: 'structure', id: 'mask', rules: [{ rule: { node: 'BitAnd' }, say: bi('Задание требует достать флаги маской, поэтому в решении нужен знак `&`.', 'The task is to get the flags out with a mask, so the solution needs the sign `&`.') }] },
  ],
  layers: L,
  pass: [UNPACK_REF, 'mode = 5\nprint(mode & 1)\nprint((mode & 2) >> 1)\nprint((mode & 4) >> 2)\n'],
  fail: ['mode = 5\nprint(1)\nprint(0)\nprint(1)\n', 'mode = 5\nprint(mode >> 2 & 1)\nprint(mode >> 1 & 1)\nprint(mode & 1)\n', 'mode = 5\nprint(mode & 1)\nprint(mode & 2)\nprint(mode & 4)\n'],
};

// ── Lab 2.L: the weather station transmitter ──

export const LAB_STARTER = 'def to_bits(t, n):\n    return 0\n\n\ndef from_bits(code, n):\n    if code < 2 ** (n - 1):\n        return 0\n    else:\n        return 0\n\n\ndef fits(t, n):\n    return False\n\n\ndef smallest_n():\n    return 0\n\n\nn = smallest_n()\nfor t in [-40, -7, 0, 23, 50, 51, -65]:\n    if fits(t, n):\n        print(t, to_bits(t, n), from_bits(to_bits(t, n), n))\n    else:\n        print(t, "OVERFLOW")\n';

const LAB_GOOD = 'def to_bits(t, n):\n    return t % 2 ** n\n\n\ndef from_bits(code, n):\n    if code < 2 ** (n - 1):\n        return code\n    else:\n        return code - 2 ** n\n\n\ndef fits(t, n):\n    return -2 ** (n - 1) <= t <= 2 ** (n - 1) - 1\n\n\ndef smallest_n():\n    return 7\n\n\nn = smallest_n()\nfor t in [-40, -7, 0, 23, 50, 51, -65]:\n    if fits(t, n):\n        print(t, to_bits(t, n), from_bits(to_bits(t, n), n))\n    else:\n        print(t, "OVERFLOW")\n';

const temps = Array.from({ length: 91 }, (_, i) => i - 40);
const codeOf = (t: number, n: number) => ((t % 2 ** n) + 2 ** n) % 2 ** n;
const valueOf = (c: number, n: number) => (c < 2 ** (n - 1) ? c : c - 2 ** n);

const LAB_TESTS: ValuesTest[] = [
  { kind: 'values', id: 'to-bits', fn: 'to_bits', cases: [...[[-40, 7], [50, 7], [0, 7], [-1, 8]].map(([t, n]) => ({ args: [t, n], expect: codeOf(t, n) })), ...temps.map((t) => ({ args: [t, 7], expect: codeOf(t, 7), hidden: true })), ...[-128, 127, -3].map((t) => ({ args: [t, 8], expect: codeOf(t, 8), hidden: true }))] },
  { kind: 'values', id: 'from-bits', fn: 'from_bits', cases: [...[[88, 7], [50, 7], [127, 7], [255, 8]].map(([c, n]) => ({ args: [c, n], expect: valueOf(c, n) })), ...temps.map((t) => ({ args: [codeOf(t, 7), 7], expect: t, hidden: true })), ...[0, 128, 200].map((c) => ({ args: [c, 8], expect: valueOf(c, 8), hidden: true }))] },
  { kind: 'values', id: 'fits', fn: 'fits', cases: [...[[-40, 7, true], [50, 7, true], [64, 7, false], [-65, 7, false], [63, 7, true], [-64, 7, true]].map(([t, n, e]) => ({ args: [t, n], expect: e })), ...[[-100, 7], [90, 7], [-129, 8], [128, 8], [-8, 4], [7, 4], [8, 4]].map(([t, n]) => ({ args: [t, n], expect: t >= -(2 ** (n - 1)) && t <= 2 ** (n - 1) - 1, hidden: true }))] },
  { kind: 'values', id: 'smallest', fn: 'smallest_n', cases: [{ args: [], expect: 7 }] },
];

export const LAB: CsTask = {
  id: 'csintro.m02.lab-weather',
  trace: false,
  title: bi('Передатчик метеостанции', 'The weather station transmitter'),
  prompt: bi(
    'Метеостанция передаёт целую температуру от −40 до +50 градусов в n-битном дополнительном коде. В программе четыре заготовки, каждая начинается словом `def` и имеет имя: так Python записывает кусок вычисления, который получает числа в скобках и отдаёт результат после слова `return`. Устройство таких заготовок курс разберёт в модуле 6, а сейчас впишите вычисления вместо нулей и `False`.\n\n`to_bits(t, n)` отдаёт код температуры t как число от 0 до 2ⁿ − 1. `from_bits(code, n)` превращает код обратно в температуру; строки с `if` и `else` уже написаны: строка под `if` разбирает коды неотрицательных чисел, а строка под `else` разбирает коды отрицательных чисел. `fits(t, n)` отдаёт `True`, если t помещается в n битов со знаком, и `False`, если нет; Python проверяет и двойное неравенство вида `a <= t <= b`. `smallest_n()` отдаёт наименьшее n, при котором помещаются все температуры от −40 до +50. Нижние строки передают несколько температур и печатают `OVERFLOW` для температур, которые не помещаются.',
    'The weather station sends a whole temperature from −40 to +50 degrees in n-bit two’s complement. The program has four skeletons; each begins with the word `def` and has a name: this is how Python writes a piece of calculation that gets the numbers in brackets and gives back the result after the word `return`. The course looks at how such skeletons work in module 6; for now write the calculations in place of the zeros and `False`.\n\n`to_bits(t, n)` gives back the code of the temperature t as a number from 0 to 2ⁿ − 1. `from_bits(code, n)` turns a code back into a temperature; the lines with `if` and `else` are already written: the line under `if` handles the codes of non-negative numbers, and the line under `else` handles negative ones. `fits(t, n)` gives back `True` if t fits into n bits with a sign and `False` if not; Python can check a double inequality `a <= t <= b`. `smallest_n()` gives back the smallest n at which all temperatures from −40 to +50 fit. The lines at the bottom send a few temperatures and print `OVERFLOW` for the temperatures that do not fit.',
  ),
  starter: LAB_STARTER,
  goals: [
    { id: 'roundtrip', label: bi('Код любой температуры от −40 до +50 раскодируется в ту же температуру', 'The code of every temperature from −40 to +50 decodes to the same temperature'), check: { when: 'code.tasks[id="csintro.m02.lab-weather"].tests[id=from-bits].pass = true' } },
    { id: 'overflow', label: bi('Температура вне диапазона распознаётся, и программа печатает OVERFLOW', 'A temperature out of range is recognised, and the program prints OVERFLOW'), check: { when: 'code.tasks[id="csintro.m02.lab-weather"].tests[id=fits].pass = true' } },
    { id: 'smallest', label: bi('Найдено наименьшее число битов', 'The smallest number of bits is found'), check: { when: 'code.tasks[id="csintro.m02.lab-weather"].tests[id=smallest].pass = true' } },
  ],
  tests: LAB_TESTS,
  pass: [LAB_GOOD, LAB_GOOD.replace('return t % 2 ** n', 'return (t + 2 ** n) % 2 ** n').replace('return -2 ** (n - 1) <= t <= 2 ** (n - 1) - 1', 'return -(2 ** (n - 1)) <= t < 2 ** (n - 1)')],
  fail: [
    LAB_GOOD.replace('return 7', 'return 8'),
    LAB_GOOD.replace('return -2 ** (n - 1) <= t <= 2 ** (n - 1) - 1', 'return -2 ** (n - 1) <= t <= 2 ** (n - 1)'),
    LAB_GOOD.replace('return code - 2 ** n', 'return -code'),
    LAB_GOOD.replace('return t % 2 ** n', 'return t + 2 ** n'),
  ],
};

export const LESSON_TASKS: CsTask[] = [POW, LEIBNIZ, HEX_PLAY, COLOR, REG8, TWOS, PACK, UNPACK, LAB];

// The exam of part 1 (csintro.exam.part1), after module 4: information
// (plan, module 4: ten tasks from the pools of modules 2–4 in new wordings,
// critical — overflow, UTF-8, a circuit by its table). One task is drawn
// from each pool: an overflow in a new width (critical, 15), UTF-8 by hand
// (critical, 15), a circuit by its truth table (critical, 15), a number in
// another notation (5), two's complement (5), float rounding (5), the
// length of a Huffman code (10), the bit a Hamming code points to (10), the
// size of a recording or a picture computed by a program (10), and a method
// of `int` or `str` found in the built-in help (beyond, 10), plus an
// "explain" question that ties the three modules together. Numbers are typed
// where the answer is a number, so any way of writing it counts.
//
// The numbers were computed with Python 3 (foundations/intro/build/log-w5.md).

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, MathItem, QuizItem } from '../../../core/types';
import type { MathSpec } from '../../../engine/mathcheck/spec';
import type { InputsTest } from '../layer';
import { byTableItem, type ByTable } from '../m04/final';
import { examTab, examTask, mcq, options, predict, type CsTask } from '../shared';

const P = 'csintro.exam.part1';

const num = (id: string, prompt: [string, string], value: string, mistakes: [string, string, string][], concepts: string[], explain?: [string, string]): MathItem => ({
  id: `${P}.${id}`,
  kind: 'math',
  prompt: bi(...prompt),
  spec: { type: 'number', value, exact: true, ...(mistakes.length ? { mistakes: mistakes.map(([answer, ru, en], i) => ({ id: `m${i}`, answer, why: bi(ru, en) })) } : {}) } satisfies MathSpec,
  concepts,
  ...(explain ? { explain: bi(...explain) } : {}),
});

// ── overflow (critical) ──

const OVERFLOW: QuizItem[] = [
  num('overflow-a',
    ['Счётчик посетителей хранит число в восьми битах без знака. Утром на нём было 200, а за день вошли ещё 90 человек. Какое число покажет счётчик вечером? Введите его в десятичной записи.', 'A visitor counter keeps its number in eight bits without a sign. In the morning it showed 200, and 90 more people came in during the day. What number does the counter show in the evening? Type it in decimal.'],
    '34',
    [['290', 'Число 290 не помещается в восемь битов: наибольшее восьмибитное число равно 255. Перенос из восьмого разряда пропадает, и на счётчике остаётся 290 − 256 = 34.', 'The number 290 does not fit into eight bits: the largest eight-bit number is 255. The carry out of the eighth place is lost, and the counter keeps 290 − 256 = 34.'],
      ['255', 'Счётчик не останавливается на наибольшем числе: после 255 он переходит к 0 и продолжает считать, поэтому на нём 290 − 256 = 34.', 'The counter does not stop at its largest number: after 255 it goes to 0 and keeps counting, so it shows 290 − 256 = 34.']],
    ['csintro.overflow', 'csintro.unsigned-range']),
  num('overflow-b',
    ['Шестибитный регистр хранит числа без знака. В нём записано 50, и к нему прибавили 20. Какое число окажется в регистре? Введите его в десятичной записи.', 'A six-bit register keeps numbers without a sign. It holds 50, and 20 is added to it. What number ends up in the register? Type it in decimal.'],
    '6',
    [['70', 'В шести битах помещаются числа от 0 до 63. Перенос из шестого разряда пропадает, и в регистре остаётся 70 − 64 = 6.', 'Six bits hold the numbers from 0 to 63. The carry out of the sixth place is lost, and the register keeps 70 − 64 = 6.'],
      ['63', 'Регистр не останавливается на наибольшем числе: лишний перенос пропадает, и в регистре остаётся 70 − 64 = 6.', 'The register does not stop at its largest number: the extra carry is lost, and the register keeps 70 − 64 = 6.']],
    ['csintro.overflow', 'csintro.unsigned-range']),
];

// ── UTF-8 by hand (critical): all options have the same length, so length gives nothing away ──

const UTF8: QuizItem[] = [
  mcq(`${P}.utf8-a`, bi('Какими байтами записывается в UTF-8 греческая буква «Ω» с кодовой точкой U+03A9? Посчитайте вручную по раскладке битов.', 'Which bytes write the Greek letter «Ω» with the code point U+03A9 in UTF-8? Work it out by hand from the bit layout.'),
    options('CE A9',
      ['03 A9', bi('Это сама кодовая точка, разрезанная на два байта без маркеров 110 и 10. Такой записи в UTF-8 не бывает: байт 03 означает управляющий знак ASCII.', 'This is the code point itself cut into two bytes without the markers 110 and 10. UTF-8 never looks like this: the byte 03 is an ASCII control character.')],
      ['CE 29', bi('Второй байт знака из двух байтов начинается с битов 10. У байта 29 старшие биты 00, поэтому маркер второго байта здесь забыт.', 'The second byte of a two-byte character starts with the bits 10. The byte 29 starts with 00, so the marker of the second byte is missing.')],
      ['C3 A9', bi('Так записывается «é» с кодовой точкой U+00E9. Номер U+03A9 в одиннадцати битах равен 01110 101001, и в первый байт после маркера 110 попадают пять старших битов 01110.', 'This is «é» with the code point U+00E9. The number U+03A9 in eleven bits is 01110 101001, and the five high bits 01110 go into the first byte after the marker 110.')],
    ), { concepts: ['csintro.utf8', 'csintro.unicode-code-point'] }),
  mcq(`${P}.utf8-b`, bi('Какими байтами записывается в UTF-8 знак тенге «₸» с кодовой точкой U+20B8? Посчитайте вручную по раскладке битов.', 'Which bytes write the tenge sign «₸» with the code point U+20B8 in UTF-8? Work it out by hand from the bit layout.'),
    options('E2 82 B8',
      ['C2 82 B8', bi('Номер 0x20B8 больше 2047, поэтому знак занимает три байта, и первый из них начинается с 1110, а не с 110.', 'The number 0x20B8 is above 2047, so the character takes three bytes, and the first of them starts with 1110, not 110.')],
      ['E2 02 B8', bi('Каждый байт после первого начинается с битов 10. У байта 02 старшие биты 00, поэтому маркер здесь забыт.', 'Every byte after the first starts with the bits 10. The byte 02 starts with 00, so the marker is missing here.')],
      ['E0 82 B8', bi('В первый байт после маркера 1110 попадают четыре старших бита номера, 0010, а здесь вместо них нули.', 'The four high bits of the number, 0010, go into the first byte after the marker 1110, and here there are zeros instead.')],
    ), { concepts: ['csintro.utf8', 'csintro.unicode-code-point'] }),
];

// ── a circuit by its table (critical): two tables that only one choice of gates gives ──

export const PART1_TABLES: ByTable[] = [
  { id: 'v4', answer: ['and', 'xor', 'or'], column: '01100111' },
  { id: 'v5', answer: ['xor', 'or', 'nand'], column: '11001011' },
];
const TABLE = PART1_TABLES.map((v) => byTableItem(v, `${P}.table-${v.id}`));

// ── a number in another notation ──

const CONV: QuizItem[] = [
  num('conv-a',
    ['В шестнадцатеричной записи байт выглядит как 3F. Каким числом он будет в десятичной записи?', 'In hexadecimal a byte reads 3F. What number is it in decimal?'],
    '63',
    [['315', 'Цифры 3 и F нельзя просто поставить рядом: старшая цифра стоит в разряде шестнадцати, поэтому 3F = 3 × 16 + 15 = 63.', 'The digits 3 and F cannot simply be put side by side: the high digit stands in the sixteens place, so 3F = 3 × 16 + 15 = 63.']],
    ['csintro.hexadecimal', 'csintro.positional-notation']),
  num('conv-b',
    ['Какое десятичное число записано в двоичной записи как 101101?', 'What decimal number is written in binary as 101101?'],
    '45',
    [['101101', 'Это та же запись, прочитанная как десятичная. В двоичной записи разряды весят 32, 16, 8, 4, 2 и 1, поэтому 101101 = 32 + 8 + 4 + 1 = 45.', 'This is the same notation read as decimal. In binary the places weigh 32, 16, 8, 4, 2 and 1, so 101101 = 32 + 8 + 4 + 1 = 45.']],
    ['csintro.binary', 'csintro.positional-notation']),
];

// ── two's complement ──

const TWOS: QuizItem[] = [
  num('twos-a',
    ['Датчик передал байт 11111010 в восьмибитном дополнительном коде. Какое число он передал? Введите его в десятичной записи.', 'A sensor sent the byte 11111010 in eight-bit two’s complement. What number did it send? Type it in decimal.'],
    '-6',
    [['250', 'Это тот же байт, прочитанный как число без знака. Старший бит равен 1, поэтому в дополнительном коде это отрицательное число 250 − 256 = −6.', 'This is the same byte read as a number without a sign. The high bit is 1, so in two’s complement it is the negative number 250 − 256 = −6.'],
      ['-122', 'Так байт прочитали бы, если бы старший бит был только знаком, а остальные семь битов давали 122. В дополнительном коде старший бит весит −128, и −128 + 122 = −6.', 'This is how the byte would read if the high bit were only a sign and the other seven bits gave 122. In two’s complement the high bit weighs −128, and −128 + 122 = −6.']],
    ['csintro.twos-complement']),
  mcq(`${P}.twos-b`, bi('Каким байтом записывается число −20 в восьмибитном дополнительном коде?', 'Which byte writes the number −20 in eight-bit two’s complement?'),
    options('11101100',
      ['10010100', bi('Здесь к записи числа 20 просто добавлен единичный старший бит. В дополнительном коде −20 записывается как 256 − 20 = 236, то есть 11101100.', 'Here the notation of 20 just got a high bit of one. In two’s complement −20 is written as 256 − 20 = 236, that is 11101100.')],
      ['11101011', bi('Это биты числа 20, перевёрнутые без последнего шага: после переворота к результату нужно прибавить 1.', 'These are the bits of 20 flipped without the last step: after flipping, 1 has to be added.')],
      ['00010100', bi('Это запись положительного числа 20: старший бит 0 означает, что число не отрицательное.', 'This is the positive number 20: the high bit 0 means the number is not negative.')],
    ), { concepts: ['csintro.twos-complement'] }),
];

// ── float rounding: the outputs are checked against real Python ──

const ask = bi('Что напечатает эта программа?', 'What will this program print?');
const bools = (why: { tt: [string, string]; ff: [string, string]; tf: [string, string] }) => options('False True',
  ['True True', bi(...why.tt)], ['False False', bi(...why.ff)], ['True False', bi(...why.tf)]);

const FLOAT: QuizItem[] = [
  predict(`${P}.float-a`, ask, 's = 0\nfor i in range(10):\n    s = s + 0.1\nprint(s == 1.0, round(s, 6) == 1.0)\n', {
    options: bools({
      tt: ['Десятая доля не записывается в двоичной дроби точно, и десять сложений копят ошибку: сумма равна 0.9999999999999999, а не 1.0.', 'A tenth has no exact binary fraction, and ten additions pile up the error: the sum is 0.9999999999999999, not 1.0.'],
      ff: ['После округления до шести знаков ошибка в шестнадцатом знаке исчезает, поэтому второе сравнение даёт True.', 'Rounding to six places removes the error in the sixteenth place, so the second comparison gives True.'],
      tf: ['Наоборот: точное сравнение ломается на ошибке округления, а сравнение после округления её не замечает.', 'The other way round: the exact comparison breaks on the rounding error, and the comparison after rounding does not see it.'],
    }),
    concepts: ['csintro.float-ieee754', 'csintro.rounding-error'],
  }),
  predict(`${P}.float-b`, ask, 'print(1.1 + 2.2 == 3.3, round(1.1 + 2.2, 1) == 3.3)\n', {
    options: bools({
      tt: ['Числа 1.1 и 2.2 хранятся в двоичной дроби приближённо, и их сумма равна 3.3000000000000003, а не 3.3.', 'The numbers 1.1 and 2.2 are stored as binary fractions only approximately, and their sum is 3.3000000000000003, not 3.3.'],
      ff: ['Округление до одного знака убирает ошибку в шестнадцатом знаке, поэтому второе сравнение даёт True.', 'Rounding to one place removes the error in the sixteenth place, so the second comparison gives True.'],
      tf: ['Наоборот: точное сравнение ломается на ошибке округления, а сравнение после округления её не замечает.', 'The other way round: the exact comparison breaks on the rounding error, and the comparison after rounding does not see it.'],
    }),
    concepts: ['csintro.float-ieee754', 'csintro.rounding-error'],
  }),
];

// ── Huffman: every optimal tree gives the same total length, the sum of the merged weights ──

const HUFF: QuizItem[] = [
  num('huff-a',
    ['В тексте из 20 букв буква A встречается 10 раз, B встречается 5 раз, C встречается 3 раза и D встречается 2 раза. Сколько битов займёт весь текст в коде Хаффмана? Подойдёт любое правильно построенное дерево: длина всего текста у них одинакова.', 'In a text of 20 letters, A occurs 10 times, B 5 times, C 3 times and D twice. How many bits does the whole text take in a Huffman code? Any correctly built tree will do: they all give the same length of the whole text.'],
    '35',
    [['40', '40 битов дал бы код, где у каждой из четырёх букв по два бита. Код Хаффмана даёт частой букве A один бит, а редким C и D по три бита: 10 + 10 + 9 + 6 = 35.', '40 bits would come from a code with two bits for each of the four letters. A Huffman code gives the frequent A one bit and the rare C and D three bits each: 10 + 10 + 9 + 6 = 35.'],
      ['160', '160 битов займёт текст без сжатия, по восемь битов на букву.', '160 bits is the text without compression, eight bits per letter.']],
    ['csintro.huffman-code']),
  num('huff-b',
    ['В тексте из 20 букв буква K встречается 7 раз, L встречается 6 раз, M встречается 4 раза, N встречается 2 раза и P встречается один раз. Сколько битов займёт весь текст в коде Хаффмана? Подойдёт любое правильно построенное дерево: длина всего текста у них одинакова.', 'In a text of 20 letters, K occurs 7 times, L 6 times, M 4 times, N twice and P once. How many bits does the whole text take in a Huffman code? Any correctly built tree will do: they all give the same length of the whole text.'],
    '43',
    [['60', '60 битов дал бы код, где у каждой из пяти букв по три бита. Код Хаффмана даёт частым буквам K и L по два бита, а редкие получают длинные коды.', '60 bits would come from a code with three bits for each of the five letters. A Huffman code gives the frequent K and L two bits each, and the rare letters get long codes.'],
      ['160', '160 битов займёт текст без сжатия, по восемь битов на букву.', '160 bits is the text without compression, eight bits per letter.']],
    ['csintro.huffman-code']),
];

// ── Hamming (7,4): the number of the bit to flip ──

const HAM_RULE = ['Бит p1 стоит на позиции 1 и проверяет позиции 1, 3, 5, 7, бит p2 стоит на позиции 2 и проверяет позиции 2, 3, 6, 7, а бит p3 стоит на позиции 4 и проверяет позиции 4, 5, 6, 7.', 'The bit p1 is at position 1 and checks positions 1, 3, 5, 7, the bit p2 is at position 2 and checks positions 2, 3, 6, 7, and the bit p3 is at position 4 and checks positions 4, 5, 6, 7.'];

const HAM: QuizItem[] = [
  num('ham-a',
    [`Получатель кода Хэмминга (7,4) принял слово \`1011110\`, позиции которого пронумерованы слева направо от 1 до 7. ${HAM_RULE[0]} При передаче испортился ровно один бит. Введите номер его позиции.`, `The receiver of a Hamming (7,4) code got the word \`1011110\`, whose positions are numbered from 1 to 7 from left to right. ${HAM_RULE[1]} Exactly one bit was spoilt on the way. Type the number of its position.`],
    '5', [],
    ['csintro.hamming-code', 'csintro.parity-bit'],
    ['Нечётное число единиц дают проверки p1 и p3, а проверка p2 сходится. Номер испорченного бита равен сумме позиций контрольных битов, чьи проверки не сошлись: 1 + 4 = 5.', 'The checks p1 and p3 give an odd number of ones, and the check p2 holds. The position of the spoilt bit is the sum of the positions of the check bits whose checks failed: 1 + 4 = 5.']),
  num('ham-b',
    [`Получатель кода Хэмминга (7,4) принял слово \`0011100\`, позиции которого пронумерованы слева направо от 1 до 7. ${HAM_RULE[0]} При передаче испортился ровно один бит. Введите номер его позиции.`, `The receiver of a Hamming (7,4) code got the word \`0011100\`, whose positions are numbered from 1 to 7 from left to right. ${HAM_RULE[1]} Exactly one bit was spoilt on the way. Type the number of its position.`],
    '2', [],
    ['csintro.hamming-code', 'csintro.parity-bit'],
    ['Нечётное число единиц даёт только проверка p2, а проверки p1 и p3 сходятся. Значит, испорчен сам контрольный бит p2 на позиции 2.', 'Only the check p2 gives an odd number of ones, and the checks p1 and p3 hold. So the check bit p2 itself at position 2 is spoilt.']),
];

// ── code: a size computed from the values in the first lines; numbers compare by value ──

const calc = (id: string, title: [string, string], prompt: [string, string], names: string[], sets: (number | string)[][], head: string, ref: string, pass: string[], fail: string[], extra: CsTask['tests'] = [], numbers = true): CsTask => ({
  id: `csintro-part1-${id}`,
  title: bi(...title),
  prompt: bi(...prompt),
  starter: head,
  tests: [{ kind: 'layer:csintro.inputs', id, names, sets, ref: head + ref, ...(numbers ? { numbers: true } : {}) } satisfies InputsTest, ...extra],
  layers: ['csintro'],
  pass: pass.map((x) => head + x),
  fail: fail.map((x) => head + x),
});

export const PART1_SIZE: CsTask[] = [
  calc('sound', ['Размер записи', 'The size of a recording'],
    ['Диктофон записывает звук `seconds` секунд: он делает `rate` отсчётов в секунду в каждом из `channels` каналов и хранит каждый отсчёт в `bits` битах. Допишите программу так, чтобы она печатала размер записи в байтах. Проверка подставит в первые строки другие числа.', 'A recorder records `seconds` seconds of sound: it takes `rate` samples a second in each of `channels` channels and keeps each sample in `bits` bits. Finish the program so that it prints the size of the recording in bytes. The check puts other numbers into the first lines.'],
    ['seconds', 'rate', 'bits', 'channels'], [[10, 8000, 8, 1], [60, 44100, 16, 2], [3, 48000, 24, 2], [1, 22050, 16, 1]],
    'seconds = 10\nrate = 8000\nbits = 8\nchannels = 1\n', 'print(seconds * rate * channels * bits // 8)\n',
    ['print(seconds * rate * channels * bits // 8)\n', 'print(seconds * rate * channels * bits / 8)\n', 'samples = seconds * rate * channels\nprint(samples * (bits // 8))\n'],
    ['print(seconds * rate * bits // 8)\n', 'print(seconds * rate * channels * bits)\n', 'print(80000)\n']),
  calc('palette', ['Картинка с палитрой', 'A picture with a palette'],
    ['Картинка имеет размер `width` × `height` пикселей, а каждый пиксель хранит номер цвета из палитры в `bits` битах. Допишите программу так, чтобы она печатала размер картинки в байтах, без палитры. Проверка подставит в первые строки другие числа.', 'A picture is `width` × `height` pixels, and each pixel keeps the number of a colour from the palette in `bits` bits. Finish the program so that it prints the size of the picture in bytes, without the palette. The check puts other numbers into the first lines.'],
    ['width', 'height', 'bits'], [[320, 200, 4], [640, 480, 8], [16, 16, 1], [100, 30, 2]],
    'width = 320\nheight = 200\nbits = 4\n', 'print(width * height * bits // 8)\n',
    ['print(width * height * bits // 8)\n', 'print(width * height * bits / 8)\n', 'pixels = width * height\nprint(pixels * bits / 8)\n'],
    ['print(width * height * bits)\n', 'print(width * height * 3)\n', 'print(32000)\n']),
];

// ── beyond the course: int.bit_count() and str.zfill() from the built-in help ──

const rule = (call: string, name: string): CsTask['tests'] => [{ kind: 'structure', id: 'method', rules: [{ rule: { call }, say: bi(`Задание проверяет, что вы разобрались с методом \`${name}\` по справке, поэтому решение должно его вызывать.`, `The task checks that you have worked out the method \`${name}\` from the help, so the solution has to call it.`) }] }];

export const PART1_BEYOND: CsTask[] = [
  calc('bitcount', ['Включённые лампы', 'Lamps that are on'],
    ['Пульт хранит состояние ламп зала в одном числе `n`: каждый единичный бит его двоичной записи означает одну включённую лампу. Допишите программу так, чтобы она печатала, сколько ламп включено. Решите задачу методом `int.bit_count()`, которого в курсе не было: что он делает, расскажет `help(int.bit_count)`.', 'A control panel keeps the state of the hall’s lamps in one number `n`: each one bit of its binary notation means one lamp that is on. Finish the program so that it prints how many lamps are on. Solve it with the method `int.bit_count()`, which the course did not cover: `help(int.bit_count)` will tell you what it does.'],
    ['n'], [[13], [0], [255], [256], [1000]], 'n = 13\n', 'print(n.bit_count())\n',
    ['print(n.bit_count())\n', 'print(int.bit_count(n))\n'],
    ['print(bin(n).count("1") + 1)\n', 'print(3)\n', 'print(n.bit_length())\n'], rule('.bit_count', 'int.bit_count()')),
  // The answer is a string of digits whose leading zeros matter, so it is compared as text.
  calc('zfill', ['Байт восемью цифрами', 'A byte in eight digits'],
    ['Допишите программу так, чтобы она печатала число `n` от 0 до 255 восемью двоичными цифрами, с нулями впереди: для 13 это `00001101`. Дополнить строку нулями слева поможет метод `str.zfill()`, которого в курсе не было: как он работает, расскажет `help(str.zfill)`.', 'Finish the program so that it prints the number `n` from 0 to 255 as eight binary digits with leading zeros: for 13 it is `00001101`. The method `str.zfill()`, which the course did not cover, pads a string with zeros on the left: `help(str.zfill)` will tell you how it works.'],
    ['n'], [[13], [0], [255], [128], [7]], 'n = 13\n', 'print(bin(n)[2:].zfill(8))\n',
    ['print(bin(n)[2:].zfill(8))\n', 'digits = bin(n)[2:]\nprint(digits.zfill(8))\n'],
    ['print(bin(n)[2:])\n', 'print(bin(n).zfill(8))\n', 'print("00001101")\n'], rule('.zfill', 'str.zfill()'), false),
];

export const PART1_QUIZ: QuizItem[] = [...OVERFLOW, ...UTF8, ...TABLE, ...CONV, ...TWOS, ...FLOAT, ...HUFF, ...HAM];
export const PART1_TASKS: CsTask[] = [...PART1_SIZE, ...PART1_BEYOND];

const quizTasks = (items: QuizItem[], pool: string, weight: number, critical = false): ExamTask[] =>
  items.map((item) => ({ id: item.id, weight, pool, kind: 'quiz' as const, ...(critical ? { critical: true } : {}), item }));

export const EXAM_PART1: Exam = {
  id: P,
  block: 'csintro',
  title: bi('Экзамен части 1: информация', 'Part 1 exam: information'),
  intro: bi(
    'Экзамен подводит итог модулям 2–4. Он проверяет, умеете ли вы увидеть переполнение, записать знак в UTF-8 по раскладке битов, собрать схему по таблице истинности, перевести число между записями, прочитать дополнительный код, объяснить ошибку округления, посчитать длину кода Хаффмана, найти испорченный бит по коду Хэмминга и вычислить размер данных программой. Задания про переполнение, UTF-8 и схему обязательные: без них экзамен не засчитывается. Задания с кодом решаются в редакторах над списком заданий, а числа вводятся в поле ответа в любой записи.',
    'The exam sums up modules 2–4. It checks whether you can spot an overflow, write a character in UTF-8 from the bit layout, build a circuit from a truth table, convert a number between notations, read two’s complement, explain a rounding error, count the length of a Huffman code, find a spoilt bit with a Hamming code and compute the size of data with a program. The tasks on overflow, UTF-8 and the circuit are required: without them the exam does not count. Code tasks are solved in the editors above the list of tasks, and numbers are typed into the answer field in any notation.',
  ),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(PART1_TASKS),
  tasks: [
    ...quizTasks(OVERFLOW, 'overflow', 15, true),
    ...quizTasks(UTF8, 'utf8', 15, true),
    ...quizTasks(TABLE, 'table', 15, true),
    ...quizTasks(CONV, 'conv', 5),
    ...quizTasks(TWOS, 'twos', 5),
    ...quizTasks(FLOAT, 'float', 5),
    ...quizTasks(HUFF, 'huffman', 10),
    ...quizTasks(HAM, 'hamming', 10),
    ...PART1_SIZE.map((t) => examTask(t, { weight: 10, pool: 'size', prompt: t.prompt, concepts: ['csintro.sampling', 'csintro.image-size', 'csintro.byte'] })),
    ...PART1_BEYOND.map((t) => examTask(t, { weight: 10, beyond: true, pool: 'beyond', prompt: t.prompt, concepts: ['csintro.binary', 'csintro.bit'], solutionTokens: [t.id.endsWith('zfill') ? 'zfill' : 'bit_count'] })),
  ],
  explain: [
    {
      id: 'csintro.part1.x-one-byte',
      prompt: bi(
        'Байт 11101100 может означать число 236, число −20, часть буквы в тексте UTF-8 или три пикселя палитры. Объясните, от чего зависит, что он означает, и чем это грозит, если отправитель и получатель договорились по-разному.',
        'The byte 11101100 can mean the number 236, the number −20, part of a letter in a UTF-8 text or pixels of a palette picture. Explain what decides what it means, and what happens if the sender and the receiver agreed on different things.'),
      keyPoints: [
        bi('Сами биты ничего не значат: смысл им даёт кодирование, то есть договорённость о том, как читать биты.', 'Bits mean nothing by themselves: their meaning comes from the encoding, the agreement on how to read them.'),
        bi('Как число без знака байт равен 236, а в дополнительном коде его старший бит весит −128, и получается −20.', 'As a number without a sign the byte is 236, and in two’s complement its high bit weighs −128, which gives −20.'),
        bi('В UTF-8 байт, начинающийся с 1110, открывает знак из трёх байтов, и прочитать его можно только вместе со следующими байтами.', 'In UTF-8 a byte that starts with 1110 opens a three-byte character and can be read only together with the next bytes.'),
        bi('Если отправитель и получатель читают байты по разным договорённостям, получатель видит неверные числа или кракозябры, а никакой ошибки при этом не возникает.', 'If the sender and the receiver read the bytes by different agreements, the receiver sees wrong numbers or garbled text, and no error is raised.'),
      ],
    },
  ],
};

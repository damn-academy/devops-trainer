// Code tasks of module 3 «Кодирование всего»: the editors of the lessons,
// the three parts of lab 3.L «Архив библиотеки» and the code tasks of the
// module exam. The module comes before branching, loops and functions
// (modules 5 and 6), so a task that needs them gives a ready skeleton
// explained in one sentence, and the learner fills in only the computation
// the lesson taught (plan §3, rule 1). Starters that contain `def` are plain
// strings, so that the same code serves both page languages.

import { bi } from '../../../core/i18n';
import type { IoCase, ValueCase } from '../../../engine/code/types';
import type { InputsTest, OutputTest } from '../layer';
import type { CsTask } from '../shared';
import { hammingEncode } from './models/channel';
import { encodeCp, type EncId } from './models/codec';

const out = (id: string, o: Omit<OutputTest, 'kind' | 'id'>): OutputTest => ({ kind: 'layer:csintro.output', id, ...o });
const inputs = (id: string, names: string[], sets: (number | string)[][], ref: string): InputsTest => ({ kind: 'layer:csintro.inputs', id, names, sets, ref });
const L = ['csintro'];

// ── 3.1 Text ──

export const ORD_CHR: CsTask = {
  id: 'csintro.m03.ord-chr',
  trace: false,
  title: bi('Номера знаков трёх письменностей', 'The numbers of characters of three scripts'),
  prompt: bi(
    'Запись `ord` возвращает номер знака в общей таблице: `print(ord(\'A\'))` печатает 65. Запись `chr` делает обратное и по номеру возвращает знак. Сейчас три строки программы печатают сами знаки: кириллическую букву `Ж`, немецкую букву `ß` и китайский иероглиф `語`. Измените каждую строку так, чтобы она печатала не знак, а его номер, и допишите последней строкой знак с номером 8364.',
    '`ord` gives a character’s number in the common table: `print(ord(\'A\'))` prints 65. `chr` does the opposite and gives the character for a number. Now the three lines of the program print the characters themselves: the Cyrillic letter `Ж`, the German letter `ß` and the Chinese character `語`. Change each line so that it prints the character’s number instead of the character, and add as the last line the character with the number 8364.'),
  starter: "print('Ж')\nprint('ß')\nprint('語')\n",
  tests: [
    out('chars', { any: ['1046\n223\n35486\n€'] }),
    { kind: 'structure', id: 'calls', rules: [{ rule: { call: 'ord' }, say: bi('Номера нужно получить через `ord`, а не вписать готовыми числами.', 'The numbers have to come from `ord`, not be typed in as ready numbers.') }, { rule: { call: 'chr' }, say: bi('Знак по номеру нужно получить через `chr`.', 'The character for a number has to come from `chr`.') }] },
  ],
  layers: L,
  pass: ["print(ord('Ж'))\nprint(ord('ß'))\nprint(ord('語'))\nprint(chr(8364))\n", "print(ord('Ж'), ord('ß'), ord('語'), chr(8364), sep='\\n')\n"],
  fail: ["print(ord('Ж'))\nprint(ord('ß'))\nprint(ord('語'))\n", "print(1046)\nprint(223)\nprint(35486)\nprint('€')\n", "print(ord('Ж'))\nprint(ord('s'))\nprint(ord('語'))\nprint(chr(8364))\n"],
};

export const ENCODE_RUN: CsTask = {
  id: 'csintro.m03.encode-run',
  trace: false,
  title: bi('Байты одного слова', 'The bytes of one word'),
  prompt: bi(
    'Запись `текст.encode(кодировка)` просит Python записать текст байтами, а `.hex(\' \')` печатает каждый байт двумя шестнадцатеричными цифрами через пробел: в этой записи после цифр 0–9 идут буквы a–f, и пара `c3` означает байт 195 (урок 2.3). Программа записывает слово `Grüße` тремя кодировками и печатает три строки, по одной на кодировку, например `47 72 c3 bc c3 9f 65` для первой. Каждая пара цифр — один байт, поэтому длина строки показывает, сколько байтов заняло слово. Кодировка `cp1252` — это Windows-1252 со схемы урока, так её называет Python. Кодировка `utf-16-le` записывает номер каждого знака двумя байтами и ставит первым младший байт, то есть остаток от деления номера на 256, а `utf-8` записывает разные знаки разным числом байтов, и подробно её разберёт следующий урок. Запустите программу, затем впишите в первую строку своё слово и сравните, сколько пар получилось в каждой строке.',
    'Writing `text.encode(encoding)` asks Python to write the text as bytes, and `.hex(\' \')` prints each byte as two hexadecimal digits separated by spaces: in this notation the letters a–f follow the digits 0–9, and the pair `c3` means the byte 195 (lesson 2.3). The program writes the word `Grüße` in three encodings and prints three lines, one per encoding, for example `47 72 c3 bc c3 9f 65` for the first. Each pair of digits is one byte, so the length of a line shows how many bytes the word took. The `cp1252` encoding is the Windows-1252 of the lesson’s diagram; that is Python’s name for it. The `utf-16-le` encoding writes the number of each character as two bytes and puts the low byte first, that is, the remainder of the number divided by 256, and `utf-8` writes different characters with different numbers of bytes; the next lesson covers it in detail. Run the program, then put your own word into the first line and compare how many pairs each line has.'),
  starter: "word = 'Grüße'\nprint(word.encode('utf-8').hex(' '))\nprint(word.encode('utf-16-le').hex(' '))\nprint(word.encode('cp1252').hex(' '))\n",
};

// ── 3.2 UTF-8 ──

const UTF8_SKELETON = 'def utf8(cp):\n    if cp < 0x80:\n        return [cp]\n    if cp < 0x800:\n        return [0b11000000 + cp // 64, 0b10000000 + cp % 64]\n    if cp < 0x10000:\n        return [___, ___, ___]\n    return [___, ___, ___, ___]\n\n\nprint(utf8(ord(\'Ж\')))\n';
const UTF8_REF = "def utf8(cp):\n    return list(chr(cp).encode('utf-8'))\n";
const UTF8_GEN = 'def gen(rng, i):\n    lo, hi = rng.choice([(0, 0x7F), (0x80, 0x7FF), (0x800, 0xD7FF), (0xE000, 0xFFFF), (0x10000, 0x10FFFF)])\n    return [rng.randint(lo, hi)]\n';

export const UTF8_TASK: CsTask = {
  id: 'csintro.m03.utf8',
  trace: false,
  title: bi('Кодировщик UTF-8', 'A UTF-8 encoder'),
  prompt: bi(
    'Допишите кодировщик одного знака в UTF-8. Строки с `def` образуют готовую заготовку функции, а сами функции курс разберёт в модуле 6. Заготовка получает номер знака `cp` и возвращает список его байтов. Первые два случая уже написаны как образец: `cp // 64` отбрасывает шесть младших битов номера, а `cp % 64` оставляет только их. Впишите вместо подчёркиваний байты для номеров до 0xFFFF (три байта, первый начинается с 1110) и для остальных (четыре байта, первый начинается с 11110). Проверка сравнит ответ с настоящим UTF-8 Python на 200 случайных номерах, включая границы диапазонов.',
    'Finish the encoder of one character in UTF-8. The lines with `def` form a ready skeleton of a function, and the course covers functions themselves in module 6. The skeleton gets the character’s number `cp` and returns the list of its bytes. The first two cases are already written as examples: `cp // 64` drops the six low bits of the number, and `cp % 64` keeps only them. Replace the underscores with the bytes for numbers up to 0xFFFF (three bytes, the first starts with 1110) and for the rest (four bytes, the first starts with 11110). The check compares the answer with Python’s real UTF-8 on 200 random numbers, including the edges of the ranges.'),
  starter: UTF8_SKELETON,
  tests: [
    { kind: 'values', id: 'examples', fn: 'utf8', cases: [{ args: [0x41], expect: [0x41] }, { args: [0x416], expect: [0xd0, 0x96] }, { args: [0x8a9e], expect: [0xe8, 0xaa, 0x9e] }, { args: [0x1f68b], expect: [0xf0, 0x9f, 0x9a, 0x8b] }] },
    { kind: 'property', id: 'random', fn: 'utf8', ref: UTF8_REF, gen: UTF8_GEN, count: 200, edge: [[0], [0x7f], [0x80], [0x7ff], [0x800], [0xd7ff], [0xe000], [0xffff], [0x10000], [0x10ffff]] },
  ],
  pass: [
    UTF8_SKELETON.replace('[___, ___, ___]', '[0b11100000 + cp // 4096, 0b10000000 + cp // 64 % 64, 0b10000000 + cp % 64]').replace('[___, ___, ___, ___]', '[0b11110000 + cp // 262144, 0b10000000 + cp // 4096 % 64, 0b10000000 + cp // 64 % 64, 0b10000000 + cp % 64]'),
    UTF8_SKELETON.replace('[___, ___, ___]', '[224 + (cp >> 12), 128 + ((cp >> 6) & 63), 128 + (cp & 63)]').replace('[___, ___, ___, ___]', '[240 + (cp >> 18), 128 + ((cp >> 12) & 63), 128 + ((cp >> 6) & 63), 128 + (cp & 63)]'),
  ],
  fail: [
    UTF8_SKELETON.replace('[___, ___, ___]', '[0b11100000 + cp // 4096, 0b10000000 + cp // 64, 0b10000000 + cp % 64]').replace('[___, ___, ___, ___]', '[0b11110000 + cp // 262144, 0b10000000 + cp // 4096 % 64, 0b10000000 + cp // 64 % 64, 0b10000000 + cp % 64]'),
    UTF8_SKELETON.replace('[___, ___, ___]', '[0b11000000 + cp // 4096, 0b10000000 + cp // 64 % 64, 0b10000000 + cp % 64]').replace('[___, ___, ___, ___]', '[0b11110000 + cp // 262144, 0b10000000 + cp // 4096 % 64, 0b10000000 + cp // 64 % 64, 0b10000000 + cp % 64]'),
    UTF8_SKELETON.replace('[___, ___, ___]', '[0b11100000 + cp // 4096, 0b10000000 + cp // 64 % 64, 0b10000000 + cp % 64]').replace('[___, ___, ___, ___]', '[0b11110000 + cp // 262144, 0b10000000 + cp // 4096, 0b10000000 + cp // 64 % 64, 0b10000000 + cp % 64]'),
  ],
};

// ── 3.3 Pictures and sound ──

const IMG_REF = 'width = 1920\nheight = 1080\nprint(width * height * 3)\n';
export const IMAGE_SIZE: CsTask = {
  id: 'csintro.m03.image-size',
  trace: false,
  title: bi('Сколько весит кадр', 'How big a frame is'),
  prompt: bi(
    'Камера в читальном зале снимает кадры `width` на `height` пикселей, по три байта на пиксель. Допишите программу так, чтобы она печатала размер одного кадра без сжатия в байтах. Число должно вычисляться из первых двух строк: проверка подставит в них другие размеры.',
    'The camera in the reading room takes frames of `width` by `height` pixels, three bytes per pixel. Finish the program so that it prints the size of one frame without compression in bytes. The number must be computed from the first two lines: the check will put other sizes into them.'),
  starter: 'width = 1920\nheight = 1080\n',
  tests: [inputs('sizes', ['width', 'height'], [[1920, 1080], [32, 32], [4000, 3000], [640, 480]], IMG_REF)],
  layers: L,
  pass: [IMG_REF, 'width = 1920\nheight = 1080\npixels = width * height\nprint(pixels * 3)\n'],
  fail: ['width = 1920\nheight = 1080\nprint(6220800)\n', 'width = 1920\nheight = 1080\nprint(width * height)\n', 'width = 1920\nheight = 1080\nprint(width * height * 24)\n'],
};

const SND_REF = 'minutes = 3\nrate = 44100\nbits = 16\nprint(minutes * 60 * rate * bits // 8)\n';
export const SOUND_SIZE: CsTask = {
  id: 'csintro.m03.sound-size',
  trace: false,
  title: bi('Сколько весит запись голоса', 'How big a voice recording is'),
  prompt: bi(
    'Библиотека записывает голоса старожилов: `minutes` минут, `rate` отсчётов в секунду, `bits` бит на отсчёт, один канал. Допишите программу так, чтобы она печатала размер записи без сжатия в байтах. Биты превращайте в байты делением на 8 знаком `//`, чтобы вышло целое число.',
    'The library records the voices of old residents: `minutes` minutes, `rate` samples a second, `bits` bits per sample, one channel. Finish the program so that it prints the size of the recording without compression in bytes. Turn bits into bytes by dividing by 8 with `//`, so that the result is a whole number.'),
  starter: 'minutes = 3\nrate = 44100\nbits = 16\n',
  tests: [inputs('sizes', ['minutes', 'rate', 'bits'], [[3, 44100, 16], [1, 8000, 8], [10, 48000, 24], [2, 22050, 16]], SND_REF)],
  layers: L,
  pass: [SND_REF, 'minutes = 3\nrate = 44100\nbits = 16\nseconds = minutes * 60\nprint(seconds * rate * (bits // 8))\n'],
  fail: ['minutes = 3\nrate = 44100\nbits = 16\nprint(minutes * rate * bits // 8)\n', 'minutes = 3\nrate = 44100\nbits = 16\nprint(minutes * 60 * rate * bits)\n', 'minutes = 3\nrate = 44100\nbits = 16\nprint(15876000)\n'],
};

// ── 3.4 Floating point ──

export const FLOAT_RUN: CsTask = {
  id: 'csintro.m03.float-run',
  trace: false,
  title: bi('Ноль целых три десятых', 'Zero point three'),
  prompt: bi('Запустите программу и посмотрите на обе строки вывода.', 'Run the program and look at both lines of the output.'),
  starter: 'print(0.1 + 0.2)\nprint(0.1 + 0.2 == 0.3)\n',
};

const EPS_STARTER = 'k = 10\nprint(1.0 + 2 ** -k != 1.0)\nprint(1.0 + 2 ** -(k + 1) != 1.0)\n';
export const EPSILON: CsTask = {
  id: 'csintro.m03.epsilon',
  trace: false,
  title: bi('Самая маленькая прибавка к единице', 'The smallest addition to one'),
  prompt: bi(
    'Первая строка печатает `True`, если прибавка 2⁻ᵏ ещё меняет единицу, а вторая проверяет то же для прибавки вдвое меньше. Меняйте число k в первой строке, пока программа не напечатает `True`, а под ним `False`: так вы найдёте самую маленькую степень двойки, которую можно прибавить к 1.0 и что-то изменить.',
    'The first line prints `True` if the addition 2⁻ᵏ still changes one, and the second checks the same for an addition half as large. Change the number k in the first line until the program prints `True` and under it `False`: this finds the smallest power of two that can be added to 1.0 and change anything.'),
  starter: EPS_STARTER,
  tests: [out('edge', { any: ['True\nFalse'] })],
  layers: L,
  pass: [EPS_STARTER.replace('k = 10', 'k = 52')],
  fail: [EPS_STARTER, EPS_STARTER.replace('k = 10', 'k = 53'), EPS_STARTER.replace('k = 10', 'k = 23')],
};

// ── 3.5 Compression ──

export const RLE_PLAY: CsTask = {
  id: 'csintro.m03.rle',
  trace: false,
  title: bi('Серии одинаковых пикселей', 'Runs of equal pixels'),
  prompt: bi(
    'Готовая функция `rle` печатает строку пикселей как пары «сколько раз — какой цвет»; как она устроена внутри, станет понятно в модулях 5 и 6. Каждая буква обозначает один пиксель: S означает небо, R означает красный борт, а W означает белую фару. Запустите программу, а потом впишите свои строки: однотонную, полосатую и такую, где соседние буквы всегда разные.',
    'The ready function `rle` prints a row of pixels as pairs “how many times, which colour”; how it works inside will become clear in modules 5 and 6. Each letter stands for one pixel: S is the sky, R is the red side and W is a white headlight. Run the program, then put in rows of your own: a plain one, a striped one and one where neighbouring letters always differ.'),
  starter: "def rle(row):\n    count = 1\n    for i in range(1, len(row) + 1):\n        if i < len(row) and row[i] == row[i - 1]:\n            count = count + 1\n        else:\n            print(count, row[i - 1], end='  ')\n            count = 1\n    print()\n\n\nrle('SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS')\nrle('SSSRRRRRRRRRRRRRRRRRRRRRRRRRRSSS')\nrle('SSSWRRRRRRRRRRRRRRRRRRRRRRRRWSSS')\n",
};

// ── 3.6 Errors ──

const HAM_SKELETON = 'def hamming(d1, d2, d3, d4):\n    p1 = (d1 + d2 + d4) % 2\n    p2 = ___\n    p3 = ___\n    return [p1, p2, d1, p3, d2, d3, d4]\n\n\nprint(hamming(1, 0, 1, 1))\n';
const allWords = (): number[][] => Array.from({ length: 16 }, (_, w) => [3, 2, 1, 0].map((k) => (w >> k) & 1));

export const HAMMING_ENCODE: CsTask = {
  id: 'csintro.m03.hamming-encode',
  trace: false,
  title: bi('Кодировщик Хэмминга (7,4)', 'A Hamming (7,4) encoder'),
  prompt: bi(
    'Заготовка получает четыре бита данных и возвращает семь битов слова в порядке p1, p2, d1, p3, d2, d3, d4. Бит p1 уже посчитан: это бит чётности своего круга, то есть остаток от деления на 2 суммы битов d1, d2 и d4. Допишите p2, который следит за d1, d3 и d4, и p3, который следит за d2, d3 и d4. Проверка переберёт все 16 слов данных.',
    'The skeleton gets four data bits and returns the seven bits of the word in the order p1, p2, d1, p3, d2, d3, d4. The bit p1 is already computed: it is the parity bit of its circle, the remainder of dividing the sum of d1, d2 and d4 by 2. Fill in p2, which guards d1, d3 and d4, and p3, which guards d2, d3 and d4. The check tries all 16 data words.'),
  starter: HAM_SKELETON,
  tests: [{ kind: 'values', id: 'all', fn: 'hamming', cases: allWords().map((d, i): ValueCase => ({ args: d, expect: hammingEncode(d), ...(i > 3 ? { hidden: true } : {}) })) }],
  pass: [HAM_SKELETON.replace('p2 = ___', 'p2 = (d1 + d3 + d4) % 2').replace('p3 = ___', 'p3 = (d2 + d3 + d4) % 2'), HAM_SKELETON.replace('p2 = ___', 'p2 = (d4 + d3 + d1) % 2').replace('p3 = ___', 'p3 = (d2 + d3 + d4 + 2) % 2')],
  fail: [HAM_SKELETON.replace('p2 = ___', 'p2 = (d1 + d2 + d3) % 2').replace('p3 = ___', 'p3 = (d2 + d3 + d4) % 2'), HAM_SKELETON.replace('p2 = ___', 'p2 = d1 + d3 + d4').replace('p3 = ___', 'p3 = d2 + d3 + d4'), HAM_SKELETON],
};

// ── 3.7 Entropy ──

export const ENTROPY_PLAY: CsTask = {
  id: 'csintro.m03.entropy',
  trace: false,
  title: bi('Энтропия двух текстов', 'The entropy of two texts'),
  prompt: bi(
    'Готовая функция `entropy` печатает, сколько бит в среднем приходится на один знак текста, если знаки встречаются с теми частотами, что в нём. Запустите программу, а потом впишите свои тексты: однообразный, обычную фразу и набор случайных знаков.',
    'The ready function `entropy` prints how many bits on average fall on one character of a text, if the characters occur with the frequencies they have in it. Run the program, then put in texts of your own: a monotonous one, an ordinary phrase and a jumble of random characters.'),
  starter: "import math\n\n\ndef entropy(text):\n    h = 0\n    for ch in set(text):\n        p = text.count(ch) / len(text)\n        h = h - p * math.log2(p)\n    print(round(h, 3))\n\n\nentropy('aaaaaaaaaaaaaaab')\nentropy('abcdefghijklmnop')\nentropy('abracadabra')\n",
};

// ── Lab 3.L «Архив библиотеки» ──

export const LAB_FILES: [string, EncId][] = [
  ['Привет, архив!', 'utf8'], ['Привет, архив!', 'cp1251'], ['Grüße aus Bregenz', 'utf8'], ['Grüße', 'utf16'], ['Летопись города', 'cp1251'],
  ['Летопись', 'utf16'], ['Hello, library', 'utf16'], ['Ёлка у ратуши', 'utf8'], ['Ёлка у ратуши', 'cp1251'], ['Café 🚋 Bregenz', 'utf8'],
];
const PY_ENC: Record<EncId, string> = { utf8: 'utf-8', utf16: 'utf-16-le', cp1251: 'cp1251', cp1252: 'cp1252', ascii: 'ascii' };
export const hexOf = (txt: string, enc: EncId) => [...txt].flatMap((c) => encodeCp(c.codePointAt(0)!, enc)!).map((b) => b.toString(16).padStart(2, '0')).join('');

const GUESS_SKELETON = "def count(data, lo, hi):\n    n = 0\n    for b in data:\n        if lo <= b <= hi:\n            n = n + 1\n    return n\n\n\ndef guess(hexdata):\n    data = bytes.fromhex(hexdata)\n    if ___:\n        return 'utf-16-le'\n    if ___:\n        return 'utf-8'\n    return 'cp1251'\n\n\nprint(guess('d09fd180d0b8d0b2d0b5d182'))\n";
const fillGuess = (a: string, b: string) => GUESS_SKELETON.replace('if ___:', `if ${a}:`).replace('if ___:', `if ${b}:`);

export const LAB_ENCODING: CsTask = {
  id: 'csintro.m03.lab-encoding',
  trace: false,
  title: bi('Часть 1. Какой кодировкой записан файл', 'Part 1. Which encoding a file is in'),
  prompt: bi(
    'В архиве файлы трёх видов: UTF-8, UTF-16 и Windows-1251, и подписей у них нет. Заготовка получает байты файла шестнадцатеричной строкой и возвращает имя кодировки. Готовая функция `count(data, lo, hi)` считает, сколько байтов файла лежат в диапазоне от `lo` до `hi`. Впишите вместо подчёркиваний две проверки «если … то»: первая узнаёт UTF-16, вторая узнаёт UTF-8, а всё остальное считается записанным в Windows-1251. Уроки подсказывают два признака. В UTF-16 у латиницы и кириллицы каждый второй байт равен 0 или 4, а таких байтов в обычном тексте 8-битных кодировок не бывает. В UTF-8 за каждым байтом начала знака из нескольких байтов идёт хотя бы один байт-продолжение от 128 до 191, а в Windows-1251 русские буквы занимают байты от 192 до 255. Проверка подаст вашей программе 10 файлов.',
    'The archive holds files of three kinds, UTF-8, UTF-16 and Windows-1251, and they are not labelled. The skeleton gets the bytes of a file as a hexadecimal string and returns the name of the encoding. The ready function `count(data, lo, hi)` counts how many bytes of the file lie in the range from `lo` to `hi`. Replace the underscores with two “if … then” checks: the first recognises UTF-16, the second recognises UTF-8, and everything else counts as Windows-1251. The lessons give two clues. In UTF-16 every second byte of Latin and Cyrillic letters is 0 or 4, and ordinary text in 8-bit encodings never has such bytes. In UTF-8 every byte that starts a multi-byte character is followed by at least one continuation byte from 128 to 191, while in Windows-1251 Russian letters take the bytes from 192 to 255. The check feeds your program 10 files.'),
  starter: GUESS_SKELETON,
  tests: [{ kind: 'values', id: 'files', fn: 'guess', cases: LAB_FILES.map(([txt, enc], i): ValueCase => ({ args: [hexOf(txt, enc)], expect: PY_ENC[enc], ...(i > 2 ? { hidden: true } : {}) })) }],
  pass: [fillGuess('count(data, 0, 4) > 0', 'count(data, 128, 191) >= count(data, 192, 255)'), fillGuess('data[1] < 5', 'count(data, 128, 191) >= count(data, 192, 255)')],
  fail: [fillGuess('count(data, 0, 0) > 0', 'count(data, 128, 191) >= count(data, 192, 255)'), fillGuess('count(data, 0, 4) > 0', 'count(data, 128, 191) > 0'), GUESS_SKELETON],
};

const HUFF_STARTER = "def build(text):\n    cards = [[text.count(ch), ch] for ch in sorted(set(text))]\n    while len(cards) > 1:\n        cards.sort(key=lambda c: c[0])\n        a = cards.pop()\n        b = cards.pop()\n        cards.append([a[0] + b[0], [a, b]])\n    return cards[0]\n\n\ndef codes(node, prefix='', table=None):\n    table = {} if table is None else table\n    if isinstance(node[1], str):\n        table[node[1]] = prefix or '0'\n    else:\n        codes(node[1][0], prefix + '0', table)\n        codes(node[1][1], prefix + '1', table)\n    return table\n\n\ndef encode(text):\n    table = codes(build(text))\n    return ''.join(table[ch] for ch in text), table\n\n\ndef decode(bits, table):\n    back = {code: ch for ch, code in table.items()}\n    text, cur = '', ''\n    for b in bits:\n        cur = cur + b\n        if cur in back:\n            text, cur = text + back[cur], ''\n    return text\n\n\ndef code_length(text):\n    return len(encode(text)[0])\n\n\ndef roundtrip(text):\n    return decode(*encode(text))\n\n\nprint(code_length('abracadabra'), roundtrip('abracadabra'))\n";
const HUFF_REF = "import heapq\n\n\ndef code_length(text):\n    heap = [text.count(ch) for ch in set(text)]\n    if len(heap) == 1:\n        return len(text)\n    heapq.heapify(heap)\n    total = 0\n    while len(heap) > 1:\n        s = heapq.heappop(heap) + heapq.heappop(heap)\n        total += s\n        heapq.heappush(heap, s)\n    return total\n";
const HUFF_GEN = "def gen(rng, i):\n    letters = rng.choice(['ab', 'abc', 'abcde', 'etaoin shr', 'abcdefghij'])\n    n = rng.randint(1, 60)\n    weights = [rng.randint(1, 20) for _ in letters]\n    return [''.join(rng.choices(letters, weights=weights, k=n))]\n";

export const LAB_HUFFMAN: CsTask = {
  id: 'csintro.m03.lab-huffman',
  trace: false,
  title: bi('Часть 2. Сжатие кодом Хаффмана', 'Part 2. Compression with a Huffman code'),
  prompt: bi(
    'Программа сжимает тексты архива кодом Хаффмана: функция `build` строит дерево, `codes` читает по нему коды, `encode` и `decode` сжимают и разжимают. Тексты возвращаются без потерь, но выходят длиннее, чем могли бы: одна пара строк в `build` выбирает не те карточки. Строка `cards.sort(...)` раскладывает карточки от лёгкой к тяжёлой, `cards.pop()` снимает последнюю карточку, а `cards.pop(0)` снимает первую. Исправьте выбор пары. Проверка сожмёт 20 случайных текстов: каждый должен вернуться без потерь, а длина кода должна быть не больше, чем у оптимального дерева.',
    'The program compresses the archive’s texts with a Huffman code: the function `build` builds the tree, `codes` reads the codes off it, `encode` and `decode` compress and decompress. The texts come back without loss but longer than they could be: a pair of lines in `build` picks the wrong cards. The line `cards.sort(...)` lays the cards out from light to heavy, `cards.pop()` takes the last card, and `cards.pop(0)` takes the first. Fix the choice of the pair. The check compresses 20 random texts: each must come back without loss, and the code must be no longer than that of an optimal tree.'),
  starter: HUFF_STARTER,
  tests: [
    { kind: 'property', id: 'length', fn: 'code_length', ref: HUFF_REF, gen: HUFF_GEN, count: 20, edge: [['a'], ['abracadabra'], ['aaaaaaab']] },
    { kind: 'property', id: 'roundtrip', fn: 'roundtrip', ref: 'def roundtrip(text):\n    return text\n', gen: HUFF_GEN, count: 20, edge: [['a'], ['ab']] },
  ],
  pass: [HUFF_STARTER.replace('a = cards.pop()\n        b = cards.pop()', 'a = cards.pop(0)\n        b = cards.pop(0)'), HUFF_STARTER.replace('cards.sort(key=lambda c: c[0])', 'cards.sort(key=lambda c: -c[0])')],
  fail: [HUFF_STARTER, HUFF_STARTER.replace('a = cards.pop()\n        b = cards.pop()', 'a = cards.pop(0)\n        b = cards.pop()')],
};

const POS_SKELETON = 'def position(r1, r2, r3, r4, r5, r6, r7):\n    s1 = (r1 + r3 + r5 + r7) % 2\n    s2 = ___\n    s3 = ___\n    return s1 + 2 * s2 + 4 * s3\n';
const MESSAGE = 'ARCHIVE OK';

/** The blocks of the lab message: each character is two blocks of four bits, and every block has one flipped bit (or none). */
export function messageBlocks(): number[][] {
  const blocks: number[][] = [];
  let k = 0;
  for (const ch of MESSAGE) {
    const code = ch.charCodeAt(0);
    for (const nib of [code >> 4, code & 15]) {
      const word = hammingEncode([3, 2, 1, 0].map((b) => (nib >> b) & 1));
      const flip = k % 8;
      if (flip < 7) word[flip] = 1 - word[flip];
      blocks.push(word);
      k += 3;
    }
  }
  return blocks;
}
const POS_TAIL = `\n\ndef fix(block):\n    p = position(*block)\n    if p:\n        block[p - 1] = 1 - block[p - 1]\n    return [block[2], block[4], block[5], block[6]]\n\n\nblocks = ${JSON.stringify(messageBlocks())}\nbits = ''\nfor block in blocks:\n    bits = bits + ''.join(str(b) for b in fix(block))\nprint(''.join(chr(int(bits[i:i + 8], 2)) for i in range(0, len(bits), 8)))\n`;
const posCases = (): ValueCase[] => {
  const cases: ValueCase[] = [];
  allWords().forEach((d, w) => {
    const c = hammingEncode(d);
    for (let e = 0; e <= 7; e++) {
      const r = [...c];
      if (e) r[e - 1] = 1 - r[e - 1];
      cases.push({ args: r, expect: e, ...(w > 0 ? { hidden: true } : {}) });
    }
  });
  return cases;
};
const POS_GOOD = POS_SKELETON.replace('s2 = ___', 's2 = (r2 + r3 + r6 + r7) % 2').replace('s3 = ___', 's3 = (r4 + r5 + r6 + r7) % 2');

export const LAB_HAMMING: CsTask = {
  id: 'csintro.m03.lab-hamming',
  trace: false,
  title: bi('Часть 3. Защита кодом Хэмминга', 'Part 3. Protection with the Hamming code'),
  prompt: bi(
    'Архив хранит каждый блок из четырёх битов как слово Хэмминга (7,4), и при копировании в некоторых блоках перевернулось по одному биту. Функция `position` получает семь битов слова и должна вернуть номер испорченного бита от 1 до 7 или 0, если всё в порядке. Проверка круга p1 уже написана: s1 равно чётности битов в позициях 1, 3, 5 и 7. Допишите s2 для круга p2 (позиции 2, 3, 6, 7) и s3 для круга p3 (позиции 4, 5, 6, 7). Готовый код ниже по этому номеру исправляет все блоки и печатает восстановленное сообщение.',
    'The archive keeps each block of four bits as a Hamming (7,4) word, and during copying one bit flipped in some of the blocks. The function `position` gets the seven bits of a word and must give back the number of the damaged bit from 1 to 7, or 0 if everything is fine. The check of circle p1 is already written: s1 is the parity of the bits in positions 1, 3, 5 and 7. Fill in s2 for circle p2 (positions 2, 3, 6, 7) and s3 for circle p3 (positions 4, 5, 6, 7). The ready code below uses this number to repair all the blocks and prints the restored message.'),
  starter: POS_SKELETON + POS_TAIL,
  tests: [
    { kind: 'values', id: 'positions', fn: 'position', cases: posCases() },
    { kind: 'io', id: 'message', cases: [{ stdin: [], expect: `${MESSAGE}\n` } satisfies IoCase] },
  ],
  pass: [POS_GOOD + POS_TAIL, POS_SKELETON.replace('s2 = ___', 's2 = (r7 + r6 + r3 + r2) % 2').replace('s3 = ___', 's3 = (r7 + r6 + r5 + r4) % 2') + POS_TAIL],
  fail: [POS_SKELETON + POS_TAIL, POS_SKELETON.replace('s2 = ___', 's2 = (r2 + r3 + r5 + r7) % 2').replace('s3 = ___', 's3 = (r4 + r5 + r6 + r7) % 2') + POS_TAIL, POS_SKELETON.replace('s2 = ___', 's2 = r2 + r3 + r6 + r7').replace('s3 = ___', 's3 = r4 + r5 + r6 + r7') + POS_TAIL],
};

export const LAB_TASKS: CsTask[] = [LAB_ENCODING, LAB_HUFFMAN, LAB_HAMMING];

// ── Exam: a size calculation ──

const calc = (id: string, title: [string, string], prompt: [string, string], names: string[], first: number[], sets: number[][], body: string, pass2: string, fails: string[]): CsTask => {
  const head = names.map((n, i) => `${n} = ${first[i]}`).join('\n') + '\n';
  return { id: `csintro.exam.m03.${id}`, title: bi(...title), prompt: bi(...prompt), starter: head, tests: [inputs(id, names, [first, ...sets], head + body)], layers: L, pass: [head + body, head + pass2], fail: fails.map((f) => head + f) };
};

export const EXAM_CALC: CsTask[] = [
  calc('scan', ['Скан страницы', 'A page scan'], ['Сканер библиотеки сохраняет страницу картинкой `width` на `height` пикселей, `bits` бит на каждый из трёх каналов. Напечатайте размер скана без сжатия в байтах целым числом (делите на 8 знаком `//`).', 'The library’s scanner saves a page as a picture of `width` by `height` pixels, `bits` bits for each of the three channels. Print the size of the scan without compression in bytes as a whole number (divide by 8 with `//`).'], ['width', 'height', 'bits'], [2480, 3508, 8], [[100, 50, 16], [640, 480, 4], [32, 32, 1]], 'print(width * height * 3 * bits // 8)\n', 'print(width * height * bits * 3 // 8)\n', ['print(width * height * 3 * bits)\n', 'print(width * height * bits // 8)\n']),
  calc('voice', ['Запись интервью', 'An interview recording'], ['Интервью длится `minutes` минут, запись идёт `rate` отсчётов в секунду, по `bits` бит на отсчёт, в `channels` каналах. Напечатайте размер записи без сжатия в байтах целым числом (делите на 8 знаком `//`).', 'An interview lasts `minutes` minutes, recorded at `rate` samples a second, `bits` bits per sample, in `channels` channels. Print the size of the recording without compression in bytes as a whole number (divide by 8 with `//`).'], ['minutes', 'rate', 'bits', 'channels'], [45, 16000, 16, 1], [[1, 8000, 8, 2], [3, 44100, 16, 2], [10, 48000, 24, 1]], 'print(minutes * 60 * rate * bits * channels // 8)\n', 'print(minutes * 60 * rate * channels * bits // 8)\n', ['print(minutes * rate * bits * channels // 8)\n', 'print(minutes * 60 * rate * bits // 8)\n']),
];

// ── Exam beyond: zlib from the documentation ──

const Z_TEXTS = ['привет, архив! привет, архив! привет, архив!', 'abracadabra', 'SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSRRRRRRRR', 'Grüße aus Bregenz'];
const zcalc = (id: string, title: [string, string], prompt: [string, string], body: string, pass2: string, fails: string[]): CsTask => {
  const head = `text = ${JSON.stringify(Z_TEXTS[0])}\n`;
  return {
    id: `csintro.exam.m03.${id}`, title: bi(...title), prompt: bi(...prompt), starter: `import zlib\n${head}`,
    tests: [inputs(id, ['text'], Z_TEXTS.map((x) => [x]), `import zlib\n${head}${body}`), { kind: 'structure', id: 'zlib', rules: [{ rule: { import: 'zlib' }, say: bi('Задача — разобраться с модулем `zlib` по документации, поэтому решение должно им пользоваться.', 'The task is to learn the module `zlib` from the documentation, so the solution has to use it.') }] }],
    layers: L, pass: [`import zlib\n${head}${body}`, `import zlib\n${head}${pass2}`], fail: fails.map((f) => `import zlib\n${head}${f}`),
  };
};

export const EXAM_ZLIB: CsTask[] = [
  zcalc('zlib-len', ['Сжатие стандартным модулем', 'Compression with a standard module'], ['Модуль `zlib`, которого в курсе не было, сжимает байты методом, который сочетает поиск повторов с кодом Хаффмана. Найдите в документации Python его функцию сжатия и напечатайте двумя строками длину текста `text` в UTF-8 и длину его сжатой записи, обе в байтах.', 'The module `zlib`, which the course has not covered, compresses bytes with a method that combines finding repeats with a Huffman code. Find its compression function in the Python documentation and print on two lines the length of the text `text` in UTF-8 and the length of its compressed form, both in bytes.'], "data = text.encode('utf-8')\nprint(len(data))\nprint(len(zlib.compress(data)))\n", "print(len(text.encode('utf-8')))\nprint(len(zlib.compress(text.encode('utf-8'))))\n", ["print(len(text))\nprint(len(zlib.compress(text.encode('utf-8'))))\n", "data = text.encode('utf-8')\nprint(len(data))\nprint(len(data))\n"]),
  zcalc('zlib-back', ['Сжать и вернуть', 'Compress and restore'], ['Модуль `zlib`, которого в курсе не было, умеет сжимать байты и разжимать их обратно. Найдите в документации Python обе функции, сожмите текст `text`, записанный в UTF-8, разожмите и напечатайте двумя строками: длину сжатой записи в байтах и восстановленный текст.', 'The module `zlib`, which the course has not covered, can compress bytes and decompress them back. Find both functions in the Python documentation, compress the text `text` written in UTF-8, decompress it and print on two lines: the length of the compressed form in bytes and the restored text.'], "packed = zlib.compress(text.encode('utf-8'))\nprint(len(packed))\nprint(zlib.decompress(packed).decode('utf-8'))\n", "p = zlib.compress(bytes(text, 'utf-8'))\nprint(len(p))\nprint(str(zlib.decompress(p), 'utf-8'))\n", ["packed = zlib.compress(text.encode('utf-8'))\nprint(len(packed))\nprint(zlib.decompress(packed))\n", "packed = zlib.compress(text.encode('utf-8'))\nprint(len(text))\nprint(zlib.decompress(packed).decode('utf-8'))\n"]),
];

export const LESSON_TASKS: CsTask[] = [ORD_CHR, ENCODE_RUN, UTF8_TASK, IMAGE_SIZE, SOUND_SIZE, FLOAT_RUN, EPSILON, RLE_PLAY, HAMMING_ENCODE, ENTROPY_PLAY];
export const M03_ALL_TASKS: CsTask[] = [...LESSON_TASKS, ...LAB_TASKS, ...EXAM_CALC, ...EXAM_ZLIB];

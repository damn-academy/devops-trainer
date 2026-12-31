// The exam of module 3 (csintro.exam.m03), plan module 3: UTF-8 by hand
// (15), an image size with numbers drawn anew (10), why a float comparison
// fails (10), the length of a Huffman code (critical, 20; any optimal tree
// gives the same length), correcting an error with the Hamming code
// (critical, 20), a size calculation in the editor (15) and the module zlib
// found in the documentation (beyond, 10), plus an "explain" question.
// Every pool has alternatives, so a retake draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTab, examTask, mcq, options } from '../shared';
import { EXAM_CALC, EXAM_ZLIB } from './tasks';

const utf8Item = (id: string, ch: string, cp: string, right: string, wrong1: [string, string, string], wrong2: [string, string, string]): QuizItem =>
  mcq(`csintro.m03.e-utf8-${id}`, bi(`Какими байтами записывается в UTF-8 знак «${ch}» с кодовой точкой ${cp}? Посчитайте вручную по раскладке битов.`, `Which bytes write the character «${ch}» with the code point ${cp} in UTF-8? Work it out by hand from the bit layout.`),
    options(right, [wrong1[0], bi(wrong1[1], wrong1[2])], [wrong2[0], bi(wrong2[1], wrong2[2])]),
    { concepts: ['csintro.utf8'] });

export const EXAM_QUIZ: QuizItem[] = [
  utf8Item('ya', 'Я', 'U+042F', 'D0 AF',
    ['04 2F', 'Байты 04 2F — это сама кодовая точка, разрезанная на два байта, без маркеров 110 и 10.', 'The bytes 04 2F are the code point itself cut into two bytes, without the markers 110 and 10.'],
    ['C0 AF', 'В первый байт после маркера 110 должны попасть пять старших битов номера, 10000, а здесь их забыли.', 'The five high bits of the number, 10000, belong in the first byte after the marker 110, and here they were forgotten.']),
  utf8Item('euro', '€', 'U+20AC', 'E2 82 AC',
    ['C2 82 AC', 'Номер 0x20AC больше 2047, значит, знак занимает три байта, и первый начинается с 1110, а не с 110.', 'The number 0x20AC is above 2047, so the character takes three bytes, and the first starts with 1110, not 110.'],
    ['20 AC', 'Байты 20 AC — это кодовая точка без маркеров, а такой записи в UTF-8 не бывает: байт 0x20 означает пробел ASCII.', 'The bytes 20 AC are the code point without markers, and UTF-8 never looks like this: the byte 0x20 is the ASCII space.']),
  utf8Item('sz', 'ß', 'U+00DF', 'C3 9F',
    ['DF', 'Одним байтом DF букву `ß` записывает Windows-1252, а в UTF-8 номера от 128 до 2047 занимают два байта.', 'The single byte DF is how Windows-1252 writes `ß`, while in UTF-8 the numbers from 128 to 2047 take two bytes.'],
    ['C2 9F', 'Номер 0xDF в двоичной записи равен 11011111: два старших бита 11 уходят в первый байт, и он получается равным 110 00011, то есть C3.', 'The number 0xDF is 11011111 in binary: the two high bits 11 go into the first byte, which becomes 110 00011, that is C3.']),
  {
    id: 'csintro.m03.e-image',
    kind: 'mcq',
    concepts: ['csintro.image-size', 'csintro.rgb'],
    params: { w: { min: 2, max: 40, step: 2 }, h: { min: 2, max: 30, step: 2 } },
    prompt: bi('Камера архива снимает кадры {w} на {h} пикселей, по одному байту на каждый канал RGB. Сколько байтов займёт кадр без сжатия?', 'The archive camera takes frames of {w} by {h} pixels, one byte for each RGB channel. How many bytes will a frame take without compression?'),
    options: [
      { id: 'right', value: 'w * h * 3', text: bi('{right}', '{right}'), correct: true },
      { id: 'pixels', value: 'w * h', text: bi('{pixels}', '{pixels}'), why: bi('Этот ответ даёт число пикселей, а у каждого пикселя три канала, по байту на каждый, поэтому нужно умножить ещё на 3.', 'This answer gives the number of pixels, but each pixel has three channels, one byte each, so multiply by 3 as well.') },
      { id: 'bits', value: 'w * h * 24', text: bi('{bits}', '{bits}'), why: bi('Этот ответ даёт число битов, ведь 3 байта на пиксель составляют 24 бита, а вопрос задан о байтах.', 'This answer gives the number of bits, since 3 bytes per pixel make 24 bits, but the question asks for bytes.') },
      { id: 'sum', value: '(w + h) * 3', text: bi('{sum}', '{sum}'), why: bi('Ширину и высоту нужно перемножить, а не сложить: пиксели заполняют весь прямоугольник.', 'The width and height must be multiplied, not added: the pixels fill the whole rectangle.') },
    ],
    explain: bi('{w} × {h} × 3 = {right} байт.', '{w} × {h} × 3 = {right} bytes.'),
  },
  mcq('csintro.m03.e-float-a', bi('Программа печатает `False` для `0.1 + 0.2 == 0.3`. Почему?', 'A program prints `False` for `0.1 + 0.2 == 0.3`. Why?'),
    options(bi('0,1, 0,2 и 0,3 в двоичной записи бесконечны и хранятся с ошибками округления; ошибка суммы не совпадает с ошибкой 0,3, и числа различаются в последнем бите', '0.1, 0.2 and 0.3 are infinite in binary and are stored with rounding errors; the error of the sum does not match the error of 0.3, and the numbers differ in the last bit'),
      [bi('Python складывает дроби с ошибкой, а другие языки складывают их точно', 'Python adds fractions wrongly, while other languages add them exactly'), bi('Все языки, которые следуют IEEE 754, дают тот же результат: дело в двоичной записи, а не в Python.', 'All languages that follow IEEE 754 give the same result: the cause is binary notation, not Python.')],
      [bi('Произошло переполнение', 'An overflow happened'), bi('Переполнение бывает, когда число не помещается в отведённые разряды, а число 0,3 помещается, хотя и хранится неточно.', 'An overflow happens when a number does not fit into its places, and 0.3 fits, although it is stored inexactly.')]),
    { concepts: ['csintro.rounding-error'] }),
  mcq('csintro.m03.e-float-b', bi('Как правильно проверить, что сумма `a + b` равна дробному числу `c`?', 'How do you check properly that the sum `a + b` equals the fraction `c`?'),
    options(bi('`math.isclose(a + b, c)`: числа с ошибками округления сравнивают с допуском', '`math.isclose(a + b, c)`: numbers with rounding errors are compared with a tolerance'),
      [bi('`a + b == c`', '`a + b == c`'), bi('Знак `==` требует совпадения всех битов, а у суммы своя ошибка округления.', 'The `==` sign requires all bits to match, and the sum has its own rounding error.')],
      [bi('`int(a + b) == int(c)`', '`int(a + b) == int(c)`'), bi('`int` отбрасывает дробную часть, и 0,3 и 0,9 окажутся «равными» нулю.', '`int` drops the fractional part, and 0.3 and 0.9 would both be “equal” to zero.')]),
    { concepts: ['csintro.rounding-error'] }),
  mcq('csintro.m03.e-huff-a', bi('Во фразе `abracadabra` буква `a` встречается 5 раз, буквы `b` и `r` встречаются по 2 раза, а буквы `c` и `d` встречаются по одному разу. Сколько битов займёт фраза в коде Хаффмана? Подойдёт любое правильно построенное дерево.', 'In the phrase `abracadabra` the letter `a` occurs 5 times, `b` and `r` twice each, `c` and `d` once each. How many bits does the phrase take in a Huffman code? Any properly built tree will do.'),
    options('23',
      ['33', bi('33 бита дал бы код, где у всех пяти букв по три бита. Частая `a` в коде Хаффмана получает один бит.', '33 bits would come from a code with three bits for each of the five letters. The frequent `a` gets one bit in a Huffman code.')],
      ['88', bi('88 бит занимают 11 букв по восемь бит в ASCII, то есть фраза без сжатия.', '88 bits is 11 letters of eight bits in ASCII, without compression.')]),
    { concepts: ['csintro.huffman-code'] }),
  mcq('csintro.m03.e-huff-b', bi('В тексте буква `e` встречается 10 раз, буквы `t` и `a` встречаются по 3 раза, а буквы `o` и `n` встречаются по 2 раза. Сколько битов займёт текст в коде Хаффмана? Подойдёт любое правильно построенное дерево.', 'In a text the letter `e` occurs 10 times, `t` and `a` 3 times each, `o` and `n` twice each. How many bits does the text take in a Huffman code? Any properly built tree will do.'),
    options('40',
      ['60', bi('60 бит дал бы код, где у всех пяти букв по три бита. Частая `e` получает в коде Хаффмана один бит.', '60 bits would come from a code with three bits for each of the five letters. The frequent `e` gets one bit in a Huffman code.')],
      ['20', bi('Меньше одного бита на букву ни один код не даёт, а здесь вышло 20 бит на 20 букв, и редким буквам места не осталось.', 'No code gives less than one bit per letter, and here it is 20 bits for 20 letters, leaving no room for the rare letters.')]),
    { concepts: ['csintro.huffman-code'] }),
  mcq('csintro.m03.e-ham-a', bi('Получатель кода Хэмминга (7,4) принял слово `p1 p2 d1 p3 d2 d3 d4` = `1110110`. Какие четыре бита данных были отправлены? p1 проверяет позиции 1, 3, 5, 7, p2 проверяет позиции 2, 3, 6, 7, а p3 проверяет позиции 4, 5, 6, 7.', 'The receiver of the Hamming (7,4) code got the word `p1 p2 d1 p3 d2 d3 d4` = `1110110`. Which four data bits were sent? p1 checks positions 1, 3, 5, 7; p2 checks 2, 3, 6, 7; p3 checks 4, 5, 6, 7.'),
    options('0110',
      ['1110', bi('Такие биты данных стоят в принятом слове до исправления. Нечётное число единиц оказалось в кругах p1 и p2, и эти круги указывают на позицию 1 + 2 = 3, то есть на d1.', 'These are the received data without correction. Circles p1 and p2 are odd, pointing to position 1 + 2 = 3, that is d1.')],
      ['0111', bi('В этом ответе перевёрнуты два бита вместо одного, а код (7,4) исправляет ровно один бит, на который указывают круги.', 'Two bits were flipped instead of one. The (7,4) code fixes exactly one bit, the one the circles point to.')]),
    { concepts: ['csintro.hamming-code'] }),
  mcq('csintro.m03.e-ham-b', bi('Получатель кода Хэмминга (7,4) принял слово `p1 p2 d1 p3 d2 d3 d4` = `0110001`. Какие четыре бита данных были отправлены? p1 проверяет позиции 1, 3, 5, 7, p2 проверяет позиции 2, 3, 6, 7, а p3 проверяет позиции 4, 5, 6, 7.', 'The receiver of the Hamming (7,4) code got the word `p1 p2 d1 p3 d2 d3 d4` = `0110001`. Which four data bits were sent? p1 checks positions 1, 3, 5, 7; p2 checks 2, 3, 6, 7; p3 checks 4, 5, 6, 7.'),
    options('1011',
      ['1001', bi('Такие биты данных стоят в принятом слове до исправления. Нечётное число единиц оказалось в кругах p2 и p3, и эти круги указывают на позицию 2 + 4 = 6, то есть на d3.', 'These are the received data without correction. Circles p2 and p3 are odd, pointing to position 2 + 4 = 6, that is d3.')],
      ['1101', bi('В этом ответе перевёрнут не тот бит: позиция 6 соответствует биту d3, а не d2.', 'This answer flips the wrong bit: position 6 is d3, not d2.')]),
    { concepts: ['csintro.hamming-code'] }),
];

const quizTask = (id: string, pool: string | undefined, weight: number, critical = false): ExamTask => ({
  id, weight, ...(pool ? { pool } : {}), ...(critical ? { critical: true } : {}), kind: 'quiz', item: EXAM_QUIZ.find((q) => q.id === id)!,
});

export const EXAM_TASKS = [...EXAM_CALC, ...EXAM_ZLIB];

export const EXAM_M03: Exam = {
  id: 'csintro.exam.m03',
  block: 'csintro',
  title: bi('Экзамен модуля 3', 'Module 3 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы записать знак в UTF-8 вручную, посчитать размер картинки и звука, объяснить, почему дробные числа нельзя сравнивать знаком `==`, построить код Хаффмана и исправить ошибку кодом Хэмминга. Задачи с кодом решаются в редакторах над списком заданий и проверяются скрытыми тестами. Одно задание выходит за пределы курса: его нужно решить по документации Python.',
    'The exam checks whether you can write a character in UTF-8 by hand, compute the size of a picture and a sound, explain why fractions must not be compared with `==`, build a Huffman code and fix an error with the Hamming code. Code tasks are solved in the editors above the list of tasks and are checked by hidden tests. One task goes beyond the course: you solve it from the Python documentation.'),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(EXAM_TASKS),
  tasks: [
    quizTask('csintro.m03.e-utf8-ya', 'utf8', 15),
    quizTask('csintro.m03.e-utf8-euro', 'utf8', 15),
    quizTask('csintro.m03.e-utf8-sz', 'utf8', 15),
    quizTask('csintro.m03.e-image', undefined, 10),
    quizTask('csintro.m03.e-float-a', 'float', 10),
    quizTask('csintro.m03.e-float-b', 'float', 10),
    quizTask('csintro.m03.e-huff-a', 'huffman', 20, true),
    quizTask('csintro.m03.e-huff-b', 'huffman', 20, true),
    quizTask('csintro.m03.e-ham-a', 'hamming', 20, true),
    quizTask('csintro.m03.e-ham-b', 'hamming', 20, true),
    ...EXAM_CALC.map((t) => examTask(t, { weight: 15, pool: 'calc', prompt: t.prompt, concepts: ['csintro.image-size', 'csintro.sampling'] })),
    ...EXAM_ZLIB.map((t) => examTask(t, { weight: 10, beyond: true, pool: 'zlib', prompt: t.prompt, solutionTokens: ['zlib'] })),
  ],
  explain: [
    {
      id: 'csintro.m03.x-mojibake',
      prompt: bi('Объясните, почему письмо, записанное в UTF-8, на другом компьютере открылось «кракозябрами», и как этого избежать.', 'Explain why a letter written in UTF-8 opened as gibberish on another computer, and how to avoid it.'),
      keyPoints: [
        bi('Компьютер хранит не буквы, а байты, а кодировка — это договорённость о том, какой байт или какая последовательность байтов означает какой знак.', 'A computer keeps bytes, not letters; an encoding is an agreement about which byte or sequence of bytes means which character.'),
        bi('В байтах нет пометки о кодировке, а в восьмибитной таблице почти любой байт означает какой-то знак, поэтому программа не знает, что читает их не той таблицей.', 'The bytes carry no mark of their encoding, and in an 8-bit table almost every byte means some character, so the program does not know it is reading them by the wrong table.'),
        bi('Русская буква в UTF-8 занимает два байта, и программа, читающая по Windows-1251, показывает вместо неё два чужих знака.', 'A Russian letter takes two bytes in UTF-8, and a program reading by Windows-1251 shows two foreign characters in its place.'),
        bi('Избежать этого помогает единая кодировка UTF-8 для всех текстов или явное указание кодировки вместе с файлом.', 'What helps is a single encoding, UTF-8, for all texts, or stating the encoding explicitly along with the file.'),
      ],
    },
  ],
};

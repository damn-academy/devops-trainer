// The final lesson of module 3 (csintro.m03.final): a short recap and the
// module quiz of six items (plan, module 3): UTF-8 bytes of «ё», a float
// comparison bug, the parts of an IEEE 754 number, Huffman, Hamming and an
// image size.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options, predict, quiz, text } from '../shared';
import { both } from '../sources';
import { SRC } from './sources';

export const FINAL_QUIZ: QuizItem[] = [
  predict('csintro.m03.f-yo', bi('Что напечатает эта программа? У буквы `ё` кодовая точка U+0451.', 'What will this program print? The letter `ё` has the code point U+0451.'), "print('ё'.encode('utf-8'))\n", {
    options: options("b'\\xd1\\x91'",
      ["b'\\xb8'", bi('Одним байтом B8 букву `ё` записывает Windows-1251, а в UTF-8 номер 0x451 больше 127 и меньше 2048, поэтому нужны два байта.', 'The single byte B8 is how Windows-1251 writes `ё`, while in UTF-8 the number 0x451 is above 127 and below 2048, so two bytes are needed.')],
      ["b'\\x04\\x51'", bi('Байты 04 51 — это сама кодовая точка, разрезанная на два байта, а UTF-8 добавляет к ней маркеры: первый байт начинается с 110, а второй начинается с 10.', 'These bytes are the code point itself cut into two bytes, while UTF-8 adds markers: the first byte starts with 110, the second with 10.')]),
    concepts: ['csintro.utf8'],
    key: true,
  }),
  {
    id: 'csintro.m03.f-float-bug',
    kind: 'bugfind',
    concepts: ['csintro.rounding-error', 'csintro.float-ieee754'],
    prompt: bi('Программа проверяет, что две коробки весом 0,1 и 0,2 тонны нагружают полку ровно на 0,3 тонны, и печатает `False`. В какой строке ошибка?', 'The program checks that two boxes of 0.1 and 0.2 tonnes load a shelf with exactly 0.3 tonnes, and prints `False`. Which line has the mistake?'),
    code: 'box_a = 0.1\nbox_b = 0.2\nshelf = 0.3\nprint(box_a + box_b == shelf)\n',
    lang: 'python',
    bug: [4],
    why: {
      1: bi('Число 0,1 хранится неточно, но так хранится любое такое число, и записать его иначе нельзя. Ошибка в том, как числа сравнивают.', 'The number 0.1 is stored inexactly, but so is any such number, and it cannot be written otherwise. The mistake is in how the numbers are compared.'),
      2: bi('Число 0,2, как и 0,1, хранится неточно, и этой неточности не избежать.', 'The same goes for 0.2 as for 0.1: the inexact storage cannot be avoided.'),
      3: bi('Строка верна: вес полки записан правильно.', 'The line is fine: the shelf’s weight is written correctly.'),
      4: bi('Здесь дробные числа сравнивают знаком `==`. У суммы 0,1 + 0,2 своя ошибка округления, и она отличается от 0,3 в последнем бите. Сравнивать нужно функцией `math.isclose(box_a + box_b, shelf)`.', 'Here fractions are compared with `==`. The sum 0.1 + 0.2 has its own rounding error and differs from 0.3 in the last bit. It should be `math.isclose(box_a + box_b, shelf)`.'),
    },
  },
  {
    id: 'csintro.m03.f-ieee-label',
    kind: 'label',
    concepts: ['csintro.float-ieee754'],
    prompt: bi('Подпишите три части числа в формате binary32: 1 бит, потом 8 бит, потом 23 бита.', 'Label the three parts of a number in the binary32 format: 1 bit, then 8 bits, then 23 bits.'),
    diagram: {
      width: 600,
      height: 120,
      slots: [
        { id: 's1', x: 10, y: 34, w: 60, h: 52, answer: 'sign', family: 'gauge' },
        { id: 's2', x: 80, y: 34, w: 170, h: 52, answer: 'exp', family: 'kernel' },
        { id: 's3', x: 260, y: 34, w: 330, h: 52, answer: 'frac', family: 'process' },
      ],
    },
    labels: [
      { id: 'sign', text: bi('знак: 0 — плюс, 1 — минус', 'sign: 0 is plus, 1 is minus') },
      { id: 'exp', text: bi('порядок: куда поставить двоичную точку', 'exponent: where to put the binary point') },
      { id: 'frac', text: bi('мантисса: двоичные цифры числа', 'significand: the binary digits of the number') },
      { id: 'error', text: bi('ошибка округления', 'the rounding error'), why: bi('Ошибка округления нигде не хранится: это разница между вашим числом и тем, что записано в 32 битах.', 'The rounding error is not stored anywhere: it is the difference between your number and what is written in the 32 bits.') },
    ],
  },
  mcq('csintro.m03.f-huffman', bi('В тексте 16 букв: буква `a` встречается 8 раз, `b` встречается 4 раза, `c` встречается 2 раза, а `d` и `e` встречаются по одному разу. Сколько битов займёт текст в коде Хаффмана?', 'A text has 16 letters: `a` occurs 8 times, `b` 4 times, `c` twice, `d` and `e` once each. How many bits will the text take in a Huffman code?'),
    options('30',
      ['48', bi('48 бит дал бы код, где у всех пяти букв по три бита. Код Хаффмана отводит букве `a` один бит, букве `b` два бита, букве `c` три бита, а буквам `d` и `e` по четыре бита: 8 + 8 + 6 + 4 + 4 = 30.', '48 bits would come from a code with three bits for each of the five letters. The Huffman code gives `a` one bit, `b` two, `c` three and `d` and `e` four each: 8 + 8 + 6 + 4 + 4 = 30.')],
      ['128', bi('128 бит занимают 16 букв по восемь бит в ASCII, то есть текст без всякого сжатия.', '128 bits is 16 letters of eight bits in ASCII, with no compression at all.')]),
    { concepts: ['csintro.huffman-code'] }),
  mcq('csintro.m03.f-hamming', bi('Получатель кода Хэмминга (7,4) принял слово `p1 p2 d1 p3 d2 d3 d4` = `0110001`. Проверки показывают нечётное число единиц в кругах p2 и p3. Какие четыре бита данных отправлял отправитель?', 'The receiver of the Hamming (7,4) code got the word `p1 p2 d1 p3 d2 d3 d4` = `0110001`. The checks show odd counts in circles p2 and p3. Which four data bits did the sender send?'),
    options('1011',
      ['1001', bi('Такие биты данных стоят в принятом слове, если их не исправлять. Круги p2 и p3 указывают на позицию 2 + 4 = 6, то есть на d3, и его нужно перевернуть.', 'These are the data of the received word as they are. Circles p2 and p3 point to position 2 + 4 = 6, that is d3, and it has to be flipped.')],
      ['0001', bi('В этом ответе перевёрнут не тот бит: позиция 6 соответствует биту d3, а не d1.', 'This answer flips the wrong bit: position 6 is d3, not d1.')]),
    { concepts: ['csintro.hamming-code'], key: true }),
  mcq('csintro.m03.f-image', bi('Сколько байтов займёт без сжатия картинка 200 на 100 пикселей, если на каждый канал RGB отведено по одному байту?', 'How many bytes will a picture of 200 by 100 pixels take without compression if each RGB channel gets one byte?'),
    options('60000',
      ['20000', bi('20 000 — это число пикселей, а у каждого пикселя три канала, по байту на каждый.', 'That is the number of pixels. Each pixel has three channels, one byte each.')],
      ['480000', bi('480 000 — это число битов, а спрашивают байты: 60 000 × 8 = 480 000.', 'That is the number of bits, but the question asks for bytes: 60,000 × 8 = 480,000.')]),
    { concepts: ['csintro.image-size', 'csintro.rgb'] }),
];

export const FINAL: Lesson = {
  id: 'csintro.m03.final',
  block: 'csintro',
  title: bi('Итог модуля 3', 'Module 3 summary'),
  summary: bi(
    'Итог модуля напоминает, что общего у букв, пикселей, звуков и дробных чисел, и предлагает шесть вопросов по всему модулю.',
    'The summary recalls what letters, pixels, sounds and fractions have in common and offers six questions on the whole module.'),
  introduces: [],
  uses: ['csintro.encoding', 'csintro.utf8', 'csintro.float-ieee754', 'csintro.rounding-error', 'csintro.huffman-code', 'csintro.hamming-code', 'csintro.image-size', 'csintro.rgb', 'csintro.information-entropy'],
  tier: 'core',
  minutes: 15,
  sources: both(SRC.utf8History, SRC.pyFloat, SRC.huffman1952, SRC.hamming1950, SRC.shannon1948),
  sections: [
    text('recap',
      'В архиве Брегенца случились три беды, и у всех одно объяснение: компьютер хранит только биты, а смысл им придаёт договорённость. Буква становится кодовой точкой Unicode, а кодовая точка превращается в байты UTF-8, и прочитанные по чужой таблице байты дают «кракозябры». Картинка становится сеткой пикселей по три байта, а звук становится рядом отсчётов, и их размер легко посчитать умножением. Дробное число записывается знаком, порядком и мантиссой, поэтому почти всегда хранится с ошибкой округления, и сравнивать такие числа знаком `==` нельзя. Сжатие пользуется повторами и неравными частотами, а его предел задаёт энтропия. Лишние проверочные биты позволяют заметить ошибку, а код Хэмминга позволяет ещё и найти и исправить её.',
      'Three troubles befell the Bregenz archive, and they all have one explanation: a computer keeps only bits, and an agreement gives them their meaning. A letter becomes a Unicode code point, and a code point becomes UTF-8 bytes, and bytes read by someone else’s table give gibberish. A picture becomes a grid of pixels of three bytes each, a sound a row of samples, and their size is easy to compute by multiplication. A fraction is written as a sign, an exponent and a significand, so it is almost always stored with a rounding error, and such numbers must not be compared with `==`. Compression uses repeats and unequal frequencies, and entropy sets its limit. Extra check bits make it possible to notice an error, and the Hamming code also makes it possible to find and fix it.'),
    text('next',
      'В следующем модуле мы спустимся ещё на уровень ниже и посмотрим, как из простых логических операций над битами получается машина, которая складывает числа.',
      'In the next module we go one level lower and see how a machine that adds numbers is built out of simple logical operations on bits.'),
    quiz('final-quiz', FINAL_QUIZ.map((q) => q.id), bi('Итоговый тест модуля', 'Module quiz')),
  ],
};

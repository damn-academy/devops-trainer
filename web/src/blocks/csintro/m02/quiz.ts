// Quiz items of module 2 «Биты и числа»: the questions inside the lessons,
// the final quiz, the quiz tasks of the module exam and the level check.

import { bi, type Bi } from '../../../core/i18n';
import type { MatchItem, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, predict } from '../shared';

const id = (s: string) => `csintro.m02.${s}`;
const ask = bi('Что напечатает эта программа?', 'What will this program print?');
const why = (ru: string, en: string): Bi => bi(ru, en);

// ── 2.1 ──

export const Q21: QuizItem[] = [
  mcq(id('bits-26'), bi('Сколько битов нужно, чтобы у каждой из 26 букв латинского алфавита был свой код?', 'How many bits are needed so that each of the 26 letters of the Latin alphabet has its own code?'),
    options(['5', why('Четыре бита дают 16 комбинаций, этого мало, а пять дают 32, и 26 букв помещаются.', 'Four bits give 16 combinations, which is too few, and five give 32, so 26 letters fit.')],
      ['26', why('Если отвести каждой букве свой бит, битов уйдёт слишком много: биты кодируют комбинации, а не отдельные буквы.', 'Giving each letter a bit of its own uses far too many bits: bits encode combinations, not separate letters.')],
      ['4', why('Четыре бита дают только 2⁴ = 16 комбинаций, и десяти буквам из 26 кода не хватит.', 'Four bits give only 2⁴ = 16 combinations, and ten of the 26 letters would get no code.')],
      ['13', why('Делить пополам здесь нечего: каждый бит удваивает число комбинаций, поэтому считают степени двойки.', 'There is nothing to halve here: each bit doubles the number of combinations, so you count powers of two.')]),
    { concepts: ['csintro.bit'] }),
  mcq(id('bits-1000'), bi('На складе 1 000 разных товаров. Сколько битов нужно на номер товара?', 'A warehouse has 1,000 different goods. How many bits does the number of a good need?'),
    options(['10', why('2⁹ = 512 мало, а 2¹⁰ = 1 024 хватает на все 1 000 товаров.', '2⁹ = 512 is too few, and 2¹⁰ = 1,024 is enough for all 1,000 goods.')],
      ['9', why('Девять битов дают 512 номеров, и почти половине товаров номера не хватит.', 'Nine bits give 512 numbers, and almost half of the goods would get none.')],
      ['1000', why('Тысяча битов дала бы невообразимо много комбинаций: каждый бит удваивает их число.', 'A thousand bits would give an unimaginable number of combinations: each bit doubles their number.')],
      ['3', why('Три десятичные цифры записывают 1 000 номеров, но двоичный разряд различает только два состояния, поэтому битов нужно больше.', 'Three decimal digits write 1,000 numbers, but a binary place tells only two states apart, so more bits are needed.')]),
    { concepts: ['csintro.bit'] }),
  mcq(id('byte-values'), bi('Сколько разных значений может хранить один байт?', 'How many different values can one byte hold?'),
    options(['256', why('Байт — восемь битов, а восемь ламп дают 2⁸ = 256 комбинаций.', 'A byte is eight bits, and eight lamps give 2⁸ = 256 combinations.')],
      ['8', why('Восемь — это число битов в байте, а не число его значений.', 'Eight is the number of bits in a byte, not the number of its values.')],
      ['255', why('255 — наибольшее значение, если начинать с нуля, а всего значений на одно больше.', '255 is the largest value when counting from zero, and there is one more value in all.')],
      ['16', why('16 комбинаций дают четыре бита, то есть половина байта, а в байте восемь битов.', 'Sixteen combinations come from four bits, which is half a byte, and a byte has eight bits.')]),
    { concepts: ['csintro.byte'] }),
];

// ── 2.2 ──

export const Q22: QuizItem[] = [
  predict(id('bin-45'), bi('Запись `0b101101` — это двоичное число в программе на Python. Что напечатает программа? Посчитайте сами по весам разрядов и впишите число.', 'The notation `0b101101` is a binary number in a Python program. What will the program print? Work it out yourself from the weights of the places and type the number.'), 'print(0b101101)\n', { concepts: ['csintro.binary', 'csintro.positional-notation'], explain: bi('Цифры 1 стоят в разрядах весов 32, 8, 4 и 1: 32 + 8 + 4 + 1 = 45.', 'The digits 1 stand in the places of weights 32, 8, 4 and 1: 32 + 8 + 4 + 1 = 45.') }),
  mcq(id('dec-37'), bi('Как записать число 37 в двоичной записи?', 'How is the number 37 written in binary?'),
    options(['100101', why('37 = 32 + 4 + 1, поэтому единицы стоят в разрядах весов 32, 4 и 1.', '37 = 32 + 4 + 1, so the ones stand in the places of weights 32, 4 and 1.')],
      ['101001', why('Это 32 + 8 + 1 = 41: цифры записаны в обратном порядке. Остатки от деления на два дают цифры от младшей к старшей, и их читают снизу вверх.', 'That is 32 + 8 + 1 = 41: the digits are in reverse order. The remainders of division by two give the digits from the lowest to the highest, and they are read from the bottom up.')],
      ['110111', why('Это 55. Похоже, здесь записаны десятичные цифры 3 и 7 по отдельности.', 'That is 55. It looks as if the decimal digits 3 and 7 were written separately.')],
      ['10011', why('Это 19, примерно половина 37: пропал младший разряд.', 'That is 19, about half of 37: the lowest place has been lost.')]),
    { concepts: ['csintro.binary'] }),
  mcq(id('range-6'), bi('Какие числа без знака помещаются в шесть битов?', 'Which numbers without a sign fit into six bits?'),
    options([bi('От 0 до 63', 'From 0 to 63'), why('Шесть битов дают 2⁶ = 64 комбинации, а если начинать с нуля, последнее число 63.', 'Six bits give 2⁶ = 64 combinations, and starting from zero the last number is 63.')],
      [bi('От 0 до 64', 'From 0 to 64'), why('Это 65 чисел, а комбинаций у шести битов только 64.', 'That is 65 numbers, and six bits have only 64 combinations.')],
      [bi('От 1 до 64', 'From 1 to 64'), why('Комбинация из одних нулей тоже обозначает число, а это число — ноль, поэтому диапазон начинается с 0.', 'The combination of all zeros is a number too, zero, so the range starts at 0.')],
      [bi('От 0 до 111111', 'From 0 to 111111'), why('111111 — это запись наибольшего числа в двоичной системе, а в десятичной это 63.', '111111 is how the largest number is written in binary, and in decimal it is 63.')]),
    { concepts: ['csintro.unsigned-range'] }),
];

// ── 2.3 ──

export const Q23: QuizItem[] = [
  predict(id('hex-200'), ask, 'print(hex(200))\n', {
    options: options('0xc8', ['0x200', why('`hex` переводит число, а не дописывает приставку к его десятичной записи: 200 = 12 · 16 + 8.', '`hex` converts the number rather than adding a prefix to its decimal form: 200 = 12 · 16 + 8.')], ['0x8c', why('Цифры переставлены: старшая цифра показывает, сколько раз 16 помещается в 200; это 12, то есть буква c.', 'The digits are swapped: the high digit is how many times 16 goes into 200, which is 12, the letter c.')], ['0b11001000', why('Это двоичная запись 200, её печатает `bin`, а не `hex`.', 'That is the binary form of 200, which `bin` prints, not `hex`.')]),
    concepts: ['csintro.hexadecimal'],
  }),
  mcq(id('color-green'), bi('Цвет записан как `#FF8000`. Какова яркость зелёного канала от 0 до 255?', 'A colour is written as `#FF8000`. What is the brightness of the green channel from 0 to 255?'),
    options(['128', why('Вторая пара цифр, 80, хранит яркость зелёного канала: 8 · 16 + 0 = 128.', 'The second pair of digits, 80, holds the brightness of the green channel: 8 · 16 + 0 = 128.')],
      ['80', why('80 — шестнадцатеричная запись, её ещё нужно перевести: 8 · 16 = 128.', '80 is a hexadecimal notation that still has to be converted: 8 · 16 = 128.')],
      ['255', why('255, то есть FF, — это яркость красного канала, который записан первой парой цифр.', '255, that is FF, is the brightness of the red channel, which is written as the first pair of digits.')],
      ['0', why('Последняя пара цифр, 00, хранит яркость синего канала, а не зелёного.', 'The last pair of digits, 00, holds the brightness of the blue channel, not the green one.')]),
    { concepts: ['csintro.hexadecimal', 'csintro.byte'] }),
  {
    id: id('hex-nibble'),
    kind: 'match',
    prompt: bi('Каждая шестнадцатеричная цифра — это четыре бита. Сопоставьте цифры с их битами.', 'Each hexadecimal digit is four bits. Match the digits with their bits.'),
    pairs: [
      { id: 'a', left: 'A', right: '1010' },
      { id: 'f', left: 'F', right: '1111' },
      { id: 's', left: '7', right: '0111' },
      { id: 'c', left: 'C', right: '1100' },
    ],
    concepts: ['csintro.hexadecimal'],
  } satisfies MatchItem,
];

// ── 2.4 ──

export const Q24: QuizItem[] = [
  mcq(id('which-overflows'), bi('Какое сложение восьмибитных чисел без знака вызовет переполнение?', 'Which addition of eight-bit numbers without a sign causes an overflow?'),
    options(['130 + 126', why('Сумма 256 на единицу больше 255, наибольшего числа из восьми битов.', 'The sum 256 is one more than 255, the largest number of eight bits.')],
      ['127 + 128', why('Сумма 255 ещё помещается: это восемь единиц.', 'The sum 255 still fits: it is eight ones.')],
      ['200 + 50', why('250 меньше 256, переноса из старшего разряда нет.', '250 is less than 256, so there is no carry out of the highest place.')],
      ['100 + 100', why('Сумма 200 помещается в восемь битов с запасом.', 'The sum 200 fits into eight bits with room to spare.')]),
    { concepts: ['csintro.overflow'] }),
  predict(id('wrap-260'), bi('Восемь ламп хранят остаток от деления суммы на 256. Что напечатает программа?', 'Eight lamps hold the remainder of the sum divided by 256. What will the program print?'), 'print((250 + 10) % 256)\n', {
    options: options('4', ['260', why('260 не помещается в восемь битов: перенос из старшего разряда пропал, и осталось 260 − 256.', '260 does not fit into eight bits: the carry out of the highest place is lost, and 260 − 256 is left.')], ['255', why('Ряд ламп не останавливается на наибольшем числе: он идёт по кругу и начинает с нуля.', 'The row of lamps does not stop at the largest number: it goes round and starts again from zero.')], ['0', why('Ноль получился бы только для суммы, равной 256.', 'Zero would come only from a sum of exactly 256.')]),
    concepts: ['csintro.overflow', 'csintro.binary-addition'],
  }),
  mcq(id('carry-place'), bi('Складываются биты 1 и 1 и перенос 1 из младшего разряда. Что получится в этом разряде?', 'The bits 1 and 1 and a carry of 1 from the lower place are added. What do you get in this place?'),
    options([bi('Бит суммы 1 и перенос 1', 'Sum bit 1 and carry 1'), why('1 + 1 + 1 = 3, двоичное 11: младшая единица остаётся в разряде, а старшая уходит переносом в следующий разряд.', '1 + 1 + 1 = 3, binary 11: the low one stays in the place, and the high one goes on as a carry into the next place.')],
      [bi('Бит суммы 0 и перенос 1', 'Sum bit 0 and carry 1'), why('Такой ответ получился бы для 1 + 1 без переноса, но перенос из младшего разряда тоже складывается.', 'That would be the answer for 1 + 1 without a carry, but the carry from the lower place is added too.')],
      [bi('Бит суммы 3', 'Sum bit 3'), why('В двоичном разряде может стоять только 0 или 1.', 'A binary place can hold only 0 or 1.')],
      [bi('Бит суммы 1 без переноса', 'Sum bit 1 with no carry'), why('Сумма трёх единиц больше единицы, и избыток уходит переносом в следующий разряд.', 'The sum of three ones is more than one, and the excess goes on as a carry into the next place.')]),
    { concepts: ['csintro.carry'] }),
];

// ── 2.5 ──

export const Q25: QuizItem[] = [
  mcq(id('minus-one'), bi('Как записать −1 восемью битами в дополнительном коде?', 'How is −1 written in eight bits of two’s complement?'),
    options(['11111111', why('Инвертируем 00000001 и получаем 11111110, прибавляем единицу: 11111111. Прибавьте к нему 1, и все разряды обнулятся, как и должно быть для −1 + 1.', 'Invert 00000001 to get 11111110, then add one: 11111111. Add 1 to it, and every place becomes zero, as −1 + 1 should.')],
      ['10000001', why('Так записывают −1 в коде «знак и величина», где первый бит — только знак. У такой записи два нуля, и складывать её приходится особыми правилами.', 'This is −1 in sign-and-magnitude, where the first bit is only a sign. That notation has two zeros, and adding needs special rules.')],
      ['11111110', why('Здесь биты только инвертированы, и не хватает второго шага, прибавления единицы, а сам код 11111110 означает −2.', 'Here the bits are only inverted, and the second step, adding one, is missing; the code 11111110 itself means −2.')],
      ['00000001', why('Код 00000001 означает +1, а не −1.', 'The code 00000001 means +1, not −1.')]),
    { concepts: ['csintro.twos-complement'] }),
  mcq(id('read-251'), bi('Восемь битов в дополнительном коде: `11111011`. Какое это число?', 'Eight bits in two’s complement: `11111011`. Which number is it?'),
    options(['−5', why('Старший бит 1, значит число отрицательное: 251 − 256 = −5. Можно посчитать и по-другому: после инверсии получится 00000100 = 4, после прибавления единицы получится 5, и остаётся поставить минус.', 'The highest bit is 1, so the number is negative: 251 − 256 = −5. Another way: inverting gives 00000100 = 4, adding one gives 5, and then you put a minus.')],
      ['251', why('Число 251 получится, если прочитать те же биты как число без знака.', 'You get 251 if you read the same bits as a number without a sign.')],
      ['−123', why('Так читают биты в коде «знак и величина»: минус и 1111011 = 123.', 'This is how the bits read in sign-and-magnitude: a minus and 1111011 = 123.')],
      ['−4', why('Число −4 получилось, потому что после инвертирования не прибавили единицу.', 'You get −4 if you forget to add one after the inversion.')]),
    { concepts: ['csintro.twos-complement'] }),
  mcq(id('why-twos'), bi('Почему компьютеры хранят отрицательные числа в дополнительном коде, а не ставят бит знака перед величиной?', 'Why do computers keep negative numbers in two’s complement rather than putting a sign bit before the magnitude?'),
    options([bi('Сложение отрицательных и положительных чисел идёт той же схемой, что и без знака, и ноль один', 'Adding negative and positive numbers uses the same circuit as without a sign, and there is one zero'), why('Вычитание превращается в прибавление дополнения, поэтому отдельная схема для него не нужна.', 'Subtraction becomes adding the complement, so it needs no circuit of its own.')],
      [bi('Так в байт помещается больше положительных чисел', 'More positive numbers fit into a byte that way'), why('Положительных чисел как раз меньше, чем у чтения без знака: до 127 вместо 255.', 'There are actually fewer positive numbers than without a sign: up to 127 instead of 255.')],
      [bi('Так отрицательные числа занимают меньше битов', 'Negative numbers take fewer bits that way'), why('Все числа занимают одинаковое число битов, в этом и смысл ряда ламп фиксированной длины.', 'All numbers take the same number of bits; that is the point of a row of lamps of fixed length.')],
      [bi('Бит знака нельзя сделать из лампы', 'A sign bit cannot be made of a lamp'), why('Бит знака — такая же лампа, как остальные, а записи различаются тем, насколько удобно с ними считать.', 'A sign bit is a lamp like any other; the two notations differ in how convenient they are to compute with.')]),
    { concepts: ['csintro.twos-complement'] }),
];

// ── 2.6 ──

export const Q26: QuizItem[] = [
  predict(id('and-6-3'), ask, 'print(6 & 3)\n', {
    options: options('2', ['7', why('7 — это `6 | 3`: ИЛИ оставляет бит, если он есть хотя бы в одном числе, а И — только если в обоих.', '7 is `6 | 3`: OR keeps a bit if it is in at least one number, and AND only if it is in both.')], ['9', why('`&` не складывает числа, а сравнивает их биты: 110 и 011 совпадают только в разряде веса 2.', '`&` does not add the numbers but compares their bits: 110 and 011 share only the place of weight 2.')], ['18', why('Операция `&` не умножает числа, хотя 6 · 3 = 18: она сравнивает их биты.', 'The `&` operation does not multiply the numbers, although 6 · 3 = 18: it compares their bits.')]),
    concepts: ['csintro.bitwise-ops'],
  }),
  predict(id('shift-5'), ask, 'print(5 << 1, 5 >> 1)\n', {
    options: options('10 2', ['10 2.5', why('Сдвиг вправо отбрасывает младший бит, поэтому дроби у него не получается.', 'A right shift drops the lowest bit, so it never gives a fraction.')], ['6 4', why('Сдвиг не прибавляет и не вычитает единицу: он двигает все биты на разряд.', 'A shift does not add or subtract one: it moves all the bits by one place.')], ['50 0', why('Сдвиг на разряд в двоичной записи умножает и делит на 2, а не на 10.', 'A shift by one binary place multiplies and divides by 2, not by 10.')]),
    concepts: ['csintro.shift'],
  }),
];

// ── final quiz ──

export const FINAL: QuizItem[] = [
  predict(id('f-bin-26'), bi('Что напечатает программа? Посчитайте по весам разрядов и впишите число.', 'What will the program print? Work it out from the weights of the places and type the number.'), 'print(0b11010)\n', { concepts: ['csintro.binary'], key: true, explain: bi('16 + 8 + 2 = 26.', '16 + 8 + 2 = 26.') }),
  predict(id('f-bin-13'), ask, 'print(bin(13))\n', {
    options: options('0b1101', ['0b1011', why('Цифры записаны в обратном порядке: 1011 — это 11.', 'The digits are in reverse order: 1011 is 11.')], ['0b13', why('`bin` переводит число в двоичную запись, а в ней нет цифры 3.', '`bin` converts the number into binary, which has no digit 3.')], ['1101', why('Python ставит перед двоичной записью приставку `0b`.', 'Python puts the prefix `0b` before a binary notation.')]),
    concepts: ['csintro.binary'],
  }),
  mcq(id('f-overflow'), bi('Восьмибитный счётчик без знака показывает 250, и к нему прибавляют 9. Что он покажет?', 'An eight-bit counter without a sign shows 250, and 9 is added to it. What will it show?'),
    options(['3', why('259 не помещается в восемь битов: перенос из старшего разряда пропадает, и остаётся 259 − 256 = 3.', '259 does not fit into eight bits: the carry out of the highest place is lost, and 259 − 256 = 3 is left.')],
      ['259', why('Для 259 нужен девятый бит, а его нет.', '259 needs a ninth bit, and there is none.')],
      ['255', why('Счётчик не застревает на наибольшем числе, он идёт по кругу.', 'The counter does not get stuck at the largest number; it goes round.')],
      ['−3', why('Счётчик без знака не хранит отрицательных чисел.', 'A counter without a sign cannot hold negative numbers.')]),
    { concepts: ['csintro.overflow'], key: true }),
  mcq(id('f-twos'), bi('Четыре бита читаются в дополнительном коде. Какой из ответов неверен?', 'Four bits are read in two’s complement. Which answer is wrong?'),
    options([bi('1000 — это 8', '1000 is 8'), why('Старший бит 1 значит отрицательное число: 1000 — это −8, а +8 в четыре бита со знаком не помещается.', 'A highest bit of 1 means a negative number: 1000 is −8, and +8 does not fit into four bits with a sign.')],
      [bi('0111 — это 7', '0111 is 7'), why('Этот ответ верен: старший бит равен 0, поэтому число положительное.', 'This answer is right: the highest bit is 0, so the number is positive.')],
      [bi('1111 — это −1', '1111 is −1'), why('Этот ответ верен: 1111 + 0001 даёт 0000 с переносом за край.', 'This answer is right: 1111 + 0001 gives 0000 with a carry past the edge.')],
      [bi('0000 — единственный ноль', '0000 is the only zero'), why('Этот ответ верен: у дополнительного кода один ноль.', 'This answer is right: two’s complement has one zero.')]),
    { concepts: ['csintro.twos-complement'] }),
  {
    id: id('f-bases'),
    kind: 'match',
    prompt: bi('Сопоставьте основание с набором цифр, которые в нём используются.', 'Match each base with the set of digits it uses.'),
    pairs: [
      { id: '2', left: bi('Основание 2', 'Base 2'), right: '0 1' },
      { id: '8', left: bi('Основание 8', 'Base 8'), right: '0 1 2 3 4 5 6 7' },
      { id: '10', left: bi('Основание 10', 'Base 10'), right: '0 1 2 3 4 5 6 7 8 9' },
      { id: '16', left: bi('Основание 16', 'Base 16'), right: '0–9 A B C D E F' },
    ],
    concepts: ['csintro.positional-notation', 'csintro.hexadecimal'],
  } satisfies MatchItem,
];

// ── exam quiz tasks ──

const convQ = (k: string, n: number, wrong: [string, Bi][]) => mcq(id(`e-conv-${k}`),
  bi(`Число записано в двоичной записи: \`${n.toString(2)}\`. Как оно выглядит в десятичной и в шестнадцатеричной записи?`, `A number is written in binary: \`${n.toString(2)}\`. What does it look like in decimal and in hexadecimal?`),
  options([`${n} = 0x${n.toString(16).toUpperCase()}`, why(`Сумма весов единиц даёт ${n}, а группы по четыре бита справа налево дают шестнадцатеричные цифры.`, `The sum of the weights of the ones gives ${n}, and groups of four bits from right to left give the hexadecimal digits.`)], ...wrong),
  { concepts: ['csintro.binary', 'csintro.hexadecimal'] });

export const EXAM_CONV: QuizItem[] = [
  convQ('a', 0b10110110, [['182 = 0x6B', why('Шестнадцатеричные цифры прочитаны в обратном порядке: 1011 0110 — это B и 6, то есть B6.', 'The hexadecimal digits are read in reverse order: 1011 0110 are B and 6, that is B6.')], ['109 = 0x6D', why('Биты прочитаны справа налево.', 'The bits are read from right to left.')], ['182 = 0x1011', why('Каждая шестнадцатеричная цифра заменяет четыре бита, а не две двоичные цифры.', 'Each hexadecimal digit stands for four bits, not two binary digits.')]]),
  convQ('b', 0b1011101, [['93 = 0xD5', why('Группы по четыре бита отсчитывают справа: 101 1101 — это 5 и D, то есть 5D.', 'Groups of four bits are counted from the right: 101 1101 are 5 and D, that is 5D.')], ['186 = 0xBA', why('Это вдвое больше: в конец добавлен лишний ноль.', 'That is twice as much: an extra zero was added at the end.')], ['93 = 0x93', why('Десятичную запись нельзя переписать в шестнадцатеричную без перевода.', 'A decimal notation cannot be copied into hexadecimal without converting it.')]]),
  convQ('c', 0b11100101, [['229 = 0x5E', why('Шестнадцатеричные цифры переставлены: 1110 0101 — это E и 5.', 'The hexadecimal digits are swapped: 1110 0101 are E and 5.')], ['167 = 0xA7', why('Биты прочитаны справа налево.', 'The bits are read from right to left.')], ['229 = 0x229', why('Десятичную запись нельзя переписать в шестнадцатеричную без перевода.', 'A decimal notation cannot be copied into hexadecimal without converting it.')]]),
];

const ovfQ = (k: string, a: number, b: number) => {
  const s = a + b, r = s % 256;
  return mcq(id(`e-ovf-${k}`), bi(`В восьми битах без знака складываются ${a} и ${b}. Что покажут восемь битов суммы и будет ли переполнение?`, `${a} and ${b} are added in eight bits without a sign. What will the eight bits of the sum show, and will there be an overflow?`),
    options([bi(`${r}, переполнение есть`, `${r}, with an overflow`), why(`${s} больше 255: перенос из старшего разряда пропадает, и остаётся ${s} − 256 = ${r}.`, `${s} is larger than 255: the carry out of the highest place is lost, and ${s} − 256 = ${r} is left.`)],
      [bi(`${s}, переполнения нет`, `${s}, with no overflow`), why(`Для ${s} нужен девятый бит, а у суммы только восемь битов.`, `${s} needs a ninth bit, and the sum has only eight.`)],
      [bi('255, переполнение есть', '255, with an overflow'), why('Сумма не застревает на наибольшем числе: пропадает только перенос.', 'The sum does not get stuck at the largest number: only the carry is lost.')],
      [bi(`${r}, переполнения нет`, `${r}, with no overflow`), why(`Восемь битов покажут ${r}, но это и есть переполнение: результат не равен настоящей сумме.`, `The eight bits will show ${r}, but that is the overflow: the result is not the real sum.`)]),
    { concepts: ['csintro.overflow', 'csintro.binary-addition'], key: true });
};

export const EXAM_OVF: QuizItem[] = [ovfQ('a', 180, 90), ovfQ('b', 199, 77), ovfQ('c', 143, 150)];

const twosQ = (k: string, v: number) => {
  const code = (v + 256) % 256;
  const bits = code.toString(2).padStart(8, '0');
  const mag = (128 + -v).toString(2).padStart(8, '0');
  return mcq(id(`e-twos-${k}`), bi(`Как записать число −${-v} восемью битами в дополнительном коде?`, `How is the number −${-v} written in eight bits of two’s complement?`),
    options([bits, why(`Инвертируем код числа ${-v} и прибавляем единицу; или считаем 256 − ${-v} = ${code}.`, `Invert the code of ${-v} and add one; or compute 256 − ${-v} = ${code}.`)],
      [mag, why('Это запись «знак и величина»: старший бит знака и модуль числа. Дополнительный код так не устроен.', 'This is sign-and-magnitude: a sign bit and the magnitude of the number. Two’s complement is not built that way.')],
      [((255 - (-v)) % 256).toString(2).padStart(8, '0'), why('В этом коде биты только инвертированы, а единицу к ним не прибавили.', 'In this code the bits are only inverted, and one has not been added.')],
      [(-v).toString(2).padStart(8, '0'), why(`Это код положительного числа ${-v}.`, `This is the code of the positive number ${-v}.`)]),
    { concepts: ['csintro.twos-complement'] });
};

export const EXAM_TWOS: QuizItem[] = [twosQ('a', -6), twosQ('b', -20), twosQ('c', -100)];

export const EXAM_WHY = mcq(id('e-why-255'), bi('Восьмибитный счётчик посетителей метеостанции после 255 показал 0. Почему?', 'An eight-bit visitor counter at the weather station showed 0 after 255. Why?'),
  options([bi('256 требует девятого бита: перенос прошёл через все восемь разрядов и ушёл за край, а в разрядах остались нули', '256 needs a ninth bit: the carry ran through all eight places and went past the edge, leaving zeros in the places'), why('255 — это восемь единиц, и прибавление единицы обнуляет их все, передавая перенос дальше, пока он не выйдет за край.', '255 is eight ones, and adding one turns them all to zero, passing the carry on until it leaves the row.')],
    [bi('Счётчик сломался и сбросился', 'The counter broke and reset itself'), why('Счётчик сработал по правилам сложения, но для результата не хватило битов.', 'The counter worked by the rules of addition, but there were not enough bits for the result.')],
    [bi('После 255 начинаются отрицательные числа', 'Negative numbers begin after 255'), why('Так ведёт себя дополнительный код после 127. Счётчик без знака после 255 возвращается к нулю.', 'That is what two’s complement does after 127. A counter without a sign goes back to zero after 255.')],
    [bi('Байт хранит только числа до 255, и 256 округлилось до 0', 'A byte holds numbers only up to 255, so 256 was rounded to 0'), why('Ничего не округлялось: пропал перенос, который стоил 256.', 'Nothing was rounded: the carry, worth 256, was lost.')]),
  { concepts: ['csintro.overflow', 'csintro.unsigned-range'] });

export const M02_QUIZ_ITEMS: QuizItem[] = [...Q21, ...Q22, ...Q23, ...Q24, ...Q25, ...Q26, ...FINAL];
export const M02_EXAM_QUIZ: QuizItem[] = [...EXAM_CONV, ...EXAM_OVF, ...EXAM_TWOS, EXAM_WHY];

// ── the level check of module 2 ──

export const M02_PLACEMENT: PlacementTask[] = [
  { id: id('pl-overflow'), kind: 'quiz', level: 'intermediate', key: true, concepts: ['csintro.overflow', 'csintro.binary-addition'], item: { ...ovfQ('pl', 160, 120), id: id('pl-overflow-q'), key: true } },
  { id: id('pl-bin'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.binary'], item: { ...Q22[1], id: id('pl-dec-37') } },
  { id: id('pl-twos'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.twos-complement'], item: { ...Q25[1], id: id('pl-read-251') } },
  { id: id('pl-hex'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.hexadecimal'], item: { ...Q23[1], id: id('pl-color-green') } },
];

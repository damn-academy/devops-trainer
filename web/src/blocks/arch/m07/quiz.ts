// Questions of module 7: the exercises and exit questions of the lessons and
// the module quiz (plan §6, module 7): conversions with new values, the flags
// after an addition, a wrongly wired carry in a ripple adder, 0.1 + 0.2, and
// the delay of an adder. Every answer that depends on arithmetic is computed
// by the module test from arith.ts, so a figure in a prompt cannot drift from
// what the hardware does.

import { bi } from '../../../core/i18n';
import type { BugfindItem, MathItem, QuizItem } from '../../../core/types';
import { calc, mcq, options } from '../m02/kit';
import { addF32 } from './arith';

const exact = (item: MathItem): MathItem => ({ ...item, spec: { ...item.spec!, tol: undefined, exact: true } as MathItem['spec'] });

// ── lesson 1 ──

export const BIN_DEC = exact(calc(
  'arch.m07.q.bin-dec',
  bi('Счётчик показывает двоичное число 1011 0110. Чему оно равно в десятичной записи?', 'A counter shows the binary number 1011 0110. What is it in decimal?'),
  182,
  {
    hints: [bi('Подпишите над разрядами веса справа налево: 1, 2, 4, 8, 16, 32, 64, 128.', 'Write the weights over the digits from right to left: 1, 2, 4, 8, 16, 32, 64, 128.'), bi('Сложите веса тех разрядов, где стоит 1: 128 + 32 + 16 + 4 + 2.', 'Add the weights of the places that hold a 1: 128 + 32 + 16 + 4 + 2.')],
    mistakes: [{ answer: 109, why: bi('Так получится, если читать разряды слева направо, как будто младший разряд стоит слева. Младший разряд, с весом 1, всегда справа.', 'This is what you get by reading the digits from left to right, as if the lowest place were on the left. The lowest place, of weight 1, is always on the right.') }],
    explain: bi('1011 0110 = 128 + 32 + 16 + 4 + 2 = 182.', '1011 0110 = 128 + 32 + 16 + 4 + 2 = 182.'),
    concepts: ['arch.positional-binary'],
  },
));

export const HEX_BIN: MathItem = {
  id: 'arch.m07.q.hex-bin',
  kind: 'math',
  prompt: bi('Запишите число 0x3C двоичными цифрами.', 'Write the number 0x3C in binary digits.'),
  spec: {
    type: 'number',
    value: '111100',
    binary: true,
    hints: [bi('Каждая шестнадцатеричная цифра заменяется четырьмя двоичными: 3 = 0011, C = 12 = 1100.', 'Each hexadecimal digit becomes four binary ones: 3 = 0011, C = 12 = 1100.')],
  },
  explain: bi('3 = 0011 и C = 1100, поэтому 0x3C = 0011 1100; ведущие нули можно не писать.', '3 = 0011 and C = 1100, so 0x3C = 0011 1100; the leading zeros may be left out.'),
  concepts: ['arch.hex'],
};

export const WIDTH16 = mcq(
  'arch.m07.q.width16',
  bi('Сколько разных чисел помещается в слово из 16 разрядов?', 'How many different numbers fit in a word of 16 bits?'),
  options(
    [bi('65 536', '65,536'), bi('Каждый разряд удваивает число сочетаний: 2¹⁶ = 65 536, от 0 до 65 535.', 'Each bit doubles the number of combinations: 2¹⁶ = 65,536, from 0 to 65,535.')],
    [bi('65 535', '65,535'), bi('Это самое большое число без знака. Чисел на одно больше, потому что ноль тоже число.', 'This is the largest unsigned number. There is one more number, because zero is a number too.')],
    [bi('256', '256'), bi('Столько помещается в 8 разрядов. Восемь лишних разрядов умножают это число ещё на 256.', 'This is what fits in 8 bits. Eight more bits multiply it by another 256.')],
    [bi('32', '32'), bi('Разряды не складываются по два: каждый следующий разряд удваивает число сочетаний.', 'Bits do not add two at a time: each next bit doubles the number of combinations.')],
  ),
  { concepts: ['arch.word-width', 'arch.positional-binary'], slot: 1 },
);

// ── lesson 2 ──

export const FLAGS_8 = mcq(
  'arch.m07.q.flags-8',
  bi('Восьмиразрядный сумматор складывает 0x70 и 0x20. Какие флаги поднимутся?', 'An 8-bit adder adds 0x70 and 0x20. Which flags will rise?'),
  options(
    [bi('V и N, но не C', 'V and N, but not C'), bi('0x70 + 0x20 = 0x90 = 1001 0000. Без знака это 144, и перенос не нужен, поэтому C = 0. Со знаком 112 + 32 = 144 не помещается в диапазон до 127: старший разряд стал 1, поэтому N = 1 и V = 1.', '0x70 + 0x20 = 0x90 = 1001 0000. Unsigned this is 144, and no carry is needed, so C = 0. Signed, 112 + 32 = 144 does not fit in the range up to 127: the top bit has become 1, so N = 1 and V = 1.')],
    [bi('Только C', 'Only C'), bi('Перенос из старшего разряда появился бы, только если бы сумма превысила 255, а здесь она 144.', 'A carry out of the top bit would appear only if the sum exceeded 255, and here it is 144.')],
    [bi('C и V', 'C and V'), bi('Флаг V верен, но C = 0: сумма без знака 144 помещается в байт.', 'Flag V is right, but C = 0: the unsigned sum 144 fits in a byte.')],
    [bi('Никакие', 'None'), bi('Результат 0x90 имеет единицу в старшем разряде, а оба слагаемых положительны, так что стрелка перешла красный шов.', 'The result 0x90 has a 1 in the top bit while both addends are positive, so the pointer has crossed the red seam.')],
  ),
  { concepts: ['arch.flags', 'arch.twos-complement', 'arch.unsigned-overflow'], slot: 2 },
);

export const NEG5 = mcq(
  'arch.m07.q.neg5',
  bi('Как записано число −5 в восьми разрядах дополнительного кода?', 'How is the number −5 written in eight bits of two’s complement?'),
  options(
    [bi('1111 1011, то есть 0xFB', '1111 1011, that is 0xFB'), bi('256 − 5 = 251 = 0xFB. Тот же ответ даёт правило «переверни все разряды 5 и прибавь 1»: 0000 0101 → 1111 1010 → 1111 1011.', '256 − 5 = 251 = 0xFB. The rule “flip every bit of 5 and add 1” gives the same: 0000 0101 → 1111 1010 → 1111 1011.')],
    [bi('1000 0101', '1000 0101'), bi('Так выглядела бы запись «знак и модуль». В дополнительном коде старший разряд весит −128, и 1000 0101 = −128 + 5 = −123.', 'This would be sign-and-magnitude. In two’s complement the top bit weighs −128, and 1000 0101 = −128 + 5 = −123.')],
    [bi('1111 1010', '1111 1010'), bi('Это только перевёрнутые разряды 5, и они дают −6. Надо прибавить ещё единицу.', 'These are only the flipped bits of 5, and they give −6. One more must be added.')],
  ),
  { concepts: ['arch.twos-complement'], slot: 0 },
);

export const STORE16 = mcq(
  'arch.m07.q.store16',
  bi('Счётчик склада перевели с одного байта со знаком на 16 разрядов со знаком. Какой самый большой остаток он теперь покажет правильно?', 'The warehouse counter is moved from one signed byte to 16 signed bits. What is the largest stock it will now show correctly?'),
  options(
    [bi('32 767', '32,767'), bi('У 16 разрядов со знаком старший разряд отдан под знак, поэтому положительные числа идут до 2¹⁵ − 1 = 32 767.', 'In 16 signed bits the top bit goes to the sign, so the positive numbers run up to 2¹⁵ − 1 = 32,767.')],
    [bi('65 535', '65,535'), bi('Это предел чисел без знака. Со знаком половина слов уходит на отрицательные числа.', 'This is the limit of unsigned numbers. With a sign, half of the words go to negative numbers.')],
    [bi('Сколько угодно: переполнение исчезло', 'Any: the overflow is gone'), bi('Шов на колесе никуда не исчез, он лишь отодвинулся: 32 767 + 1 снова даст −32 768.', 'The seam on the wheel has not gone anywhere, it has only moved: 32,767 + 1 again gives −32,768.')],
  ),
  { concepts: ['arch.word-width', 'arch.twos-complement'], slot: 1 },
);

// ── lesson 3 ──

export const CARRY_BUG: BugfindItem = {
  id: 'arch.m07.q.carry-bug',
  kind: 'bugfind',
  prompt: bi('Этот четырёхразрядный сумматор из полных сумматоров складывает 3 + 1 и выдаёт 0, хотя должен выдать 4. Нажмите на строку с ошибкой.', 'This 4-bit adder of full adders adds 3 + 1 and outputs 0, although it should output 4. Tap the line with the mistake.'),
  code: bi(
    's0, c1 = FA(a0, b0, cin)\ns1, c2 = FA(a1, b1, c1)\ns2, c3 = FA(a2, b2, cin)\ns3, cout = FA(a3, b3, c3)',
    's0, c1 = FA(a0, b0, cin)\ns1, c2 = FA(a1, b1, c1)\ns2, c3 = FA(a2, b2, cin)\ns3, cout = FA(a3, b3, c3)',
  ),
  bug: [3],
  why: {
    1: bi('Младший разряд получает внешний перенос cin, так и должно быть.', 'The lowest place gets the outer carry cin, as it should.'),
    2: bi('Второй разряд получает перенос c1 от первого, это верно.', 'The second place gets the carry c1 from the first, which is right.'),
    3: bi('Здесь ошибка: третий разряд должен получать перенос c2 от второго, а подключён к cin. При 3 + 1 перенос из второго разряда теряется, и сумма 0100 превращается в 0000.', 'This is the mistake: the third place must get the carry c2 from the second, but it is wired to cin. With 3 + 1 the carry out of the second place is lost, and the sum 0100 becomes 0000.'),
    4: bi('Старший разряд получает c3 от третьего, и его перенос выходит наружу как cout. Строка верна.', 'The top place gets c3 from the third, and its carry goes out as cout. The line is right.'),
  },
  concepts: ['arch.full-adder', 'arch.ripple-carry'],
};

export const SUB_HOW = mcq(
  'arch.m07.q.sub-how',
  bi('Сумматор-вычитатель считает 6 − 9 в четырёх разрядах. Что он выдаст на выходе s и на выходе cout?', 'The adder-subtractor computes 6 − 9 in four bits. What will it put on output s and on output cout?'),
  options(
    [bi('s = 1101, cout = 0', 's = 1101, cout = 0'), bi('Сумматор складывает 6 + ¬9 + 1 = 0110 + 0110 + 1 = 1101, это −3 в дополнительном коде. Переноса нет, и cout = 0 говорит, что вычитаемое было больше, то есть понадобился заём.', 'The adder adds 6 + ¬9 + 1 = 0110 + 0110 + 1 = 1101, which is −3 in two’s complement. There is no carry, and cout = 0 says the subtrahend was larger, so a borrow was needed.')],
    [bi('s = 0011, cout = 1', 's = 0011, cout = 1'), bi('0011 = 3 — это 9 − 6, а не 6 − 9. Сумматор не меняет слагаемые местами.', '0011 = 3 is 9 − 6, not 6 − 9. The adder does not swap its operands.')],
    [bi('s = 1101, cout = 1', 's = 1101, cout = 1'), bi('Разность верна, но перенос при вычитании равен 1, только когда уменьшаемое не меньше вычитаемого.', 'The difference is right, but the carry of a subtraction is 1 only when the minuend is not less than the subtrahend.')],
  ),
  { concepts: ['arch.twos-complement', 'arch.ripple-carry'], slot: 0 },
);

// ── lesson 4 ──

export const DELAY16 = exact(calc(
  'arch.m07.q.delay16',
  bi('В сумматоре с последовательным переносом перенос из младшего разряда готов через 3 задержки вентиля, а каждый следующий полный сумматор добавляет ещё 2. Через сколько задержек вентиля будет готов перенос из старшего разряда 16-разрядного сумматора?', 'In a ripple-carry adder the carry out of the lowest place is ready after 3 gate delays, and each next full adder adds 2 more. After how many gate delays is the carry out of the top place of a 16-bit adder ready?'),
  33,
  {
    hints: [bi('После младшего разряда остаётся ещё 15 полных сумматоров, и перенос проходит каждый из них.', 'After the lowest place there are 15 more full adders, and the carry passes each of them.')],
    mistakes: [{ answer: 35, why: bi('Так получится, если прибавить по 2 за все 16 разрядов. Младший разряд уже посчитан в первых трёх задержках.', 'This is what you get by adding 2 for all 16 places. The lowest place is already counted in the first three delays.') }, { answer: 48, why: bi('Три задержки тратит только младший разряд, где перенос порождается заново; дальше перенос лишь проходит через вентили И и ИЛИ, по две задержки на разряд.', 'Only the lowest place spends three delays, where the carry is generated; after that the carry only passes through an AND and an OR gate, two delays per place.') }],
    explain: bi('3 + 2·15 = 33 задержки вентиля.', '3 + 2·15 = 33 gate delays.'),
    concepts: ['arch.ripple-carry', 'arch.critical-path'],
  },
));

export const GP = mcq(
  'arch.m07.q.gp',
  bi('В разряде сумматора a = 1 и b = 0. Что можно сказать о переносе из этого разряда?', 'In one place of an adder a = 1 and b = 0. What can be said about the carry out of this place?'),
  options(
    [bi('Разряд пропускает перенос: g = 0, p = 1, перенос наружу равен переносу внутрь', 'The place propagates the carry: g = 0, p = 1, the carry out equals the carry in'), bi('1 + 0 даёт перенос, только если пришёл перенос снизу: 1 + 0 + 1 = 10₂.', '1 + 0 gives a carry only if a carry came from below: 1 + 0 + 1 = 10₂.')],
    [bi('Разряд порождает перенос: g = 1', 'The place generates a carry: g = 1'), bi('Перенос порождается сам, только когда оба разряда равны 1.', 'A carry is generated on its own only when both digits are 1.')],
    [bi('Разряд гасит любой перенос', 'The place kills any carry'), bi('Гасит перенос разряд с a = b = 0: там и 0 + 0 + 1 не даёт переноса.', 'It is the place with a = b = 0 that kills a carry: there even 0 + 0 + 1 gives no carry.')],
  ),
  { concepts: ['arch.carry-lookahead'], slot: 0 },
);

// ── lesson 5 ──

export const ALU_FLAGS = mcq(
  'arch.m07.q.alu-flags',
  bi('Четырёхразрядное АЛУ выполняет вычитание 3 − 5. Какие флаги оно выставит?', 'A 4-bit ALU performs the subtraction 3 − 5. Which flags will it set?'),
  options(
    [bi('n = 1, c = 0, z = 0, v = 0', 'n = 1, c = 0, z = 0, v = 0'), bi('3 + ¬5 + 1 = 0011 + 1010 + 1 = 1110, это −2: старший разряд 1, переноса нет, потому что 3 меньше 5, а переполнения нет, потому что −2 помещается в диапазон от −8 до 7.', '3 + ¬5 + 1 = 0011 + 1010 + 1 = 1110, which is −2: the top bit is 1, there is no carry because 3 is less than 5, and there is no overflow because −2 fits in the range −8 to 7.')],
    [bi('n = 1, c = 1, z = 0, v = 0', 'n = 1, c = 1, z = 0, v = 0'), bi('Перенос при вычитании означает, что заёма не было. Здесь вычитаемое больше, и c = 0.', 'A carry in a subtraction means there was no borrow. Here the subtrahend is larger, and c = 0.')],
    [bi('n = 1, c = 0, z = 0, v = 1', 'n = 1, c = 0, z = 0, v = 1'), bi('Отрицательный ответ ещё не переполнение: −2 записывается в четырёх разрядах верно.', 'A negative answer is not yet an overflow: −2 is written correctly in four bits.')],
    [bi('все флаги равны 0', 'all flags are 0'), bi('Результат 1110 отрицателен, значит, по меньшей мере n = 1.', 'The result 1110 is negative, so at least n = 1.')],
  ),
  { concepts: ['arch.alu', 'arch.flags'], slot: 3 },
);

export const SLICE = mcq(
  'arch.m07.q.slice',
  bi('Движок размножил ваш проверенный разряд АЛУ до 32 разрядов. Почему 32-разрядное АЛУ не нужно проверять заново перебором всех входов?', 'The engine has replicated your checked ALU slice to 32 bits. Why does the 32-bit ALU not need to be checked again by going through every input?'),
  options(
    [bi('Все 32 копии одинаковы, а соединения между ними только передают перенос и общие входы', 'All 32 copies are identical, and the connections between them only pass the carry and the shared inputs'), bi('Разряд проверен на всех 64 сочетаниях своих входов, а цепочка переносов и разводка общих входов одинаковы для любой ширины. Поэтому достаточно выборочной проверки на случайных и граничных векторах.', 'The slice is checked on all 64 combinations of its inputs, and the chain of carries and the wiring of the shared inputs are the same for any width. This is why a sample check on random and edge vectors is enough.')],
    [bi('Перебор 2⁶⁶ сочетаний занял бы у движка около минуты', 'Going through 2⁶⁶ combinations would take the engine about a minute'), bi('2⁶⁶ — это около 7·10¹⁹ сочетаний: их не перебрать ни за минуту, ни за годы. Держится проверка на одинаковости разрядов.', '2⁶⁶ is about 7·10¹⁹ combinations: they cannot be gone through in a minute or in years. The check rests on the slices being identical.')],
    [bi('32-разрядные схемы не ошибаются', '32-bit circuits do not make mistakes'), bi('Ошибиться можно в любой схеме. Но здесь нет новых деталей, кроме копий проверенного разряда.', 'Any circuit can be wrong. But here there are no new parts except copies of the checked slice.')],
  ),
  { concepts: ['arch.bit-slice'], slot: 0 },
);

// ── lesson 6 ──

export const STAGES64 = mcq(
  'arch.m07.q.stages64',
  bi('Сдвигатель-«бочка» для 32-разрядного слова собран из пяти ступеней мультиплексоров. Сколько ступеней понадобится для 64-разрядного слова?', 'A barrel shifter for a 32-bit word is built from five stages of multiplexers. How many stages does a 64-bit word need?'),
  options(
    ['6', bi('Величина сдвига от 0 до 63 занимает шесть битов, и каждой степени двойки, от 1 до 32, отвечает своя ступень.', 'A shift amount from 0 to 63 takes six bits, and each power of two, from 1 to 32, has its own stage.')],
    ['10', bi('Ступени не удваиваются вместе с шириной: ширина выросла вдвое, а бит величины сдвига прибавился один.', 'The stages do not double with the width: the width has doubled, but the shift amount has gained only one bit.')],
    ['64', bi('Столько мультиплексоров стоит в одной ступени, по одному на разряд, а ступеней столько, сколько битов в величине сдвига.', 'That many multiplexers stand in one stage, one per bit, and there are as many stages as bits in the shift amount.')],
  ),
  { concepts: ['arch.shifter'], slot: 0 },
);

export const TREE16 = mcq(
  'arch.m07.q.tree16',
  bi('Умножитель 16 × 16 разрядов складывает 16 частичных произведений деревом сумматоров. Сколько сложений будет стоять в ряд?', 'A 16 × 16-bit multiplier adds 16 partial products with an adder tree. How many additions will stand in a row?'),
  options(
    ['4', bi('16 → 8 → 4 → 2 → 1: каждый уровень вдвое сокращает число слагаемых, и уровней четыре.', '16 → 8 → 4 → 2 → 1: each level halves the number of addends, and there are four levels.')],
    ['15', bi('Столько сложений всего, и столько их стоит в ряд у последовательного умножителя. В дереве сложения одного уровня идут одновременно.', 'That is the total number of additions, and the sequential multiplier has that many in a row. In a tree the additions of one level go at the same time.')],
    ['8', bi('Восемь сумматоров работают на первом уровне одновременно, но за ним идут ещё три уровня.', 'Eight adders work at the same time on the first level, but three more levels follow it.')],
  ),
  { concepts: ['arch.multiplier'], slot: 1 },
);

// ── lesson 7 ──

export const DECODE3 = mcq(
  'arch.m07.q.decode3',
  bi('Тридцать два разряда числа одинарной точности записаны как 0x40400000. Какое это число?', 'The thirty-two bits of a single-precision number are written as 0x40400000. Which number is it?'),
  options(
    ['3', bi('0x40400000 = 0 10000000 100…0: знак +, порядок 128 − 127 = 1, мантисса 1.1₂ = 1,5. Значение 1,5 × 2¹ = 3.', '0x40400000 = 0 10000000 100…0: sign +, exponent 128 − 127 = 1, mantissa 1.1₂ = 1.5. The value is 1.5 × 2¹ = 3.')],
    ['1.5', bi('1,5 — это мантисса, а её ещё нужно умножить на 2 в степени порядка, здесь на 2.', '1.5 is the mantissa, which still has to be multiplied by 2 to the power of the exponent, here by 2.')],
    ['1077936128', bi('Это те же разряды, прочитанные как целое число без знака. Формат с плавающей запятой читает их по полям.', 'These are the same bits read as an unsigned integer. The floating-point format reads them field by field.')],
    ['−3', bi('Старший разряд 0x4 = 0100 равен 0, поэтому число положительное.', 'The top bit of 0x4 = 0100 is 0, so the number is positive.')],
  ),
  { concepts: ['arch.ieee754'], slot: 2 },
);

export const POINT3 = mcq(
  'arch.m07.q.point3',
  bi('В Python и JavaScript, где числа хранятся в двойной точности IEEE 754, выражение 0.1 + 0.2 == 0.3 даёт False. Почему?', 'In Python and JavaScript, where numbers are stored in IEEE 754 double precision, the expression 0.1 + 0.2 == 0.3 gives False. Why?'),
  options(
    [bi('Ни 0,1, ни 0,2, ни 0,3 не записываются двоичной дробью точно, и сумма двух округлённых чисел попадает не в то число формата, которым записано 0,3', 'None of 0.1, 0.2 and 0.3 can be written exactly as a binary fraction, and the sum of two rounded numbers lands on a different number of the format than the one that stands for 0.3'), bi('0,1 = 1/10, а в знаменателе есть 5, поэтому двоичная дробь бесконечна. Каждое из трёх чисел округлено, и ошибки 0,1 и 0,2 в сумме дают 0.30000000000000004.', '0.1 = 1/10, and the denominator has a 5 in it, so the binary fraction never ends. Each of the three numbers is rounded, and the errors of 0.1 and 0.2 add up to 0.30000000000000004.')],
    [bi('Сумматор процессора ошибается в младшем разряде', 'The processor’s adder makes a mistake in the last bit'), bi('Сумматор складывает точно и по стандарту округляет результат к ближайшему числу формата. Ошибка появилась раньше, при записи 0,1 и 0,2.', 'The adder adds exactly and, by the standard, rounds the result to the nearest number of the format. The error appeared earlier, when 0.1 and 0.2 were written.')],
    [bi('Оператор == сравнивает числа с плавающей запятой приблизительно', 'The operator == compares floating-point numbers approximately'), bi('== сравнивает разряды точно, и поэтому замечает разницу в последнем разряде мантиссы.', '== compares the bits exactly, and this is why it notices the difference in the last bit of the mantissa.')],
  ),
  { concepts: ['arch.ieee754'], slot: 0 },
);

/** Two singles a, b ≠ 0 whose sum is a again: the smaller addend is lost in rounding. */
export const LOST: MathItem = {
  id: 'arch.m07.q.lost',
  kind: 'math',
  prompt: bi('Найдите два числа a и b, оба не равные нулю, такие, что в одинарной точности a + b = a: младшее слагаемое пропадает при округлении. Запишите их через запятую, например «1000, 0.5».', 'Find two numbers a and b, both nonzero, such that in single precision a + b = a: the smaller addend is lost in rounding. Write them separated by a comma, for example “1000, 0.5”.'),
  spec: {
    type: 'predicate',
    parse: 'list',
    example: '16777216, 1',
    test: (x) => {
      if (x.kind !== 'list' || x.values.length !== 2) return { pass: false, why: bi('Нужны два числа через запятую: сначала a, потом b.', 'Two numbers separated by a comma are needed: a first, then b.') };
      const [a, b] = x.values;
      if (b === 0 || a === 0) return { pass: false, why: bi('Оба числа должны быть ненулевыми: прибавление нуля ничего не меняет.', 'Both numbers must be nonzero: adding zero loses nothing.') };
      if (!Number.isFinite(Math.fround(a)) || !Number.isFinite(Math.fround(b))) return { pass: false, why: bi('Число не помещается в одинарную точность и становится бесконечностью.', 'The number does not fit in single precision and becomes infinity.') };
      if (Math.fround(b) === 0) return { pass: false, why: bi('Число b так мало, что в одинарной точности оно уже записывается нулём. Возьмите b, которое формат хранит, но которое слишком мало рядом с a.', 'The number b is so small that single precision already stores it as zero. Take a b the format can store, but one too small next to a.') };
      return addF32(a, b) === Math.fround(a)
        ? { pass: true }
        : { pass: false, why: bi('Сумма этих чисел в одинарной точности отличается от a. Возьмите a побольше, например 2²⁴ = 16 777 216, где соседние числа формата отстоят на 2, а b меньше половины этого шага.', 'The sum of these numbers in single precision differs from a. Take a larger a, for example 2²⁴ = 16,777,216, where neighbouring numbers of the format are 2 apart, and a b less than half that step.') };
    },
    hints: [bi('У мантиссы 24 двоичных разряда. Начиная с 2²⁴, соседние числа формата отстоят друг от друга больше чем на 1.', 'The mantissa has 24 binary digits. From 2²⁴ on, neighbouring numbers of the format are more than 1 apart.')],
  },
  explain: bi('Например, 16 777 216 + 1: сумма 16 777 217 лежит посередине между 16 777 216 и 16 777 218, и округление к чётному выбирает 16 777 216, то есть a.', 'For example 16,777,216 + 1: the sum 16,777,217 lies halfway between 16,777,216 and 16,777,218, and rounding to even picks 16,777,216, that is a.'),
  concepts: ['arch.ieee754'],
};

// ── the lab ──

export const SLTU = mcq(
  'arch.m07.q.sltu',
  bi('АЛУ лабораторной сравнивает a = 0xFFFFFFFF и b = 1. Что выдадут операции «меньше» со знаком (op = 0010) и без знака (op = 0011)?', 'The lab’s ALU compares a = 0xFFFFFFFF and b = 1. What do the signed “less than” (op = 0010) and the unsigned one (op = 0011) give?'),
  options(
    [bi('Со знаком 1, без знака 0', 'Signed 1, unsigned 0'), bi('Со знаком 0xFFFFFFFF = −1, и −1 < 1. Без знака это 4 294 967 295, самое большое 32-разрядное число, и оно не меньше 1.', 'Signed, 0xFFFFFFFF = −1, and −1 < 1. Unsigned it is 4,294,967,295, the largest 32-bit number, and it is not less than 1.')],
    [bi('Со знаком 0, без знака 1', 'Signed 0, unsigned 1'), bi('Ответы поменялись местами: без знака 0xFFFFFFFF — самое большое число.', 'The answers have swapped places: unsigned, 0xFFFFFFFF is the largest number.')],
    [bi('Оба 1', 'Both 1'), bi('Одни и те же разряды читаются по-разному: без знака a больше b.', 'The same bits are read differently: unsigned, a is greater than b.')],
  ),
  { concepts: ['arch.alu', 'arch.twos-complement'], slot: 0 },
);

// ── the module quiz ──

export const F_HEX = exact(calc(
  'arch.m07.q.final-hex',
  bi('Отладчик показывает байт 0xB7. Чему он равен как число без знака в десятичной записи?', 'A debugger shows the byte 0xB7. What is it as an unsigned number in decimal?'),
  183,
  { mistakes: [{ answer: 18, why: bi('Цифры нельзя складывать как есть: старшая цифра B = 11 стоит в разряде с весом 16 и даёт 11·16 = 176.', 'The digits cannot be added as they are: the top digit B = 11 sits in the place of weight 16 and gives 11·16 = 176.') }], explain: bi('0xB7 = 11·16 + 7 = 183.', '0xB7 = 11·16 + 7 = 183.'), concepts: ['arch.hex'] },
));

export const F_FLAGS = mcq(
  'arch.m07.q.final-flags',
  bi('Четырёхразрядный сумматор складывает 0101 и 0100. Какие флаги поднимутся?', 'A 4-bit adder adds 0101 and 0100. Which flags will rise?'),
  options(
    [bi('V и N', 'V and N'), bi('0101 + 0100 = 1001. Со знаком 5 + 4 = 9 не помещается в диапазон до 7, и результат читается как −7: поднимаются V и N. Без знака 9 помещается в 4 разряда, поэтому C = 0.', '0101 + 0100 = 1001. Signed, 5 + 4 = 9 does not fit in the range up to 7, and the result reads as −7: V and N rise. Unsigned, 9 fits in 4 bits, so C = 0.')],
    [bi('C и N', 'C and N'), bi('Перенос из старшего разряда появился бы, если бы сумма была больше 15.', 'A carry out of the top bit would appear if the sum were larger than 15.')],
    [bi('Только N', 'Only N'), bi('Старший разряд действительно 1, но оба слагаемых положительны, а сумма отрицательна: это переполнение, и V = 1.', 'The top bit is indeed 1, but both addends are positive and the sum is negative: this is an overflow, and V = 1.')],
    [bi('Z', 'Z'), bi('Результат 1001 не равен нулю.', 'The result 1001 is not zero.')],
  ),
  { concepts: ['arch.flags', 'arch.twos-complement'], slot: 1 },
);

export const F_BUG: BugfindItem = {
  id: 'arch.m07.q.final-bug',
  kind: 'bugfind',
  prompt: bi('Четырёхразрядный сумматор правильно выдаёт s, но флаг переноса cout у него равен 0 при 15 + 1, хотя должен быть 1. Нажмите на строку с ошибкой.', 'A 4-bit adder gives the right s, but its carry flag cout is 0 at 15 + 1, although it should be 1. Tap the line with the mistake.'),
  code: bi(
    's0, c1 = FA(a0, b0, cin)\ns1, c2 = FA(a1, b1, c1)\ns2, c3 = FA(a2, b2, c2)\ns3, c4 = FA(a3, b3, c3)\ncout = c3',
    's0, c1 = FA(a0, b0, cin)\ns1, c2 = FA(a1, b1, c1)\ns2, c3 = FA(a2, b2, c2)\ns3, c4 = FA(a3, b3, c3)\ncout = c3',
  ),
  bug: [5],
  why: {
    1: bi('Младший разряд подключён верно.', 'The lowest place is wired correctly.'),
    2: bi('Перенос c1 идёт во второй разряд, как и нужно.', 'Carry c1 goes into the second place, as it should.'),
    3: bi('Перенос c2 идёт в третий разряд, это верно.', 'Carry c2 goes into the third place, which is right.'),
    4: bi('Старший разряд получает c3 и выдаёт c4. Строка верна.', 'The top place gets c3 and outputs c4. The line is right.'),
    5: bi('Здесь ошибка: наружу выведен перенос третьего разряда c3, а флаг переноса — это перенос из старшего разряда c4. При 15 + 1 = 1 0000 перенос c3 уже ушёл в старший разряд, а c4 = 1 никуда не подключён.', 'This is the mistake: the carry of the third place c3 is brought out, while the carry flag is the carry out of the top place c4. At 15 + 1 = 1 0000 carry c3 has already gone into the top place, and c4 = 1 is connected nowhere.'),
  },
  concepts: ['arch.ripple-carry', 'arch.flags'],
};

export const F_POINT = mcq(
  'arch.m07.q.final-point',
  bi('Программа в двойной точности складывает 0,1 десять раз и сравнивает сумму с 1,0. Что она получит?', 'A program in double precision adds 0.1 ten times and compares the sum with 1.0. What will it get?'),
  options(
    [bi('Сумма 0.9999999999999999, и сравнение даёт «не равно»', 'The sum is 0.9999999999999999, and the comparison says “not equal”'), bi('0,1 записано с ошибкой округления, и после каждого сложения результат снова округляется. Десять ошибок не гасят друг друга, и сумма отличается от 1,0 в последнем разряде.', '0.1 is stored with a rounding error, and after each addition the result is rounded again. Ten errors do not cancel out, and the sum differs from 1.0 in the last bit.')],
    [bi('Точно 1,0', 'Exactly 1.0'), bi('1,0 формат хранит точно, но 0,1 нет, и ошибки десяти сложений складываются.', 'The format stores 1.0 exactly, but not 0.1, and the errors of ten additions add up.')],
    [bi('Ошибку переполнения', 'An overflow error'), bi('Переполнение бывает у чисел, больших наибольшего числа формата, а 1,0 далеко от предела.', 'An overflow happens with numbers larger than the largest number of the format, and 1.0 is far from the limit.')],
  ),
  { concepts: ['arch.ieee754'], slot: 0 },
);

export const F_DELAY = exact(calc(
  'arch.m07.q.final-delay',
  bi('Полный сумматор выдаёт перенос через 2 задержки вентиля после того, как к нему пришёл перенос снизу, а в младшем разряде перенос готов через 3 задержки. Через сколько задержек вентиля будет готов перенос из старшего разряда 32-разрядного сумматора с последовательным переносом?', 'A full adder outputs its carry 2 gate delays after the carry from below reaches it, and in the lowest place the carry is ready after 3 delays. After how many gate delays is the carry out of the top place of a 32-bit ripple-carry adder ready?'),
  65,
  { mistakes: [{ answer: 67, why: bi('Младший разряд уже учтён в первых трёх задержках: по две прибавляются только за 31 следующий разряд.', 'The lowest place is already counted in the first three delays: two are added only for the 31 places after it.') }], explain: bi('3 + 2·31 = 65 задержек вентиля.', '3 + 2·31 = 65 gate delays.'), concepts: ['arch.ripple-carry', 'arch.critical-path'] },
));

export const FINAL_IDS = [F_HEX.id, F_FLAGS.id, F_BUG.id, F_POINT.id, F_DELAY.id];

export const M07_QUIZ: QuizItem[] = [
  BIN_DEC, HEX_BIN, WIDTH16, FLAGS_8, NEG5, STORE16, CARRY_BUG, SUB_HOW, DELAY16, GP, ALU_FLAGS, SLICE, STAGES64, TREE16, DECODE3, POINT3, LOST, SLTU,
  F_HEX, F_FLAGS, F_BUG, F_POINT, F_DELAY,
];

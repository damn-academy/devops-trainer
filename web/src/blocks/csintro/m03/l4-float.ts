// Lesson 3.4 «Дробные числа и плавающая точка» (csintro.float): 0.1 + 0.2,
// the binary32 lamps with the exact stored value, the growing gaps on the
// number line, IEEE 754, comparing fractions and the smallest step at 1.0.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, options, predict, quiz, text, type CsTask } from '../shared';
import { both } from '../sources';
import { SRC } from './sources';
import { EPSILON, FLOAT_RUN } from './tasks';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

export const L4_QUIZ: QuizItem[] = [
  predict('csintro.m03.p-float', ask, 'print(0.5 + 0.25 == 0.75)\nprint(0.1 + 0.7 == 0.8)\n', {
    options: options('True\nFalse',
      ['True\nTrue', bi('Числа 0,5, 0,25 и 0,75 складываются из степеней двойки и хранятся точно, а числа 0,1, 0,7 и 0,8 в двоичной записи бесконечны и хранятся обрезанными, так что сумма отличается от 0,8 в последнем бите.', '0.5, 0.25 and 0.75 are sums of powers of two and are stored exactly, while 0.1, 0.7 and 0.8 are infinite in binary and cut off, so the sum differs from 0.8 in the last bit.')],
      ['False\nFalse', bi('Неточно хранятся не все дроби: 0,5 = 2⁻¹ и 0,25 = 2⁻², поэтому их сумма 0,75 получается без ошибки.', 'Not all fractions are stored inexactly: 0.5 = 2⁻¹ and 0.25 = 2⁻², so their sum 0.75 comes out without error.')]),
    concepts: ['csintro.rounding-error'],
  }),
  mcq('csintro.m03.q-money', bi('Почему суммы денег в банковской программе не хранят в типе float?', 'Why are sums of money in a banking program not kept in the float type?'),
    options(bi('Большинство десятичных дробей, например 0,10, в двоичной записи бесконечны, и каждая операция добавляет ошибку округления, которая накапливается', 'Most decimal fractions, such as 0.10, are infinite in binary, and each operation adds a rounding error that builds up'),
      [bi('Тип float не умеет хранить числа больше миллиона', 'The float type cannot hold numbers above a million'), bi('Тип float хранит числа до 10³⁰⁸, так что дело не в размере, а в том, что копейки и центы не записываются точно.', 'A float holds numbers up to 10³⁰⁸, so the problem is not the size but that cents are not written exactly.')],
      [bi('Тип float медленнее целых чисел, и банк не успеет посчитать проценты', 'The float type is slower than integers, and the bank will not manage to compute the interest'), bi('Скорость тут ни при чём: даже мгновенная операция с неточными дробями даёт неточный результат.', 'Speed has nothing to do with it: even an instant operation on inexact fractions gives an inexact result.')]),
    { concepts: ['csintro.float-ieee754', 'csintro.rounding-error'] }),
  mcq('csintro.m03.q-gap', bi('Как меняется расстояние между соседними числами с плавающей точкой при росте самих чисел?', 'How does the distance between neighbouring floating-point numbers change as the numbers themselves grow?'),
    options(bi('Растёт: на каждом отрезке от 2ᵉ до 2ᵉ⁺¹ одинаково много чисел, поэтому на длинных отрезках числа стоят реже', 'It grows: every stretch from 2ᵉ to 2ᵉ⁺¹ holds the same count of numbers, so on long stretches they are sparser'),
      [bi('Не меняется: числа расставлены равномерно', 'It does not change: the numbers are spread evenly'), bi('Равномерно расставлены целые числа, а у чисел с плавающей точкой постоянным остаётся число значащих битов, а не шаг между числами.', 'Integers are spread evenly, while floating-point numbers keep a fixed number of significant bits, not a fixed step.')],
      [bi('Уменьшается: большие числа хранятся точнее', 'It shrinks: big numbers are stored more precisely'), bi('Большие числа хранятся, наоборот, грубее: около 2²⁴ в формате binary32 шаг между соседними числами уже равен 2, и нечётные числа там не представимы.', 'Big numbers are stored more coarsely, not more precisely: around 2²⁴ in binary32 the step between neighbours is already 2, and odd numbers cannot be represented there.')]),
    { concepts: ['csintro.float-ieee754'] }),
];

export const L4_TASKS: CsTask[] = [FLOAT_RUN, EPSILON];

export const L4: Lesson = {
  id: 'csintro.float',
  block: 'csintro',
  title: bi('Дробные числа и плавающая точка', 'Fractions and floating point'),
  summary: bi(
    'Урок объясняет, почему 0.1 + 0.2 в Python не равно 0.3: как устроено число с плавающей точкой, что хранится на самом деле и как правильно сравнивать дробные числа.',
    'The lesson explains why 0.1 + 0.2 is not equal to 0.3 in Python: how a floating-point number is built, what is really stored and how to compare fractions properly.'),
  introduces: ['csintro.float-ieee754', 'csintro.rounding-error'],
  uses: ['csintro.bit', 'csintro.binary', 'csintro.positional-notation', 'csintro.overflow', 'csintro.encoding', 'csintro.print'],
  tier: 'core',
  minutes: 35,
  sources: both(SRC.pyFloat, SRC.pyMath, SRC.ieee754),
  sections: [
    text('hook',
      'В каталоге архива хранится вес каждой коробки с документами, и программа складывает их, чтобы проверить нагрузку на полку. Однажды сумма двух коробок по 0,1 и 0,2 тонны не совпала с числом 0,3, которое записано в паспорте полки, и проверка сообщила о перегрузе. Запустите программу ниже, и вы увидите то же самое.',
      'The archive catalogue keeps the weight of every box of documents, and a program adds them up to check the load on a shelf. One day the sum of two boxes of 0.1 and 0.2 tonnes did not match the number 0.3 written on the shelf’s label, and the check reported an overload. Run the program below, and you will see the same thing.',
      'hook'),
    code('float-run', FLOAT_RUN, { step: 'try' }),
    text('why',
      'Python напечатал `0.30000000000000004`, и сравнение с 0.3 дало `False`. Python тут ни при чём: так ведёт себя любая программа, которая хранит дроби в двоичной записи. Вспомните позиционную запись из модуля 2. Как 1/3 в десятичной записи превращается в бесконечное 0,333…, так 1/10 в двоичной записи превращается в бесконечное 0,000110011001100…. Компьютер хранит конечное число битов, поэтому бесконечную дробь приходится обрезать и записывать ближайшее число, которое помещается. Разница между числом и его ближайшей записью называется ошибкой округления. У 0,1 и 0,2 свои ошибки, при сложении они складываются, и результат оказывается чуть дальше от 0,3, чем ближайшая к 0,3 запись.',
      'Python printed `0.30000000000000004`, and the comparison with 0.3 gave `False`. Python is not to blame: any program that keeps fractions in binary behaves this way. Recall positional notation from module 2. Just as 1/3 in decimal turns into the endless 0.333…, 1/10 in binary turns into the endless 0.000110011001100…. A computer keeps a finite number of bits, so the endless fraction has to be cut off and the nearest number that fits is written instead. The difference between a number and its nearest form is called the rounding error. 0.1 and 0.2 have their own errors, they add up in the sum, and the result lands a little further from 0.3 than the form nearest to 0.3.'),
    text('layout',
      'Дробные числа записывают так же, как физики записывают очень большие и очень маленькие величины, например 6,02 × 10²³ или 1,6 × 10⁻¹⁹, только основание степени здесь не 10, а 2. Число с плавающей точкой состоит из трёх частей: знака, порядка, который говорит, на сколько разрядов сдвинуть двоичную точку, и мантиссы — двоичных цифр самого числа. Точка «плавает», потому что порядок переносит её туда, где начинаются значащие цифры, и одинаково точно записываются и миллионы, и миллионные доли.',
      'Fractions are written the way physicists write very large and very small quantities, such as 6.02 × 10²³ or 1.6 × 10⁻¹⁹, except that the base here is 2, not 10. A floating-point number consists of three parts: the sign, the exponent, which says by how many places to move the binary point, and the significand, the binary digits of the number itself. The point “floats” because the exponent moves it to where the significant digits begin, and millions and millionths are written equally precisely.'),
    {
      id: 'float-model',
      kind: 'explainer',
      explainer: 'csintro.float32',
      step: 'look',
      howto: bi(
        'Модель показывает формат binary32 из 32 ламп, потому что его удобнее разглядывать; Python хранит float в формате binary64 из 64 бит, и там всё устроено так же, только мантисса длиннее. Нажимайте «Шаг вперёд»: модель разложит число на знак, порядок и мантиссу и покажет, что хранится на самом деле. Впишите своё число в поле под схемой. Ручка «Порядок на оси» показывает отрезок числовой оси и засечки чисел, которые на нём представимы.',
        'The model shows the binary32 format of 32 lamps because it is easier to look at; Python keeps a float in the binary64 format of 64 bits, built the same way with a longer significand. Press Step forward: the model splits the number into sign, exponent and significand and shows what is really stored. Type your own number into the field under the diagram. The Exponent on the line knob shows a stretch of the number line and the marks of the numbers that can be represented on it.'),
    },
    text('after-model',
      'В модели видно, что вместо 0,1 в 32 лампах хранится 0,100000001490116119384765625. Python хранит число точнее, в 64 битах, и у него вместо 0,1 записано 0,1000000000000000055511151231257827021181583404541015625, но точно 0,1 не записывается ни в каком двоичном формате. Двигая ручку порядка, заметьте вторую особенность: чем больше числа, тем реже стоят засечки. Около 16 777 216 в формате binary32 соседние числа отстоят друг от друга на 2, и прибавление единицы ничего не меняет.',
      'The model shows that instead of 0.1 the 32 lamps hold 0.100000001490116119384765625. Python keeps the number more precisely, in 64 bits, where 0.1 is written as 0.1000000000000000055511151231257827021181583404541015625, but no binary format writes 0.1 exactly. As you move the exponent knob, notice the second feature: the larger the numbers, the sparser the marks. Around 16,777,216 in binary32 neighbouring numbers are 2 apart, and adding one changes nothing.'),
    ...history('ieee-story', bi('Стандарт IEEE 754', 'The IEEE 754 standard'),
      bi('Как устроены числа с плавающей точкой, задаёт стандарт IEEE 754, одобренный 21 марта 1985 года.', 'How floating-point numbers are built is set by the IEEE 754 standard, approved on 21 March 1985.'),
      bi(
        'Стандарт IEEE 754 «Двоичная арифметика с плавающей точкой» Институт инженеров электротехники и электроники (IEEE) одобрил 21 марта 1985 года и опубликовал 12 октября того же года. Его цель записана в первой строке: определить способы выполнять двоичную арифметику с плавающей точкой, которые годятся для новых машин разных производителей. Стандарт задаёт форматы чисел, сложение, вычитание, умножение, деление, квадратный корень и сравнение, перевод чисел в десятичную запись и обратно и правила для особых случаев, включая значения, которые числами не считаются. Позже вышли новые редакции, 2008 и 2019 годов. Python почти на всех машинах хранит float в формате двойной точности, который документация Python называет binary64, поэтому `0.1 + 0.2` печатает `0.30000000000000004` везде.',
        'The Institute of Electrical and Electronics Engineers (IEEE) approved the standard IEEE 754, “Binary Floating-Point Arithmetic”, on 21 March 1985 and published it on 12 October of the same year. Its aim is stated in the first line: to define ways of doing binary floating-point arithmetic that are practical for new machines of different makers. The standard sets the number formats, addition, subtraction, multiplication, division, square root and comparison, conversion of numbers to decimal and back, and rules for special cases, including values that are not numbers. Newer editions followed in 2008 and 2019. On almost all machines Python keeps a float in the double-precision format, which the Python documentation calls binary64, so `0.1 + 0.2` prints `0.30000000000000004` everywhere.')),
    text('compare',
      'Из этого следуют два практических правила. Во-первых, дробные числа не сравнивают знаком `==`. Вместо этого проверяют, что они достаточно близки, например функцией `math.isclose(a, b)` из стандартного модуля `math`, которая по умолчанию считает числа равными, если они совпадают примерно в девяти первых значащих цифрах. Во-вторых, деньги не хранят в типе float. Банковская программа хранит суммы целым числом копеек или центов либо пользуется модулем `decimal`, который считает в десятичной записи; документация Python советует его для бухгалтерских задач.',
      'Two practical rules follow from this. First, fractions are not compared with `==`. Instead you check that they are close enough, for example with the function `math.isclose(a, b)` from the standard module `math`, which by default counts numbers as equal if they agree in about the first nine significant digits. Second, money is not kept in the float type. A banking program keeps sums as a whole number of cents or uses the module `decimal`, which computes in decimal; the Python documentation recommends it for accounting.'),
    code('epsilon', EPSILON, { step: 'practice' }),
    text('after-epsilon',
      'Правильный ответ: k = 52, потому что прибавка 2⁻⁵² к единице ещё различима, а 2⁻⁵³ при округлении уже исчезает. Это число, примерно 2,2 × 10⁻¹⁶, называют машинным эпсилоном, и в Python оно хранится в `sys.float_info.epsilon`. Машинный эпсилон и показывает точность формата binary64, которая составляет около 16 десятичных знаков.',
      'The right answer is k = 52, because the addition of 2⁻⁵² to one can still be told apart, and 2⁻⁵³ is lost in rounding. This number, about 2.2 × 10⁻¹⁶, is called the machine epsilon, and Python keeps it in `sys.float_info.epsilon`. It tells you the precision of the binary64 format: about 16 decimal digits.'),
    quiz('exit', ['csintro.m03.p-float', 'csintro.m03.q-money', 'csintro.m03.q-gap'], bi('Проверьте себя', 'Check yourself')),
  ],
};

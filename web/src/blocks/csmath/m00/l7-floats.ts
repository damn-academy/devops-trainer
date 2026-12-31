// Lesson 0.7 «Как компьютер хранит числа» (csmath.computer-numbers): binary
// notation, a toy floating-point format on the model, and why 0.1 + 0.2 is
// not 0.3 in Python (checked by running Python in the pod, log-w1-a.md).

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { math, mcq, model, only, options, quiz, task, text } from '../shared';
import { check, M0 } from './kit';

export const COMPUTER_NUMBERS: Lesson = {
  id: 'csmath.computer-numbers',
  block: 'csmath',
  title: bi('Как компьютер хранит числа', 'How a computer stores numbers'),
  summary: bi(
    'Компьютер записывает числа цифрами 0 и 1, а дробные числа — в формате с плавающей точкой, в котором отметки на числовой прямой стоят густо около нуля и всё реже вдали от него. Поэтому 0,1 хранится приближённо, и 0,1 + 0,2 в Python не равно 0,3.',
    'A computer writes numbers with the digits 0 and 1, and fractional numbers in a floating-point format whose marks stand close together near zero and far apart further away. That is why 0.1 is stored approximately, and 0.1 + 0.2 is not 0.3 in Python.',
  ),
  introduces: ['csmath.binary', 'csmath.floating-point'],
  uses: ['csmath.power', 'csmath.number-sets', 'csmath.fraction', 'csmath.python-calc', 'csmath.logarithm'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.pythonFloat, M0.ieee754),
  sections: [
    text(
      'hook',
      'В первом уроке модуля компьютер сложил 0,1 и 0,2 и получил 0,30000000000000004. Чтобы понять почему, нужно знать, как он записывает числа. Начнём с целых чисел. Мы пишем числа десятью цифрами, и каждая позиция весит в 10 раз больше соседней справа: 305 = 3·100 + 0·10 + 5·1. Компьютер пользуется двумя цифрами, 0 и 1, и его позиции весят 1, 2, 4, 8, 16, … Это [[csmath.binary|двоичная запись]]: 1101 в ней означает 1·8 + 1·4 + 0·2 + 1·1 = 13.\n\nПеревести число в двоичную запись помогает деление на 2 с остатком. Разберём 13: 13 = 2·6 + 1, 6 = 2·3 + 0, 3 = 2·1 + 1, 1 = 2·0 + 1. Остатки, прочитанные снизу вверх, дают 1101. Самая правая цифра — остаток от первого деления, потому что она показывает, чётно ли число.',
      'In the first lesson of the module a computer added 0.1 and 0.2 and got 0.30000000000000004. To understand why, you need to know how it writes numbers. Let us start with whole numbers. We write numbers with ten digits, and each position weighs 10 times more than its right neighbour: 305 = 3·100 + 0·10 + 5·1. A computer has two digits, 0 and 1, and the positions weigh 1, 2, 4, 8, 16, … This is [[csmath.binary|binary notation]]: 1101 in it means 1·8 + 1·4 + 0·2 + 1·1 = 13.\n\nDivision by 2 with remainder helps to convert a number into binary. Take 13: 13 = 2·6 + 1, 6 = 2·3 + 0, 3 = 2·1 + 1, 1 = 2·0 + 1. The remainders read from bottom to top give 1101. The rightmost digit is the remainder of the first division, because it tells whether the number is even.',
      'hook',
    ),
    check('why-reverse', [
      mcq(
        'csmath.computer-numbers.why-reverse',
        bi('Почему в разобранном примере остатки читают снизу вверх?', 'Why are the remainders in the worked example read from bottom to top?'),
        options(
          [bi('Первый остаток — младшая цифра', 'The first remainder is the lowest digit'), bi('Первый остаток даёт самую младшую цифру, вес которой равен 1, а последний остаток даёт самую старшую цифру.', 'The first remainder is the lowest digit, of weight 1, and the last is the highest.')],
          [bi('Так принято, и смысла в этом нет', 'It is a convention with no reason behind it'), bi('Причина есть: каждое деление на 2 сдвигает число на одну позицию, и остаток равен цифре, которая при этом уходит за правый край.', 'There is a reason: each division by 2 shifts the number by one position, and the remainder shows the digit that left on the right.')],
          [bi('Чтобы число вышло больше', 'So that the number comes out larger'), bi('Порядок цифр не подгоняют под размер: при обратном чтении 13 превратилось бы в 1011, то есть в 11.', 'The order of digits is not chosen for size: read the other way, 13 would become 1011, that is 11.')],
        ),
        { concepts: ['csmath.binary'] },
      ),
    ]),
    task({
      id: 'to-binary',
      title: bi('В двоичную запись', 'Into binary'),
      prompt: bi('Запишите число 22 в двоичной записи.', 'Write the number 22 in binary.'),
      spec: { type: 'number', value: '10110', exact: true, mistakes: [{ id: 'reversed', answer: '01101', why: bi('Вы прочитали остатки сверху вниз, а читать их нужно от последнего к первому: 10110 = 16 + 4 + 2.', 'The remainders were read top to bottom; read them from last to first: 10110 = 16 + 4 + 2.') }] },
    }),
    task({
      id: 'from-binary',
      title: bi('Из двоичной записи', 'Out of binary'),
      prompt: bi('Какое число записано в двоичной записи как 101101?', 'Which number is written in binary as 101101?'),
      spec: { type: 'number', value: '45', exact: true, mistakes: [{ id: 'sum-digits', answer: '4', why: bi('Цифры складывать нельзя: каждая единица весит свою степень двойки, поэтому число равно 32 + 8 + 4 + 1.', 'The digits are not added up: each 1 weighs its own power of two, 32 + 8 + 4 + 1.') }] },
    }),
    text(
      'fraction',
      'С дробями дело обстоит сложнее. В десятичной записи 0,1 = 1/10, а в двоичной позиции после точки весят 1/2, 1/4, 1/8, 1/16, … Число 1/10 нельзя собрать из конечного набора таких долей, потому что знаменатель 10 делится на 5, а знаменатели долей состоят только из двоек. Его двоичная запись бесконечна: 0,0001100110011…, и компьютеру приходится где-то её обрезать.\n\nДробные числа компьютер хранит в виде [[csmath.floating-point|числа с плавающей точкой]]: такое число состоит из мантиссы, то есть нескольких первых двоичных цифр, умноженной на степень двойки. Битов на мантиссу отведено конечное число, поэтому формат может записать только конечный набор чисел, и на прямой они выглядят как отметки. В модели ниже такой формат крошечный, с одним или несколькими битами мантиссы. Сначала посмотрите на отметки при двух битах, потом выберите режим «Складывает 0,1 и 0,2» и ответьте на вопрос модели.',
      'Fractions are harder. In decimal notation 0.1 = 1/10, while in binary the positions after the point weigh 1/2, 1/4, 1/8, 1/16, … The number 1/10 cannot be built from a finite set of such parts, because the denominator 10 is divisible by 5 and the parts have only twos. Its binary expansion is endless: 0.0001100110011…, and the computer has to cut it off somewhere.\n\nA computer stores fractional numbers as [[csmath.floating-point|floating-point numbers]]: a mantissa, that is a few leading binary digits, multiplied by a power of two. The mantissa gets a finite number of bits, so only a finite set of numbers, marks on the line, can be written. In the model below such a format is tiny, with one or a few mantissa bits. First look at the marks with two bits, then choose Adds 0.1 and 0.2 and answer the model’s question.',
    ),
    model(
      'floats',
      'csmath.m00.floats',
      bi(
        'Ручка «Что делает модель» переключает режимы, ручки «Битов мантиссы m» и «Битов порядка» меняют формат, ручка «Какое число сохранить» выбирает коричневую точку, а переключатель «Показать только отрезок от 0 до 0,5» увеличивает самую густую часть прямой. Под моделью две задачи, и каждая из них отмечается галочкой, когда её условие выполнено.',
        'The knob What the model does switches modes, the knobs Mantissa bits m and Exponent bits change the format, Which number to store picks the brown point, and the switch Show only the piece from 0 to 0.5 enlarges the most crowded part of the line. Under the model there are two tasks; each is ticked once its condition holds.',
      ),
    ),
    text(
      'why',
      'Модель показала механизм целиком. Между соседними степенями двойки у формата одинаковое число отметок, поэтому около нуля они стоят густо, а вдали редко: погрешность хранения растёт вместе с самим числом. Ни 0,1, ни 0,2 на отметки не попадают, обе сохраняются с ошибкой, ошибки складываются, и сумма округляется не к той отметке, к которой округляется 0,3.\n\nВ Python числа с плавающей точкой занимают 64 бита по стандарту IEEE 754, утверждённому в 1985 году, и на мантиссу приходится 53 бита. Отметки там стоят невообразимо гуще, чем в модели, но механизм тот же: 0,1 хранится как 3602879701896397/2⁵⁵, чуть больше одной десятой, и `0.1 + 0.2 == 0.3` даёт `False`. Поэтому числа с плавающей точкой не сравнивают на точное равенство: проверяют, что разность меньше допуска, например `abs(a - b) < 1e-9`.',
      'The model showed the whole mechanism. Between neighbouring powers of two the format has the same number of marks, so near zero they stand close together and far away sparsely: the storage error grows with the number itself. Neither 0.1 nor 0.2 lands on a mark, both are stored with an error, the errors add up, and the sum rounds to a different mark than 0.3.\n\nIn Python floating-point numbers take 64 bits under the IEEE 754 standard approved in 1985, and the mantissa gets 53 of them. The marks stand unimaginably closer than in the model, but the mechanism is the same: 0.1 is stored as 3602879701896397/2⁵⁵, slightly more than one tenth, and `0.1 + 0.2 == 0.3` gives `False`. That is why floating-point numbers are not compared for exact equality: one checks that the difference is below a tolerance, for example `abs(a - b) < 1e-9`.',
    ),
    task({
      id: 'marks-per-octave',
      title: bi('Отметки между степенями двойки', 'Marks between powers of two'),
      prompt: bi('В формате модели на мантиссу отведено 4 бита. Сколько отметок стоит на отрезке от 1 включительно до 2, не включая 2?', 'In the model’s format the mantissa gets 4 bits. How many marks stand on the piece from 1 inclusive to 2, not including 2?'),
      spec: { type: 'number', value: '16', exact: true, mistakes: [{ id: 'four', answer: '4', why: bi('Четыре бита дают 2⁴ разных мантисс: 1, 1 + 1/16, 1 + 2/16, …, 1 + 15/16.', 'Four bits give 2⁴ different mantissas: 1, 1 + 1/16, 1 + 2/16, …, 1 + 15/16.') }, { id: 'eight', answer: '8', why: bi('Восемь отметок получилось бы при трёх битах мантиссы: 2³ = 8.', '8 marks would come from three bits: 2³ = 8.') }] },
    }),
    task({
      id: 'gap',
      title: bi('Расстояние между отметками', 'The gap between marks'),
      prompt: bi('При 4 битах мантиссы отметки между 1 и 2 стоят через 1/16. Через сколько стоят отметки между 8 и 16?', 'With 4 mantissa bits the marks between 1 and 2 are 1/16 apart. How far apart are the marks between 8 and 16?'),
      spec: { type: 'number', value: '1/2', mistakes: [{ id: 'same', answer: '1/16', why: bi('Между 8 и 16 стоит столько же отметок, то есть 16, но отрезок в 8 раз длиннее, поэтому расстояние равно 8/16 = 1/2.', 'There are as many marks between 8 and 16, namely 16, but the piece is 8 times longer: 8/16 = 1/2.') }] },
    }),
    ...only(
      ['experienced'],
      text(
        'experienced',
        'В модели нет денормализованных чисел, которыми IEEE 754 заполняет промежуток между нулём и наименьшей нормальной отметкой, и нет бесконечностей и NaN. Для этого урока важно другое: относительная погрешность хранения в формате с 53 битами мантиссы не больше 2⁻⁵³ ≈ 1,1·10⁻¹⁶, а абсолютная растёт вместе с числом.',
        'The model has no subnormal numbers, with which IEEE 754 fills the gap between zero and the smallest normal mark, and no infinities or NaN. What matters for this lesson is different: the relative storage error in a format with a 53-bit mantissa is at most 2⁻⁵³ ≈ 1.1·10⁻¹⁶, while the absolute error grows with the number.',
      ),
    ),
    quiz('exit', [
      math(
        'csmath.computer-numbers.exit-binary',
        bi('Запишите в двоичной записи число 2⁶ + 1.', 'Write the number 2⁶ + 1 in binary.'),
        { type: 'number', value: '1000001', exact: true, mistakes: [{ id: 'short', answer: '100001', why: bi('100001 = 2⁵ + 1 = 33. У числа 2⁶ после единицы стоят шесть нулей, и прибавленная единица заменяет последний из них.', '100001 = 2⁵ + 1 = 33. The number 2⁶ has six zeros after its leading 1, and the added 1 replaces the last of them.') }] },
        { concepts: ['csmath.binary'] },
      ),
      mcq(
        'csmath.computer-numbers.exit-next',
        bi('Следующий урок поворачивает картинку на экране. Поворот задают углом, но в вычислениях угол удобнее измерять не в градусах, а длиной дуги на окружности радиуса 1. Какая длина у всей такой окружности?', 'The next lesson rotates a picture on the screen. A rotation is set by an angle, but a computer prefers not degrees but the arc length on a circle of radius 1. What is the length of the whole circle?'),
        options(bi('2π ≈ 6,28', '2π ≈ 6.28'), [bi('π ≈ 3,14', 'π ≈ 3.14'), bi('Число π равно длине половины окружности радиуса 1, а вся окружность вдвое длиннее.', 'π is half of a circle of radius 1; the whole circle is twice as long.')], ['360', bi('Число 360 — это число градусов в полном обороте, а длина окружности радиуса 1 равна 2π.', '360 is the number of degrees in a turn, while the length of a circle of radius 1 is 2π.')]),
      ),
    ]),
  ],
};

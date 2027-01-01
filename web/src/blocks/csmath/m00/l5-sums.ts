// Lesson 0.5 «Знак суммы и знак произведения» (csmath.sums-products):
// reading ∑ and ∏ aloud, unrolling a record into terms, the index as a name
// that can be renamed, and splitting a sum. The plan's «конвейер слагаемых»
// is not in the model list of module 0, so the lesson unrolls the sums step
// by step in a table and in tasks.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { formula, math, mcq, only, options, quiz, task, text } from '../shared';
import { check } from './kit';

export const SUMS_PRODUCTS: Lesson = {
  id: 'csmath.sums-products',
  block: 'csmath',
  title: bi('Знак суммы и знак произведения', 'The summation sign and the product sign'),
  summary: bi(
    'Запись ∑ сворачивает длинную сумму однотипных слагаемых в одну строку, запись ∏ делает то же с произведением. В уроке вы научитесь читать такие записи вслух, разворачивать их в слагаемые и вычислять.',
    'The ∑ notation folds a long sum of terms of one form into one line, and the ∏ notation does the same for a product. You learn to read such records aloud, unroll them into terms and compute them.',
  ),
  introduces: ['csmath.sum-notation', 'csmath.product-notation'],
  uses: ['csmath.power', 'csmath.function', 'csmath.natural-log', 'csmath.logarithm'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'Отчёт о хранилище за год складывает двенадцать месячных приростов: 0,10 + 0,11 + 0,12 + … Писать все двенадцать слагаемых долго, а в формулах из книг по анализу данных слагаемых бывают миллионы. Для таких сумм есть короткая запись. Прежде чем её увидеть, посчитайте одну сумму вручную.',
      'The yearly storage report adds up twelve monthly increases: 0.10 + 0.11 + 0.12 + … Writing all twelve terms is slow, and in the formulas of data-analysis books there can be millions of terms. Such sums have a short notation. Before you see it, compute one sum by hand.',
      'hook',
    ),
    task({
      id: 'by-hand',
      title: bi('Сумма вручную', 'A sum by hand'),
      prompt: bi('Сложите квадраты чисел от 1 до 4: $1^2 + 2^2 + 3^2 + 4^2$.', 'Add the squares of the numbers from 1 to 4: $1^2 + 2^2 + 3^2 + 4^2$.'),
      spec: { type: 'number', value: '30', exact: true, mistakes: [{ id: 'square-sum', answer: '100', why: bi('100 — это квадрат суммы (1 + 2 + 3 + 4)² = 10², а здесь сумма квадратов: 1 + 4 + 9 + 16.', '100 is the square of the sum (1 + 2 + 3 + 4)² = 10², but this is the sum of the squares: 1 + 4 + 9 + 16.') }] },
    }),
    text(
      'sigma',
      'Ту же сумму записывают так:\n\n$$\\sum_{i=1}^{4} i^2 = 1^2 + 2^2 + 3^2 + 4^2 = 30.$$\n\nЭто [[csmath.sum-notation|знак суммы]], греческая заглавная буква «сигма». Читается запись «сумма i квадрат по i от 1 до 4». Под знаком стоит индекс i и его начальное значение, над знаком конечное значение, а справа — общий вид слагаемого. Чтобы развернуть запись, подставьте в слагаемое i = 1, потом i = 2 и так до конечного значения, а результаты сложите.\n\nИмя индекса на значение суммы не влияет: $\\sum_{k=1}^{4} k^2$ — та же сумма. Число слагаемых равно «конец − начало + 1»: в $\\sum_{i=3}^{10}$ их 10 − 3 + 1 = 8. Точно так же [[csmath.product-notation|знак произведения]] ∏, заглавная «пи», перемножает слагаемые, которые здесь называют множителями: $\\prod_{i=1}^{4} i = 1 \\cdot 2 \\cdot 3 \\cdot 4 = 24$.',
      'The same sum is written as\n\n$$\\sum_{i=1}^{4} i^2 = 1^2 + 2^2 + 3^2 + 4^2 = 30.$$\n\nThis is the [[csmath.sum-notation|summation sign]], the Greek capital letter sigma. The record is read “the sum of i squared for i from 1 to 4”. Below the sign stand the index i and its starting value, above the sign the end value, and to the right the general form of a term. To unroll the record, put i = 1 into the term, then i = 2 and so on up to the end value, and add the results.\n\nThe name of the index does not affect the sum: $\\sum_{k=1}^{4} k^2$ is the same sum. The number of terms is “end − start + 1”: $\\sum_{i=3}^{10}$ has 10 − 3 + 1 = 8 of them. In the same way the [[csmath.product-notation|product sign]] ∏, the capital pi, multiplies its terms, which are called factors here: $\\prod_{i=1}^{4} i = 1 \\cdot 2 \\cdot 3 \\cdot 4 = 24$.',
    ),
    check('read', [
      mcq(
        'csmath.sums-products.read-aloud',
        bi('Как прочитать запись Σ 2ᵏ (k от 0 до 3) и чему она равна?', 'How is Σ 2ᵏ (k from 0 to 3) read, and what does it equal?'),
        options(
          [bi('Сумма двух в степени k по k от 0 до 3: 1 + 2 + 4 + 8 = 15', 'The sum of two to the power k for k from 0 to 3: 1 + 2 + 4 + 8 = 15'), bi('Верно: индекс k принимает значения 0, 1, 2 и 3, каждое значение даёт слагаемое 2ᵏ, и четыре слагаемых в сумме дают 15.', 'Right: the index k takes the values 0, 1, 2 and 3, each value gives a term 2ᵏ, and the four terms add up to 15.')],
          [bi('Сумма по k от 0 до 3: 2 + 4 + 8 = 14', 'The sum for k from 0 to 3: 2 + 4 + 8 = 14'), bi('Слагаемое при k = 0 тоже входит в сумму, и оно равно 2⁰ = 1.', 'The term at k = 0 is included too: 2⁰ = 1.')],
          [bi('Два в степени суммы чисел от 0 до 3: 2⁶ = 64', 'Two to the power of the sum of 0 to 3: 2⁶ = 64'), bi('Знак суммы складывает слагаемые 2ᵏ, а не показатели.', 'The summation sign adds the terms 2ᵏ, not the exponents.')],
        ),
        { concepts: ['csmath.sum-notation'] },
      ),
    ]),
    text(
      'worked',
      'Разберём пример: $\\sum_{i=1}^{5} (2i - 1)$. Разворачиваем по шагам: при i = 1 слагаемое равно 1, при i = 2 оно равно 3, а дальше идут 5, 7 и 9. Сумма 1 + 3 + 5 + 7 + 9 равна 25. Заметьте, что 25 = 5²; сумма первых n нечётных чисел всегда равна n², и в модуле 4 вы это докажете.\n\nДва правила позволяют считать, не разворачивая всё. Постоянный множитель выносится за знак суммы: $\\sum c \\cdot a_i = c \\sum a_i$. Сумму двух слагаемых можно разбить на две суммы: $\\sum (a_i + b_i) = \\sum a_i + \\sum b_i$. Например, $\\sum_{i=1}^{5}(2i - 1) = 2\\sum_{i=1}^{5} i - \\sum_{i=1}^{5} 1 = 2 \\cdot 15 - 5 = 25$. Обратите внимание на последнее слагаемое: сумма пяти единиц равна 5, а не 1.',
      'Here is a worked example: $\\sum_{i=1}^{5} (2i - 1)$. Unroll it step by step: at i = 1 the term is 1, at i = 2 it is 3, then 5, 7, 9. The sum 1 + 3 + 5 + 7 + 9 = 25. Notice that 25 = 5²; the sum of the first n odd numbers is always n², and in module 4 you will prove it.\n\nTwo rules let you compute without unrolling everything. A constant factor comes out of the sign: $\\sum c \\cdot a_i = c \\sum a_i$. A sum of two terms splits into two sums: $\\sum (a_i + b_i) = \\sum a_i + \\sum b_i$. For example, $\\sum_{i=1}^{5}(2i - 1) = 2\\sum_{i=1}^{5} i - \\sum_{i=1}^{5} 1 = 2 \\cdot 15 - 5 = 25$. Note the last term: the sum of five ones is 5, not 1.',
    ),
    check('why-ones', [
      mcq(
        'csmath.sums-products.why-five',
        bi('В разобранном примере Σ 1 (i от 1 до 5) = 5. Почему не 1?', 'In the worked example Σ 1 (i from 1 to 5) = 5. Why not 1?'),
        options(
          [bi('1 повторяется пять раз', '1 is repeated five times'), bi('Слагаемое 1 повторяется при каждом i от 1 до 5, то есть пять раз.', 'The term 1 repeats for each i from 1 to 5, that is five times.')],
          [bi('Потому что индекс заканчивается на 5', 'Because the index ends at 5'), bi('Это совпадение: в сумме Σ 1 (i от 3 до 5) индекс тоже заканчивается на 5, а сумма равна 3.', 'A coincidence: in Σ 1 (i from 3 to 5) the index also ends at 5, but the sum is 3.')],
          [bi('Потому что 1 + 1 = 5 в такой записи', 'Because 1 + 1 = 5 in such notation'), bi('Знак суммы не меняет арифметику: он только перечисляет слагаемые.', 'The summation sign does not change arithmetic: it only lists the terms.')],
        ),
        { concepts: ['csmath.sum-notation'] },
      ),
    ]),
    task({
      id: 'sum-cubes',
      title: bi('Разверните сумму', 'Unroll the sum'),
      prompt: bi('Вычислите $\\sum_{i=2}^{5} (3i + 1)$.', 'Compute $\\sum_{i=2}^{5} (3i + 1)$.'),
      spec: {
        type: 'number',
        value: '46',
        exact: true,
        mistakes: [
          { id: 'from-one', answer: '50', why: bi('Индекс начинается с 2, поэтому слагаемое 3·1 + 1 = 4 не входит: 7 + 10 + 13 + 16 = 46.', 'The index starts at 2, so the term 3·1 + 1 = 4 is not included: 7 + 10 + 13 + 16 = 46.') },
          { id: 'one-once', answer: '43', why: bi('Единица прибавляется при каждом i, то есть четыре раза, а не один.', 'The 1 is added for each i, four times, not once.') },
        ],
      },
    }),
    task({
      id: 'product',
      title: bi('Произведение', 'A product'),
      prompt: bi('Вычислите $\\prod_{k=1}^{4} \\dfrac{k+1}{k}$.', 'Compute $\\prod_{k=1}^{4} \\dfrac{k+1}{k}$.'),
      spec: {
        type: 'number',
        value: '5',
        exact: true,
        mistakes: [{ id: 'sum', answer: '73/12', why: bi('Вы сложили дроби 2/1 + 3/2 + 4/3 + 5/4, а знак ∏ их перемножает, и тогда числитель каждой дроби сокращается со знаменателем следующей.', 'That is the sum of 2/1 + 3/2 + 4/3 + 5/4, while ∏ multiplies them: each numerator cancels the next denominator.') }],
        hints: [bi('Выпишите четыре дроби и посмотрите, что сокращается.', 'Write out the four fractions and see what cancels.')],
      },
    }),
    task({
      id: 'count-terms',
      title: bi('Число слагаемых', 'The number of terms'),
      prompt: bi('Сколько слагаемых в сумме $\\sum_{j=7}^{31} j^2$?', 'How many terms are in the sum $\\sum_{j=7}^{31} j^2$?'),
      spec: { type: 'number', value: '25', exact: true, mistakes: [{ id: 'minus', answer: '24', why: bi('Входят оба конца, 7 и 31: число слагаемых 31 − 7 + 1.', 'Both ends, 7 and 31, are included: the number of terms is 31 − 7 + 1.') }] },
    }),
    formula('log-product', '\\ln \\prod_{i=1}^{n} a_i = \\sum_{i=1}^{n} \\ln a_i', bi('Логарифм произведения — сумма логарифмов, записанная новыми знаками', 'The logarithm of a product is the sum of logarithms, written with the new signs')),
    ...only(
      ['experienced'],
      text(
        'experienced',
        'Формула выше — причина, по которой в машинном обучении максимизируют сумму логарифмов вероятностей, а не их произведение: произведение тысяч чисел меньше единицы уходит в ноль раньше, чем компьютер успевает его записать, а сумма логарифмов остаётся обычным числом.',
        'The formula above is the reason machine learning maximises a sum of log-probabilities rather than their product: a product of thousands of numbers below one sinks to zero before the computer can store it, while the sum of logarithms stays an ordinary number.',
      ),
    ),
    quiz('exit', [
      math(
        'csmath.sums-products.exit-sum',
        bi('Вычислите $\\sum_{i=1}^{3} i \\cdot 10^{i}$.', 'Compute $\\sum_{i=1}^{3} i \\cdot 10^{i}$.'),
        { type: 'number', value: '3210', exact: true, mistakes: [{ id: 'no-i', answer: '1110', why: bi('Каждое слагаемое умножено на свой номер i: 10 + 200 + 3000.', 'Each term is multiplied by its index i: 10 + 200 + 3000.') }] },
        { concepts: ['csmath.sum-notation'] },
      ),
      mcq(
        'csmath.sums-products.exit-next',
        bi('В следующем уроке Python посчитает сумму Σ i (i от 1 до 100) сам. Что в программе будет соответствовать индексу i?', 'In the next lesson Python computes Σ i (i from 1 to 100) by itself. What in the program will correspond to the index i?'),
        options(
          [bi('Переменная, которая по очереди принимает значения от 1 до 100', 'A variable that takes the values from 1 to 100 in turn'), bi('Верно: индекс суммы пробегает значения по очереди, и в программе так же ведёт себя переменная цикла.', 'Right: the index of a sum runs over its values in turn, and a loop variable in a program behaves the same way.')],
          [bi('Готовый ответ 5050', 'The ready answer 5050'), bi('5050 — результат суммы, а индекс пробегает значения, из которых она складывается.', '5050 is the result of the sum, while the index runs over the values it is made of.')],
          [bi('Число 100', 'The number 100'), bi('Число 100 — только конечное значение индекса, а сам индекс пробегает все значения от 1 до 100.', '100 is only the end value of the index, while the index itself runs over all the values from 1 to 100.')],
        ),
      ),
    ]),
  ],
};

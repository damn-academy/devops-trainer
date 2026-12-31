// The level check of part 0 (plan §4.1): eight tasks, three of them key
// (compute a logarithm and a power, find a domain, read a sum written with ∑
// and compute it). The tasks are new: none repeats a lesson or exam task.

import { bi } from '../../../core/i18n';
import type { PlacementTask } from '../../../core/types';
import { math, mcq, options } from '../shared';

export const M00_PLACEMENT: PlacementTask[] = [
  {
    id: 'csmath.p0.log-power',
    level: 'intermediate',
    key: true,
    concepts: ['csmath.logarithm', 'csmath.power'],
    kind: 'quiz',
    item: math('csmath.p0.log-power-q', bi('Вычислите $\\log_3 81 + 4^{-1/2}$.', 'Compute $\\log_3 81 + 4^{-1/2}$.'), { type: 'number', value: '9/2', mistakes: [{ id: 'minus-two', answer: '2', why: bi('$4^{-1/2} = 1/\\sqrt{4} = 1/2$, а не −2.', '$4^{-1/2} = 1/\\sqrt{4} = 1/2$, not −2.') }] }),
  },
  {
    id: 'csmath.p0.domain',
    level: 'intermediate',
    key: true,
    concepts: ['csmath.domain', 'csmath.root'],
    kind: 'quiz',
    item: math('csmath.p0.domain-q', bi('Найдите область определения функции $f(x) = \\sqrt{x + 1} + \\dfrac{1}{x - 3}$. Запишите её промежутками.', 'Find the domain of $f(x) = \\sqrt{x + 1} + \\dfrac{1}{x - 3}$. Write it as intervals.'), { type: 'interval', value: '[-1, 3) U (3, inf)', mistakes: [{ id: 'no-hole', answer: '[-1, inf)', why: bi('При x = 3 знаменатель дроби равен нулю, поэтому 3 исключается.', 'At x = 3 the denominator of the fraction is zero, so 3 is left out.') }] }),
  },
  {
    id: 'csmath.p0.sum',
    level: 'intermediate',
    key: true,
    concepts: ['csmath.sum-notation'],
    kind: 'quiz',
    item: math('csmath.p0.sum-q', bi('Вычислите $\\sum_{k=2}^{5} k(k - 1)$.', 'Compute $\\sum_{k=2}^{5} k(k - 1)$.'), { type: 'number', value: '40', exact: true, mistakes: [{ id: 'squares', answer: '54', why: bi('54 — это сумма k², а слагаемое здесь k(k − 1): 2·1 + 3·2 + 4·3 + 5·4 = 40.', '54 is the sum of k², but the term here is k(k − 1): 2·1 + 3·2 + 4·3 + 5·4 = 40.') }] }),
  },
  {
    id: 'csmath.p0.months',
    level: 'intermediate',
    key: false,
    concepts: ['csmath.logarithm', 'csmath.exponent-growth'],
    kind: 'quiz',
    item: math('csmath.p0.months-q', bi('Население посёлка растёт на 5\u00a0% в год. Через сколько полных лет оно впервые превысит удвоенное нынешнее население?', 'A village’s population grows by 5\u00a0% a year. After how many whole years will it first be more than twice what it is now?'), { type: 'number', value: '15', exact: true, mistakes: [{ id: 'linear', answer: '20', why: bi('20 лет вышло бы при прибавлении 5\u00a0% от начального числа каждый год, но население растёт умножением, поэтому нужно решить 1,05ⁿ > 2, откуда n > ln 2 / ln 1,05 ≈ 14,2.', '20 years would come from adding 5\u00a0% of the initial number each year; growth is by multiplying: 1.05ⁿ > 2, n > ln 2 / ln 1.05 ≈ 14.2.') }] }),
  },
  {
    id: 'csmath.p0.quadratic',
    level: 'intermediate',
    key: false,
    concepts: ['csmath.quadratic'],
    kind: 'quiz',
    item: math('csmath.p0.quadratic-q', bi('Решите уравнение $2x^2 - 3x - 2 = 0$. Ответ запишите множеством.', 'Solve $2x^2 - 3x - 2 = 0$. Write the answer as a set.'), { type: 'set', value: ['2', '-1/2'], mistakes: [{ id: 'no-a', answer: '{4, -1}', why: bi('В формуле корней делят на 2a = 4, а не на 2.', 'The root formula divides by 2a = 4, not by 2.') }] }),
  },
  {
    id: 'csmath.p0.ln',
    level: 'intermediate',
    key: false,
    concepts: ['csmath.natural-log', 'csmath.euler-number'],
    kind: 'quiz',
    item: math('csmath.p0.ln-q', bi('Упростите $e^{2 \\ln 3}$.', 'Simplify $e^{2 \\ln 3}$.'), { type: 'number', value: '9', exact: true, mistakes: [{ id: 'six', answer: '6', why: bi('$2 \\ln 3 = \\ln 3^2 = \\ln 9$, поэтому выходит 9, а не 2·3.', '$2 \\ln 3 = \\ln 3^2 = \\ln 9$, so the result is 9, not 2·3.') }] }),
  },
  {
    id: 'csmath.p0.binary',
    level: 'intermediate',
    key: false,
    concepts: ['csmath.binary'],
    kind: 'quiz',
    item: math('csmath.p0.binary-q', bi('Сколько цифр в двоичной записи числа 1000?', 'How many digits does the binary notation of 1000 have?'), { type: 'number', value: '10', exact: true, mistakes: [{ id: 'four', answer: '4', why: bi('Четыре цифры у числа 1000 в десятичной записи. В двоичной записи цифр больше: 2⁹ = 512 ≤ 1000 < 1024 = 2¹⁰, поэтому двоичных цифр 10.', '1000 has 4 digits in decimal; 2⁹ = 512 ≤ 1000 < 1024 = 2¹⁰, so it has 10 binary digits.') }] }),
  },
  {
    id: 'csmath.p0.circle',
    level: 'intermediate',
    key: false,
    concepts: ['csmath.sine-cosine', 'csmath.angle-radian'],
    kind: 'quiz',
    item: mcq(
      'csmath.p0.circle-q',
      bi('Чему равен $\\cos(3\\pi/2)$?', 'What is $\\cos(3\\pi/2)$?'),
      options('0', ['−1', bi('−1 — это синус 3π/2: точка на трёх четвертях оборота стоит в (0; −1).', '−1 is the sine of 3π/2: the point at three quarters of a turn stands at (0; −1).')], ['1', bi('Косинус равен 1 при угле 0, а при угле 3π/2 точка стоит внизу окружности, на вертикальной оси, и её горизонтальная координата равна 0.', 'cos 0 = 1; at 3π/2 the point is at the bottom of the circle, on the vertical axis.')]),
    ),
  },
];

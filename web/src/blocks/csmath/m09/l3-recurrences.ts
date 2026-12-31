// Lesson «Рекуррентности» of module 9. The tiles of a path open the lesson:
// splitting the tilings by the first tile gives f(n) = f(n − 1) + f(n − 2).
// Then Fibonacci's rabbits, the definition of a recurrence, the
// characteristic equation of a linear recurrence of second order and the
// closed form of the Fibonacci numbers.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { CO } from './kit';
import * as G from './problems/gen';
import { FIB_SUM } from './proofs';

export const RECURRENCES: Lesson = {
  id: 'csmath.recurrences',
  block: 'csmath',
  title: bi('Рекуррентности', 'Recurrences'),
  summary: bi(
    'Вы считаете замощения дорожки плитками длины 1 и 2 и видите, что каждое следующее число — сумма двух предыдущих. Затем вы записываете такие правила рекуррентностями и решаете линейные рекуррентности через характеристическое уравнение, вплоть до формулы для чисел Фибоначчи.',
    'You count the tilings of a path with tiles of length 1 and 2 and see that each next number is the sum of the two before it. Then you write such rules as recurrences and solve linear recurrences through the characteristic equation, up to a formula for the Fibonacci numbers.',
  ),
  introduces: ['csmath.recurrence', 'csmath.linear-recurrence'],
  uses: ['csmath.induction', 'csmath.strong-induction', 'csmath.sum-rule', 'csmath.geometric-series', 'csmath.power', 'csmath.python-calc'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, S.levin, CO.fibonacci),
  sections: [
    text(
      'hook',
      'Дорожку длины n мостят плитками длины 1 и 2, без зазоров и наложений, и порядок плиток важен. Дорожку длины 3 можно замостить тремя способами: 1 + 1 + 1, 1 + 2 и 2 + 1. Сколько способов для длины 10? Перебирать их долго, но модель ниже показывает, как каждое число получается из предыдущих.',
      'A path of length n is paved with tiles of length 1 and 2, without gaps or overlaps, and the order of the tiles matters. A path of length 3 can be paved in three ways: 1 + 1 + 1, 1 + 2 and 2 + 1. How many ways are there for length 10? Listing them takes long, but the model below shows how each number comes from the previous ones.',
      'hook',
    ),
    model(
      'tiles',
      'csmath.m09.tiles',
      bi(
        'Модель сама выкладывает все 8 замощений дорожки длины 5 и делит их на две группы по первой плитке. Потом передвиньте отмеченную ручку «Длина дорожки n» на 6: модель спросит, сколько станет способов.',
        'The model lays out all 8 tilings of a path of length 5 and splits them into two groups by the first tile. Then move the marked knob Length of the path n to 6: the model asks how many ways there will be.',
      ),
    ),
    text(
      'what',
      'Обозначим через f(n) число замощений дорожки длины n. Каждое замощение начинается либо с плитки 1, либо с плитки 2, и эти группы не пересекаются. После плитки 1 остаётся дорожка длины n − 1, которую можно замостить f(n − 1) способами; после плитки 2 остаётся дорожка длины n − 2. По правилу суммы\n\nf(n) = f(n − 1) + f(n − 2) при n ≥ 2, а f(0) = 1 и f(1) = 1.\n\nПравило, которое выражает член последовательности через предыдущие, вместе с начальными значениями называют **[[csmath.recurrence|рекуррентным соотношением]]**, или коротко рекуррентностью. Начальные значения нужны обязательно: то же правило с f(0) = 2 и f(1) = 1 даёт другую последовательность 2, 1, 3, 4, 7, 11, … Рекуррентность определяет последовательность однозначно, и это доказывается сильной индукцией: значение при n зависит только от значений при меньших n.\n\nПо рекуррентности числа считаются один за другим: 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89. Дорожку длины 10 можно замостить 89 способами.',
      'Let f(n) be the number of tilings of a path of length n. Every tiling begins either with a tile of 1 or with a tile of 2, and these groups do not overlap. A tile of 1 leaves a path of length n − 1, which can be tiled in f(n − 1) ways; a tile of 2 leaves a path of length n − 2. By the sum rule\n\nf(n) = f(n − 1) + f(n − 2) for n ≥ 2, with f(0) = 1 and f(1) = 1.\n\nA rule that expresses a term of a sequence through the previous ones, together with the initial values, is called a **[[csmath.recurrence|recurrence relation]]**, or a recurrence for short. The initial values are essential: the same rule with f(0) = 2 and f(1) = 1 gives another sequence 2, 1, 3, 4, 7, 11, … A recurrence fixes the sequence uniquely, and strong induction proves it: the value at n depends only on the values at smaller n.\n\nBy the recurrence the numbers are computed one after another: 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89. A path of length 10 can be tiled in 89 ways.',
    ),
    task({ id: 'tiles13', title: bi('Плитки длины 1 и 3', 'Tiles of length 1 and 3'), prompt: bi('Дорожку длины {n} мостят плитками длины 1 и 3, порядок плиток важен. Сколько способов?', 'A path of length {n} is paved with tiles of length 1 and 3, and the order of the tiles matters. How many ways are there?'), gen: G.tiles13 }),
    ...history(
      'history',
      bi('Кролики Фибоначчи', 'Fibonacci’s rabbits'),
      bi('Те же числа получаются в задаче о кроликах из «Книги абака» Леонардо Пизанского, изданной в 1202 году; по прозвищу автора их называют числами Фибоначчи.', 'The same numbers come out of the rabbit problem in the Liber abaci of Leonardo of Pisa, published in 1202; after the author’s nickname they are called the Fibonacci numbers.'),
      bi(
        'Леонардо Пизанский, которого позже прозвали Фибоначчи, издал «Книгу абака» в 1202 году, а второе издание — в 1228-м. Среди задач книги есть такая: человек поместил пару кроликов в место, со всех сторон окружённое стеной; каждый месяц каждая пара рождает новую пару, которая со второго месяца тоже начинает приносить потомство. Сколько пар будет через год? Число пар через месяц равно числу пар в прошлом месяце плюс число новорождённых, а новорождённых столько, сколько пар было два месяца назад. Так получается та же рекуррентность, что у плиток: 1, 1, 2, 3, 5, 8, …',
        'Leonardo of Pisa, later nicknamed Fibonacci, published the Liber abaci in 1202 and a second edition in 1228. Among the problems of the book is this one: a certain man put a pair of rabbits in a place surrounded on all sides by a wall; every month each pair begets a new pair, which from the second month on becomes productive. How many pairs will there be in a year? The number of pairs after a month is the number in the previous month plus the newborn, and there are as many newborn as there were pairs two months earlier. This gives the same recurrence as the tiles: 1, 1, 2, 3, 5, 8, …',
      ),
    ),
    text(
      'linear',
      'Считать члены по одному можно всегда, но для n = 1000 хочется формулу. Для одного важного класса она находится. Рекуррентность вида\n\naₙ = c₁·aₙ₋₁ + c₂·aₙ₋₂\n\nс постоянными c₁ и c₂ называют **[[csmath.linear-recurrence|линейной рекуррентностью]]** второго порядка. Поищем решения вида aₙ = rⁿ, как в сумме степеней одного числа. Подставим: rⁿ = c₁rⁿ⁻¹ + c₂rⁿ⁻². Разделим на rⁿ⁻² и получим квадратное уравнение\n\nr² = c₁r + c₂,\n\nкоторое называют характеристическим уравнением рекуррентности. Если у него два разных корня r₁ и r₂, то любая последовательность A·r₁ⁿ + B·r₂ⁿ тоже удовлетворяет правилу, потому что правило линейно. Остаётся подобрать A и B под начальные значения a₀ и a₁: это два линейных уравнения с двумя неизвестными. Так находится формула для любого решения, ведь рекуррентность и начальные значения определяют последовательность однозначно. Если корень один, r₁ = r₂ = r, решение ищут в виде (A + B·n)·rⁿ.',
      'Computing the terms one by one always works, but for n = 1000 one wants a formula. For one important class it can be found. A recurrence of the form\n\naₙ = c₁·aₙ₋₁ + c₂·aₙ₋₂\n\nwith constant c₁ and c₂ is called a **[[csmath.linear-recurrence|linear recurrence]]** of second order. Let us look for solutions of the form aₙ = rⁿ, as in the sum of the powers of one number. Substitute: rⁿ = c₁rⁿ⁻¹ + c₂rⁿ⁻². Divide by rⁿ⁻² to get the quadratic equation\n\nr² = c₁r + c₂,\n\nwhich is called the characteristic equation of the recurrence. If it has two different roots r₁ and r₂, then every sequence A·r₁ⁿ + B·r₂ⁿ satisfies the rule too, because the rule is linear. It remains to fit A and B to the initial values a₀ and a₁: these are two linear equations in two unknowns. This gives a formula for any solution, since the recurrence and the initial values fix the sequence uniquely. If there is one root, r₁ = r₂ = r, the solution is sought in the form (A + B·n)·rⁿ.',
    ),
    text(
      'example',
      'Решим aₙ = 5aₙ₋₁ − 6aₙ₋₂, a₀ = 2, a₁ = 5. Характеристическое уравнение:\n\nr² = 5r − 6,\nr² − 5r + 6 = 0,\n(r − 2)(r − 3) = 0,\n\nкорни 2 и 3. Ищем aₙ = A·2ⁿ + B·3ⁿ. Из a₀ = 2 получаем A + B = 2, из a₁ = 5 получаем 2A + 3B = 5. Вычтем из второго уравнения удвоенное первое: B = 1, тогда A = 1. Ответ: aₙ = 2ⁿ + 3ⁿ. Проверка: a₂ = 5·5 − 6·2 = 13 и 2² + 3² = 13.\n\nДля плиток уравнение r² = r + 1 даёт корни φ = (1 + √5)/2 ≈ 1,618 и ψ = (1 − √5)/2 ≈ −0,618. Числа Фибоначчи F₀ = 0, F₁ = 1, F₂ = 1, … подчиняются той же рекуррентности, и из начальных значений получается\n\nFₙ = (φⁿ − ψⁿ)/√5.\n\nЭту формулу называют формулой Бине. |ψ| < 1, поэтому ψⁿ быстро исчезает, и Fₙ — ближайшее целое к φⁿ/√5. Число замощений дорожки длины n равно Fₙ₊₁, то есть растёт как Θ(φⁿ): примерно в 1,618 раза с каждой клеткой.',
      'Let us solve aₙ = 5aₙ₋₁ − 6aₙ₋₂, a₀ = 2, a₁ = 5. The characteristic equation:\n\nr² = 5r − 6,\nr² − 5r + 6 = 0,\n(r − 2)(r − 3) = 0,\n\nwith roots 2 and 3. We look for aₙ = A·2ⁿ + B·3ⁿ. From a₀ = 2 we get A + B = 2, from a₁ = 5 we get 2A + 3B = 5. Subtract twice the first equation from the second: B = 1, then A = 1. The answer: aₙ = 2ⁿ + 3ⁿ. A check: a₂ = 5·5 − 6·2 = 13 and 2² + 3² = 13.\n\nFor the tiles the equation r² = r + 1 gives the roots φ = (1 + √5)/2 ≈ 1.618 and ψ = (1 − √5)/2 ≈ −0.618. The Fibonacci numbers F₀ = 0, F₁ = 1, F₂ = 1, … obey the same recurrence, and the initial values give\n\nFₙ = (φⁿ − ψⁿ)/√5.\n\nThis is called Binet’s formula. |ψ| < 1, so ψⁿ fades fast, and Fₙ is the nearest integer to φⁿ/√5. The number of tilings of a path of length n is Fₙ₊₁, so it grows as Θ(φⁿ): about 1.618 times with every cell.',
    ),
    check('tries', [
      math(
        'csmath.recurrences.s0',
        bi('Найдите формулу для aₙ, если aₙ = 4aₙ₋₁ − 3aₙ₋₂, a₀ = 3, a₁ = 5. Степень можно записать знаком «^», например 2^n.', 'Find a formula for aₙ if aₙ = 4aₙ₋₁ − 3aₙ₋₂, a₀ = 3, a₁ = 5. A power may be written with the sign ^, for example 2^n.'),
        { type: 'expr', value: '2 + 3^n', vars: { n: { min: 0, max: 12, int: true } }, mistakes: [
          { id: 'roots', answer: '1 + 3^n', why: bi('Корни 1 и 3 верные, но при n = 0 эта формула даёт 2, а a₀ = 3. Подберите коэффициенты из A + B = 3 и A + 3B = 5.', 'The roots 1 and 3 are right, but at n = 0 this formula gives 2, while a₀ = 3. Fit the coefficients from A + B = 3 and A + 3B = 5.') },
          { id: 'signs', answer: '2 - 3^n', why: bi('Характеристическое уравнение r² = 4r − 3 и корни 1 и 3 верны, но коэффициент при 3ⁿ равен 1: из a₁ = 5 следует A + 3B = 5.', 'The characteristic equation r² = 4r − 3 and the roots 1 and 3 are right, but the coefficient of 3ⁿ is 1: a₁ = 5 gives A + 3B = 5.') },
        ] },
        { concepts: ['csmath.linear-recurrence'] },
      ),
    ]),
    task({ id: 'closed', title: bi('Формула для рекуррентности', 'A formula for a recurrence'), prompt: bi('Найдите формулу для aₙ, если aₙ = {c1}aₙ₋₁ − {c2}aₙ₋₂, a₀ = {a0}, a₁ = {a1}. Степень можно записать знаком «^», например 2^n.', 'Find a formula for aₙ if aₙ = {c1}aₙ₋₁ − {c2}aₙ₋₂, a₀ = {a0}, a₁ = {a1}. A power may be written with the sign ^, for example 2^n.'), gen: G.closedForm }),
    task({ id: 'term', title: bi('Член по рекуррентности', 'A term by the recurrence'), prompt: bi('Последовательность задана так: a₀ = {a0}, a₁ = {a1} и aₙ = {c1}aₙ₋₁ + {c2}aₙ₋₂. Найдите a₆.', 'A sequence is given by a₀ = {a0}, a₁ = {a1} and aₙ = {c1}aₙ₋₁ + {c2}aₙ₋₂. Find a₆.'), gen: G.linearTerm }),
    proof('prove-fib-sum', FIB_SUM.blocks, bi('Сумма чисел Фибоначчи', 'The sum of Fibonacci numbers'), bi('Соберите из блоков доказательство индукцией того, что F₁ + F₂ + … + Fₙ = Fₙ₊₂ − 1. Один блок лишний.', 'Assemble from blocks a proof by induction that F₁ + F₂ + … + Fₙ = Fₙ₊₂ − 1. One block is extra.')),
    ...only(
      ['experienced'],
      text(
        'python',
        'Рекурсивная функция `def f(n): return 1 if n < 2 else f(n - 1) + f(n - 2)` при n = 35 работает секунды: она вызывает себя около 30 миллионов раз, ведь число вызовов само растёт как числа Фибоначчи. Декоратор `@functools.lru_cache(None)` запоминает уже посчитанные значения, и та же функция отвечает мгновенно, делая по одному вызову на каждое n.',
        'The recursive function `def f(n): return 1 if n < 2 else f(n - 1) + f(n - 2)` takes seconds at n = 35: it calls itself about 30 million times, since the number of calls itself grows like the Fibonacci numbers. The decorator `@functools.lru_cache(None)` remembers the values already computed, and the same function answers at once, making one call per n.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.recurrences.exit',
        bi('Рекуррентность aₙ = aₙ₋₁ + 6aₙ₋₂. Какие последовательности ей удовлетворяют?', 'The recurrence aₙ = aₙ₋₁ + 6aₙ₋₂. Which sequences satisfy it?'),
        options(
          [bi('A·3ⁿ + B·(−2)ⁿ при любых A и B', 'A·3ⁿ + B·(−2)ⁿ for any A and B'), bi('Характеристическое уравнение r² = r + 6 имеет корни 3 и −2, а правило линейно, поэтому подходит любая их комбинация.', 'The characteristic equation r² = r + 6 has the roots 3 and −2, and the rule is linear, so any combination of them fits.')],
          [bi('Только 3ⁿ', 'Only 3ⁿ'), bi('(−2)ⁿ тоже подходит: 4 = −2 + 6, и любая комбинация двух решений — решение.', '(−2)ⁿ fits too: 4 = −2 + 6, and any combination of two solutions is a solution.')],
          [bi('A·2ⁿ + B·3ⁿ при любых A и B', 'A·2ⁿ + B·3ⁿ for any A and B'), bi('2 не корень уравнения r² = r + 6: 4 ≠ 8.', '2 is not a root of r² = r + 6: 4 ≠ 8.')],
        ),
        { concepts: ['csmath.linear-recurrence'] },
      ),
    ]),
  ],
};

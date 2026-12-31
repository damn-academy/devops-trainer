// Lesson «Суммы в замкнутом виде» of module 9. The working problem of the
// module (two sorts, n²/2 and 20·n·log₂ n comparisons) opens the lesson; the
// staircase gives 1 + 2 + … + n, the shift trick gives the geometric sum, and
// the books at the table edge bring in the harmonic numbers, which grow
// without limit but only like ln n.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { CO } from './kit';
import * as G from './problems/gen';
import { GEOM } from './proofs';

export const SUMS: Lesson = {
  id: 'csmath.closed-forms',
  block: 'csmath',
  title: bi('Суммы в замкнутом виде', 'Sums in closed form'),
  summary: bi(
    'Вы смотрите, как две одинаковые лестницы из кубиков складываются в прямоугольник, и получаете формулу для 1 + 2 + … + n. Затем вы выводите сумму степеней одного числа и складываете стопку книг на краю стола, где появляются гармонические числа.',
    'You watch two equal staircases of cubes fit into a rectangle and get the formula for 1 + 2 + … + n. Then you derive the sum of the powers of one number and stack books at a table edge, where the harmonic numbers appear.',
  ),
  introduces: ['csmath.closed-form-sum', 'csmath.geometric-series', 'csmath.harmonic-number'],
  uses: ['csmath.sum-notation', 'csmath.power', 'csmath.natural-log', 'csmath.induction', 'csmath.python-calc'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, S.levin, CO.blockStacking),
  sections: [
    text(
      'hook',
      'Есть две сортировки. Первая на списке из n элементов делает n²/2 сравнений, вторая делает 20·n·log₂ n сравнений. На маленьких списках первая быстрее: при n = 100 ей нужно 5000 сравнений, а второй около 13 300. С какого n выигрывает вторая и что будет, если данных станет в тысячу раз больше? Этот модуль отвечает на оба вопроса, а в конце выводит число сравнений сортировки слиянием. Начнём с того, откуда вообще берётся n²/2: сравнений столько, сколько кубиков в лестнице, и модель ниже считает их без сложения по одному.',
      'There are two sorts. On a list of n items the first makes n²/2 comparisons, and the second makes 20·n·log₂ n comparisons. On small lists the first is faster: at n = 100 it needs 5000 comparisons and the second about 13 300. From which n on does the second win, and what happens if there is a thousand times more data? This module answers both questions and ends by deriving the comparisons of merge sort. Let us start with where n²/2 comes from at all: there are as many comparisons as cubes in a staircase, and the model below counts them without adding one by one.',
      'hook',
    ),
    model(
      'staircase',
      'csmath.m09.staircase',
      bi(
        'Модель сама строит лестницу высоты 5, копирует её, переворачивает копию и ставит на лестницу: получается прямоугольник 5 × 6. Потом передвиньте отмеченную ручку «Высота лестницы n» на 10: модель спросит, сколько кубиков в такой лестнице.',
        'The model builds a staircase of height 5, copies it, turns the copy over and puts it on the staircase: the result is a 5 × 6 rectangle. Then move the marked knob Height of the staircase n to 10: the model asks how many cubes such a staircase has.',
      ),
    ),
    text(
      'what',
      'Лестница высоты n содержит 1 + 2 + … + n кубиков, и модель показала, что две такие лестницы складываются в прямоугольник n × (n + 1). Поэтому\n\n1 + 2 + … + n = n(n + 1)/2.\n\nЛевая часть — сумма с многоточием: чтобы её посчитать, нужно n сложений. Правая часть — **[[csmath.closed-form-sum|сумма в замкнутом виде]]**: формула без многоточия и знака ∑, которая считается за несколько действий при любом n. Тот же приём работает без картинки. Запишем сумму дважды, во второй раз задом наперёд, и сложим столбцы: в каждом столбце k + (n + 1 − k) = n + 1, столбцов n, поэтому удвоенная сумма равна n(n + 1).\n\nТеперь видно, откуда n²/2 в рабочей задаче. Простая сортировка сравнивает каждый элемент со всеми, кто стоит после него: первый с n − 1 элементами, второй с n − 2, и так до одного сравнения. Всего (n − 1) + (n − 2) + … + 1 = (n − 1)n/2 сравнений, а это почти n²/2.',
      'A staircase of height n holds 1 + 2 + … + n cubes, and the model showed that two such staircases make an n × (n + 1) rectangle. Therefore\n\n1 + 2 + … + n = n(n + 1)/2.\n\nThe left side is a sum with an ellipsis: computing it takes n additions. The right side is a **[[csmath.closed-form-sum|sum in closed form]]**: a formula without an ellipsis or a ∑ sign that takes a few operations for any n. The same trick works without a picture. Write the sum twice, the second time backwards, and add the columns: every column gives k + (n + 1 − k) = n + 1, there are n columns, so twice the sum is n(n + 1).\n\nNow it is clear where n²/2 in the working problem comes from. A simple sort compares every item with all the items after it: the first with n − 1 items, the second with n − 2, and so on down to one comparison. That is (n − 1) + (n − 2) + … + 1 = (n − 1)n/2 comparisons in all, which is almost n²/2.',
    ),
    task({ id: 'gauss', title: bi('Сумма подряд идущих чисел', 'A sum of consecutive numbers'), prompt: bi('Найдите сумму 1 + 2 + 3 + … + {n}.', 'Find the sum 1 + 2 + 3 + … + {n}.'), gen: G.gaussSum }),
    text(
      'geometric',
      'Вторая сумма, которая встречается в информатике на каждом шагу, — сумма степеней одного числа: 1 + 2 + 4 + … + 2ⁿ или в общем виде S = 1 + q + q² + … + qⁿ. Её называют **[[csmath.geometric-series|геометрической прогрессией]]**, точнее суммой её членов. Приём здесь другой: умножим S на q, и все слагаемые сдвинутся на одну степень вверх:\n\nq·S = q + q² + … + qⁿ + qⁿ⁺¹.\n\nВычтем из этой строки S. Слагаемые от q до qⁿ есть в обеих строках и сокращаются, остаются qⁿ⁺¹ и −1:\n\nq·S − S = qⁿ⁺¹ − 1.\n\nЛевая часть равна (q − 1)·S, и при q ≠ 1 на q − 1 можно разделить:\n\nS = (qⁿ⁺¹ − 1)/(q − 1).\n\nПри q = 2 получается 1 + 2 + 4 + … + 2ⁿ = 2ⁿ⁺¹ − 1: каждая следующая степень двойки на единицу больше суммы всех предыдущих. При q = 1/2 сумма 1 + 1/2 + 1/4 + … + 1/2ⁿ = 2 − 1/2ⁿ остаётся меньше 2 при любом n. Это пригодится в уроке о деревьях рекурсии.',
      'The second sum that appears in computer science at every step is the sum of the powers of one number: 1 + 2 + 4 + … + 2ⁿ, or in general S = 1 + q + q² + … + qⁿ. It is called a **[[csmath.geometric-series|geometric series]]**, the sum of a geometric progression. The trick is different here: multiply S by q, and all terms move one power up:\n\nq·S = q + q² + … + qⁿ + qⁿ⁺¹.\n\nSubtract S from this line. The terms from q to qⁿ are in both lines and cancel, leaving qⁿ⁺¹ and −1:\n\nq·S − S = qⁿ⁺¹ − 1.\n\nThe left side is (q − 1)·S, and for q ≠ 1 we may divide by q − 1:\n\nS = (qⁿ⁺¹ − 1)/(q − 1).\n\nFor q = 2 this gives 1 + 2 + 4 + … + 2ⁿ = 2ⁿ⁺¹ − 1: each next power of two is one more than the sum of all the previous ones. For q = 1/2 the sum 1 + 1/2 + 1/4 + … + 1/2ⁿ = 2 − 1/2ⁿ stays below 2 for every n. This will be useful in the lesson on recursion trees.',
    ),
    task({ id: 'geom', title: bi('Сумма степеней', 'A sum of powers'), prompt: bi('Найдите сумму 1 + {q} + {q}² + … + {last}.', 'Find the sum 1 + {q} + {q}² + … + {last}.'), gen: G.geomSum }),
    proof('prove-geom', GEOM.blocks, bi('Сумма степеней', 'The sum of powers'), bi('Соберите из блоков вывод формулы 1 + q + … + qⁿ = (qⁿ⁺¹ − 1)/(q − 1). Один блок лишний.', 'Assemble from blocks the derivation of 1 + q + … + qⁿ = (qⁿ⁺¹ − 1)/(q − 1). One block is extra.')),
    text(
      'stack',
      'Третья сумма появляется в задаче, которую можно проверить на любом столе. Одинаковые книги кладут стопкой у края стола так, чтобы верхняя выступала за край как можно дальше, а стопка не падала. Может ли верхняя книга оказаться целиком над пустотой? Модель ниже складывает стопку.',
      'The third sum appears in a problem that can be tried on any table. Identical books are stacked at a table edge so that the top one sticks out as far as possible without the stack falling. Can the top book end up wholly over empty space? The model below builds the stack.',
    ),
    model(
      'books',
      'csmath.m09.books',
      bi(
        'Модель сама кладёт три книги, подкладывая каждую новую снизу, и показывает вылет верхней книги: 0,917 длины книги. Потом передвиньте отмеченную ручку «Книг n» на 4: модель спросит, выйдет ли верхняя книга целиком за край.',
        'The model lays three books, putting each new one underneath, and shows the overhang of the top book: 0.917 of a book length. Then move the marked knob Books n to 4: the model asks whether the top book will be wholly past the edge.',
      ),
    ),
    text(
      'harmonic',
      'Стопка держится, пока центр тяжести всех книг над любой книгой лежит над ней самой. Поэтому верхняя книга выступает над второй на 1/2, две верхние над третьей на 1/4, три верхние над четвёртой на 1/6, а k верхних книг над следующей на 1/(2k). Вылет n книг равен\n\n1/2 + 1/4 + 1/6 + … + 1/(2n) = (1 + 1/2 + 1/3 + … + 1/n)/2.\n\nСумму Hₙ = 1 + 1/2 + … + 1/n называют n-м **[[csmath.harmonic-number|гармоническим числом]]**. Для неё нет формулы в замкнутом виде, но есть хорошая оценка. Сгруппируем слагаемые между степенями двойки: 1/2; 1/3 + 1/4; от 1/5 до 1/8; от 1/9 до 1/16 и так далее. В группе от 1/(2ʲ⁻¹ + 1) до 1/2ʲ слагаемых 2ʲ⁻¹, и каждое не меньше 1/2ʲ, поэтому сумма группы не меньше 1/2. Отсюда H(2ᵏ) ≥ 1 + k/2: гармонические числа растут без предела, и стопка книг может выступать за край сколь угодно далеко.\n\nРастут они медленно. Точнее, Hₙ больше натурального логарифма ln n, но не больше ln n + 1: H₁₀ ≈ 2,93, а ln 10 ≈ 2,30. Четыре книги уже дают вылет 25/24, больше длины книги, а для вылета в две длины нужна 31 книга.',
      'The stack holds as long as the centre of mass of all the books above any book lies over that book. So the top book sticks out 1/2 over the second, the top two stick out 1/4 over the third, the top three 1/6 over the fourth, and the top k books 1/(2k) over the next one. The overhang of n books is\n\n1/2 + 1/4 + 1/6 + … + 1/(2n) = (1 + 1/2 + 1/3 + … + 1/n)/2.\n\nThe sum Hₙ = 1 + 1/2 + … + 1/n is called the n-th **[[csmath.harmonic-number|harmonic number]]**. It has no closed form, but it has a good estimate. Group the terms between powers of two: 1/2; 1/3 + 1/4; from 1/5 to 1/8; from 1/9 to 1/16 and so on. The group from 1/(2ʲ⁻¹ + 1) to 1/2ʲ has 2ʲ⁻¹ terms, each at least 1/2ʲ, so the sum of the group is at least 1/2. Hence H(2ᵏ) ≥ 1 + k/2: the harmonic numbers grow without limit, and a stack of books can stick out past the edge as far as you like.\n\nThey grow slowly. More precisely, Hₙ is greater than the natural logarithm ln n but at most ln n + 1: H₁₀ ≈ 2.93, and ln 10 ≈ 2.30. Four books already give an overhang of 25/24, more than a book length, and an overhang of two lengths needs 31 books.',
    ),
    check('tries', [
      math(
        'csmath.closed-forms.s0',
        bi('Чему равно гармоническое число H₄ = 1 + 1/2 + 1/3 + 1/4? Запишите его дробью.', 'What is the harmonic number H₄ = 1 + 1/2 + 1/3 + 1/4? Write it as a fraction.'),
        { type: 'number', value: '25/12', exact: true, mistakes: [
          { id: 'overhang', answer: '25/24', why: bi('25/24 — вылет четырёх книг, то есть H₄/2. Само гармоническое число вдвое больше.', '25/24 is the overhang of four books, that is H₄/2. The harmonic number itself is twice as large.') },
          { id: 'denoms', answer: '4/10', why: bi('Дроби не складывают, складывая числители и знаменатели. Приведите к общему знаменателю 12: 12/12 + 6/12 + 4/12 + 3/12.', 'Fractions are not added by adding numerators and denominators. Bring them to the common denominator 12: 12/12 + 6/12 + 4/12 + 3/12.') },
        ] },
        { concepts: ['csmath.harmonic-number'] },
      ),
      math(
        'csmath.closed-forms.s1',
        bi('Сколько файлов длиной от 0 до 10 бит включительно? Файлов длины k бит 2ᵏ.', 'How many files are there of length from 0 to 10 bits inclusive? There are 2ᵏ files of k bits.'),
        { type: 'number', value: '2047', exact: true, mistakes: [
          { id: 'top', answer: '1024', why: bi('1024 = 2¹⁰ — только файлы длины 10. Нужна сумма 1 + 2 + … + 2¹⁰ = 2¹¹ − 1.', '1024 = 2¹⁰ is only the files of length 10. The sum 1 + 2 + … + 2¹⁰ = 2¹¹ − 1 is needed.') },
          { id: 'off', answer: '2048', why: bi('2¹¹ на единицу больше суммы: 1 + 2 + … + 2¹⁰ = 2¹¹ − 1.', '2¹¹ is one more than the sum: 1 + 2 + … + 2¹⁰ = 2¹¹ − 1.') },
        ] },
        { concepts: ['csmath.geometric-series'] },
      ),
    ]),
    ...history(
      'history',
      bi('Наклонная стопка', 'The leaning stack'),
      bi('Задачу о стопке разбирали в учебниках механики ещё в середине XIX века; в 1955 году её популяризовала статья «The Leaning Tower of Lire» в American Journal of Physics.', 'The stacking problem was treated in mechanics textbooks as early as the mid-19th century; in 1955 it was popularised by the article “The Leaning Tower of Lire” in the American Journal of Physics.'),
      bi(
        'Задачу о стопке одинаковых брусков, которые выступают за край, разбирали в учебниках механики ещё в середине XIX века: на них ссылаются Патерсон, Перес, Торуп, Уинклер и Цвик в работе 2007 года «Maximum overhang». Широкую известность ей принесла статья Джонсона «The Leaning Tower of Lire» в American Journal of Physics 1955 года. Последовательность чисел книг, которые нужны для вылета в 1, 2, 3, 4 длины, начинается так: 4, 31, 227, 1674. Если разрешить класть несколько книг на одном уровне, вылет растёт намного быстрее: как раз это исследовали Патерсон и соавторы.',
        'The problem of a stack of identical blocks sticking out past an edge was treated in mechanics textbooks as early as the mid-19th century: Paterson, Peres, Thorup, Winkler and Zwick cite them in their 2007 paper “Maximum overhang”. It became widely known through Johnson’s article “The Leaning Tower of Lire” in the American Journal of Physics in 1955. The numbers of books needed for an overhang of 1, 2, 3 and 4 lengths begin like this: 4, 31, 227, 1674. If several books may lie on one level, the overhang grows much faster: that is what Paterson and his co-authors studied.',
      ),
    ),
    ...only(
      ['experienced'],
      text(
        'python',
        'Гармонические числа удобно проверять точными дробями: `from fractions import Fraction` и `sum(Fraction(1, k) for k in range(1, 5))` дают `Fraction(25, 12)`. Сравнение с логарифмом: `sum(1 / k for k in range(1, 10**6 + 1)) - math.log(10**6)` возвращает около 0,5772.',
        'Harmonic numbers are easy to check with exact fractions: `from fractions import Fraction` and `sum(Fraction(1, k) for k in range(1, 5))` give `Fraction(25, 12)`. A comparison with the logarithm: `sum(1 / k for k in range(1, 10**6 + 1)) - math.log(10**6)` returns about 0.5772.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.closed-forms.exit',
        bi('Почему стопка книг может выступать за край стола сколь угодно далеко, хотя каждая новая книга добавляет всё меньше?', 'Why can a stack of books stick out past the table edge as far as you like, although each new book adds less and less?'),
        options(
          [bi('Сумма 1 + 1/2 + 1/3 + … растёт без предела: каждая группа слагаемых между степенями двойки даёт не меньше 1/2', 'The sum 1 + 1/2 + 1/3 + … grows without limit: every group of terms between powers of two gives at least 1/2'), bi('Добавки малы, но групп по 1/2 становится сколько угодно много.', 'The additions are small, but there are as many groups of 1/2 as you like.')],
          [bi('Каждая новая книга добавляет к вылету одно и то же', 'Each new book adds the same amount to the overhang'), bi('Добавки убывают: 1/2, 1/4, 1/6, …', 'The additions shrink: 1/2, 1/4, 1/6, …')],
          [bi('Это неверно: вылет никогда не превышает длины одной книги', 'This is false: the overhang never exceeds one book length'), bi('Четыре книги дают вылет 25/24, больше длины книги.', 'Four books give an overhang of 25/24, more than a book length.')],
        ),
        { concepts: ['csmath.harmonic-number'] },
      ),
    ]),
  ],
};

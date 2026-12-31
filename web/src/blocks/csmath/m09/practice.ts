// Practice lessons of module 9: the problems book (csmath.m09.problems:
// twenty generated tasks mixed together and three «find the error»), the
// proof workshop (csmath.m09.proofs), the lab «Сравнения сортировки
// слиянием» (csmath.m09.lab-recurrence) and the final lesson, where the
// working problem about two sorts is gathered in one place.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { MathGenerator } from '../../../engine/mathcheck/gen';
import { S, both } from '../sources';
import { code, howto, math, mcq, options, proof, quiz, task, text, toExam } from '../shared';
import { CO } from './kit';
import * as G from './problems/gen';
import { FIB_SUM, FIND_CONST_CASE, FIND_MASTER_CASE, FIND_TERMS_CASE, GAUSS, GEOM, HARMONIC, MERGE_EXACT } from './proofs';
import { LAB_REC_BEGINNER, LAB_REC_EXPERIENCED } from './tasks';

// ── problems book ──

const g = (id: string, prompt: Bi, gen: MathGenerator, title: Bi): Section => task({ id, title, prompt, gen });
const P = (n: number, ru: string, en: string) => bi(`Задача ${n}. ${ru}`, `Problem ${n}. ${en}`);
const POW = bi(' Степень можно записать знаком «^», например 2^n.', ' A power may be written with the sign ^, for example 2^n.');
const withPow = (b: Bi): Bi => bi(b.ru + POW.ru, b.en + POW.en);

const PROBLEMS: Section[] = [
  g('p01', bi('Найдите сумму {a} + {b} + {c} + … + {last}, в которой каждое следующее слагаемое больше предыдущего на одно и то же число.', 'Find the sum {a} + {b} + {c} + … + {last}, in which each next term exceeds the previous one by the same number.'), G.arithSum, P(1, 'Сумма с постоянным шагом', 'A sum with a constant step')),
  g('p02', bi('Сколько сравнений в худшем случае делает сортировка слиянием на {n} элементах, если W(1) = 0 и W(n) = W(⌊n/2⌋) + W(⌈n/2⌉) + n − 1?', 'How many comparisons does merge sort make in the worst case on {n} items if W(1) = 0 and W(n) = W(⌊n/2⌋) + W(⌈n/2⌉) + n − 1?'), G.mergeWorstGen, P(2, 'Худший случай слияния', 'The worst case of merging')),
  g('p03', bi('Найдите сумму {c} + {cq} + {cq2} + … + {last}, в которой каждое следующее слагаемое во столько же раз больше предыдущего.', 'Find the sum {c} + {cq} + {cq2} + … + {last}, in which each next term is the same number of times larger than the previous one.'), G.geomScaled, P(3, 'Сумма с постоянным множителем', 'A sum with a constant factor')),
  g('p04', bi('С какого наименьшего натурального n выполнено n² > {c}n + {d}?', 'From which least natural n does n² > {c}n + {d} hold?'), G.crossover, P(4, 'Квадрат обгоняет', 'The square overtakes')),
  g('p05', bi('Сколько строк из нулей и единиц длины {n} не содержат двух единиц подряд?', 'How many strings of zeros and ones of length {n} contain no two ones in a row?'), G.noTwoOnes, P(5, 'Без двух единиц подряд', 'No two ones in a row')),
  g('p06', bi('Найдите сумму 1 + 3 + 5 + … + {last}.', 'Find the sum 1 + 3 + 5 + … + {last}.'), G.oddSum, P(6, 'Нечётные числа', 'Odd numbers')),
  g('p07', bi('Двоичный поиск на n элементах делает T(n) = T(n/2) + 1 вызовов, T(1) = 1. Сколько вызовов он делает при n = {n}?', 'Binary search on n items makes T(n) = T(n/2) + 1 calls, T(1) = 1. How many calls does it make at n = {n}?'), G.binSearch, P(7, 'Двоичный поиск', 'Binary search')),
  g('p08', bi('Сколькими способами можно заплатить {S} монетами достоинством {coins}, если монет каждого вида сколько угодно, а порядок не важен?', 'In how many ways can {S} be paid with coins of values {coins} if there are as many coins of each kind as needed and order does not matter?'), G.coins, P(8, 'Размен', 'Change')),
  g('p09', bi('Найдите сумму 1 + 2 + 3 + … + {n}.', 'Find the sum 1 + 2 + 3 + … + {n}.'), G.gaussSum, P(9, 'Подряд идущие числа', 'Consecutive numbers')),
  g('p10', withPow(bi('Найдите формулу для aₙ, если aₙ = {c1}aₙ₋₁ − {c2}aₙ₋₂, a₀ = {a0}, a₁ = {a1}.', 'Find a formula for aₙ if aₙ = {c1}aₙ₋₁ − {c2}aₙ₋₂, a₀ = {a0}, a₁ = {a1}.')), G.closedForm, P(10, 'Формула для рекуррентности', 'A formula for a recurrence')),
  g('p11', bi('Число шагов алгоритма равно {f}, и на входе из n элементов он работает {T} с. Сколько секунд он будет работать на входе, который больше в {mRu}?', 'An algorithm does {f} steps and runs for {T} s on an input of n items. How many seconds will it run on an input {m} times larger?'), G.scaleQuadratic, P(11, 'Данных стало больше', 'More data')),
  g('p12', bi('Найдите коэффициент при x{kUp} в 1/((1 − {a}x)(1 − {b}x)).', 'Find the coefficient of x{kUp} in 1/((1 − {a}x)(1 − {b}x)).'), G.twoGeom, P(12, 'Произведение рядов', 'A product of series')),
  g('p13', bi('Дорожку длины {n} мостят плитками длины 1 и 3, порядок плиток важен. Сколько способов?', 'A path of length {n} is paved with tiles of length 1 and 3, and the order of the tiles matters. How many ways are there?'), G.tiles13, P(13, 'Плитки 1 и 3', 'Tiles 1 and 3')),
  g('p14', bi('T(1) = 1 и T(n) = {a}·T(n/2) + n. Найдите T({n}).', 'T(1) = 1 and T(n) = {a}·T(n/2) + n. Find T({n}).'), G.dcExact, P(14, 'Значение рекуррентности', 'A value of a recurrence')),
  g('p15', bi('Найдите сумму 1 + {q} + {q}² + … + {last}.', 'Find the sum 1 + {q} + {q}² + … + {last}.'), G.geomSum, P(15, 'Сумма степеней', 'A sum of powers')),
  g('p16', bi('Последовательность задана так: a₀ = {a0}, a₁ = {a1} и aₙ = {c1}aₙ₋₁ + {c2}aₙ₋₂. Найдите a₆.', 'A sequence is given by a₀ = {a0}, a₁ = {a1} and aₙ = {c1}aₙ₋₁ + {c2}aₙ₋₂. Find a₆.'), G.linearTerm, P(16, 'Член по рекуррентности', 'A term by the recurrence')),
  g('p17', bi('С какого наименьшего натурального n выполнено неравенство {a}n² + {c}n ≤ {C}n²?', 'From which least natural n does the inequality {a}n² + {c}n ≤ {C}n² hold?'), G.threshold, P(17, 'Порог', 'The threshold')),
  g('p18', bi('Алгоритм делит задачу размера n на {a} частей размера n/{b}, пока части не станут размера 1. Сколько вызовов на частях размера 1, если n = {n}?', 'An algorithm splits a problem of size n into {a} parts of size n/{b} until the parts have size 1. How many calls on parts of size 1 are there if n = {n}?'), G.leaves, P(18, 'Листья', 'Leaves')),
  g('p19', bi('Найдите коэффициент при x{kUp} в ряде 1/(1 − x − x²) = 1 + x + 2x² + 3x³ + …', 'Find the coefficient of x{kUp} in the series 1/(1 − x − x²) = 1 + x + 2x² + 3x³ + …'), G.fibCoef, P(19, 'Коэффициент ряда', 'A coefficient of a series')),
  quiz('p20', [
    mcq(
      'csmath.m09.problems.p20',
      bi('Задача 20. Алгоритм делит задачу на три части втрое меньшего размера и тратит n на деление и сборку: T(n) = 3T(n/3) + n. Чему равно T(n)?', 'Problem 20. An algorithm splits a problem into three parts a third of the size and spends n on splitting and assembling: T(n) = 3T(n/3) + n. What is T(n)?'),
      options(
        [bi('Θ(n log n)', 'Θ(n log n)'), bi('a = 3 = bᵈ = 3¹: все уровни делают по n, уровней log₃ n.', 'a = 3 = bᵈ = 3¹: every level does n, and there are log₃ n levels.')],
        [bi('Θ(n)', 'Θ(n)'), bi('Θ(n) было бы, если бы работа убывала от уровня к уровню, а здесь уровни равны.', 'Θ(n) would hold if the work shrank from level to level, but here the levels are equal.')],
        [bi('Θ(n²)', 'Θ(n²)'), bi('Листьев n в степени log₃ 3 = n, а не n²: работа к листьям не растёт.', 'There are n to the power log₃ 3 = n leaves, not n²: the work does not grow towards the leaves.')],
      ),
      { concepts: ['csmath.master-theorem'] },
    ),
  ], P(20, 'Три части', 'Three parts')),
];

export const PROBLEMS_LESSON: Lesson = {
  id: 'csmath.m09.problems',
  block: 'csmath',
  title: bi('Задачник модуля 9', 'Problems of module 9'),
  summary: bi('Двадцать задач на весь модуль вперемешку: суммы в замкнутом виде, сравнение роста, рекуррентности, деревья рекурсии и производящие функции, — и три чужих доказательства с ошибкой.', 'Twenty problems on the whole module, mixed: sums in closed form, comparing growth, recurrences, recursion trees and generating functions, and three proofs by someone else with an error.'),
  introduces: [],
  uses: ['csmath.closed-form-sum', 'csmath.geometric-series', 'csmath.harmonic-number', 'csmath.asymptotic-notation', 'csmath.recurrence', 'csmath.linear-recurrence', 'csmath.divide-and-conquer-recurrence', 'csmath.master-theorem', 'csmath.generating-function'],
  previews: ['csmath.series'],
  tier: 'core',
  minutes: 70,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'intro',
      'Задачи идут вперемешку, и в каждой сначала нужно понять, что перед вами. Сумма с многоточием? Ищите замкнутый вид: пары слагаемых, сдвиг на множитель или известную формулу. Правило, которое выражает число через предыдущие? Выпишите первые члены и, если правило линейное, решите характеристическое уравнение. Задача делится на части? Нарисуйте дерево вызовов и сравните число вызовов a с bᵈ. Если задача не получается, кнопка «Другой вариант» даёт новые числа.',
      'The problems are mixed, and in each you first need to see what is in front of you. A sum with an ellipsis? Look for a closed form: pairs of terms, a shift by a factor or a known formula. A rule that expresses a number through previous ones? Write down the first terms and, if the rule is linear, solve the characteristic equation. A problem that splits into parts? Draw the call tree and compare the number of calls a with bᵈ. If a problem does not work out, the Another variant button gives new numbers.',
      'try',
    ),
    ...PROBLEMS,
    text(
      'find-intro',
      'Последние три задачи — чужие доказательства. В каждом выберите первый неверный шаг и причину, по которой он неверен: из списка или своими словами.',
      'The last three problems are proofs by someone else. In each, choose the first wrong step and the reason it is wrong: from the list or in your own words.',
      'explain',
    ),
    proof('f1', FIND_TERMS_CASE, bi('Задача 21. Найдите ошибку', 'Problem 21. Find the error')),
    proof('f2', FIND_CONST_CASE, bi('Задача 22. Найдите ошибку', 'Problem 22. Find the error')),
    proof('f3', FIND_MASTER_CASE, bi('Задача 23. Найдите ошибку', 'Problem 23. Find the error')),
  ],
};

// ── workshop ──

const BLOCKS_HOWTO = howto(
  'blocks-howto',
  'Строки доказательства перемешаны, и среди них есть лишние. Кнопка «Добавить в доказательство» переносит строку вниз, а стрелки ↑ и ↓ меняют её место. «Проверить» показывает первую строку, которая стоит не на месте или не подходит. Засчитывается любой порядок, в котором каждая строка стоит после строк, на которые опирается.',
  'The lines of the proof are shuffled, and some are extra. The Add to the proof button moves a line down, and the arrows ↑ and ↓ change its place. Check shows the first line that is out of place or does not fit. Any order in which every line stands after the lines it rests on is accepted.',
);
const STEPS_HOWTO = howto(
  'steps-howto',
  'В пошаговом режиме для каждого шага выберите утверждение, обоснование и номера шагов, на которые он опирается. Обоснование «по определению», «по лемме» или «по правилу» требует выбрать, какое именно определение, лемма или правило имеется в виду; их список стоит над полем доказательства.',
  'In the step mode, for every step choose the statement, the justification and the numbers of the steps it rests on. The justification “by definition”, “by a lemma” or “by a rule” requires choosing which definition, lemma or rule is meant; their list stands above the proof field.',
);

export const PROOFS_LESSON: Lesson = {
  id: 'csmath.m09.proofs',
  block: 'csmath',
  title: bi('Мастерская доказательств модуля 9', 'Proof workshop of module 9'),
  summary: bi('Пять доказательств: сумма степеней сдвигом, сумма подряд идущих чисел парами, рост гармонических чисел группировкой, сумма чисел Фибоначчи индукцией и точное число сравнений сортировки слиянием индукцией. Сначала из блоков, потом шагами с обоснованиями.', 'Five proofs: the sum of powers by a shift, the sum of consecutive numbers by pairs, the growth of the harmonic numbers by grouping, the sum of Fibonacci numbers by induction and the exact number of comparisons of merge sort by induction. First from blocks, then in steps with justifications.'),
  introduces: [],
  uses: ['csmath.closed-form-sum', 'csmath.geometric-series', 'csmath.harmonic-number', 'csmath.recurrence', 'csmath.divide-and-conquer-recurrence', 'csmath.induction', 'csmath.proof-writing'],
  tier: 'core',
  minutes: 55,
  math: true,
  sources: both(S.mcs, S.proofBlocks),
  sections: [
    text(
      'intro',
      'Первые три доказательства — преобразования сумм: сумму умножают на знаменатель и вычитают, записывают задом наперёд и складывают, разбивают на группы и оценивают каждую группу. Последние два — индукция по рекуррентности: база берёт начальное значение, а шаг подставляет предположение индукции в правило рекуррентности.',
      'The first three proofs transform sums: a sum is multiplied by its ratio and subtracted, written backwards and added, split into groups with each group estimated. The last two are inductions on a recurrence: the base takes the initial value, and the step substitutes the induction hypothesis into the rule of the recurrence.',
      'explain',
    ),
    BLOCKS_HOWTO,
    proof('w1', GAUSS.blocks, bi('Доказательство 1. Сумма подряд идущих чисел', 'Proof 1. The sum of consecutive numbers'), bi('Соберите из блоков доказательство равенства 1 + 2 + … + n = n(n + 1)/2. Один блок лишний.', 'Assemble from blocks the proof of 1 + 2 + … + n = n(n + 1)/2. One block is extra.')),
    proof('w2', HARMONIC.blocks, bi('Доказательство 2. Гармонические числа растут', 'Proof 2. The harmonic numbers grow'), bi('Соберите из блоков доказательство того, что H(2ᵏ) ≥ 1 + k/2. Один блок лишний.', 'Assemble from blocks the proof that H(2ᵏ) ≥ 1 + k/2. One block is extra.')),
    STEPS_HOWTO,
    proof('w3', GEOM.steps, bi('Доказательство 3. Сумма степеней', 'Proof 3. The sum of powers'), bi('Запишите шагами вывод формулы 1 + q + … + qⁿ = (qⁿ⁺¹ − 1)/(q − 1) при q ≠ 1.', 'Write in steps the derivation of 1 + q + … + qⁿ = (qⁿ⁺¹ − 1)/(q − 1) for q ≠ 1.')),
    proof('w4', FIB_SUM.steps, bi('Доказательство 4. Сумма чисел Фибоначчи', 'Proof 4. The sum of Fibonacci numbers'), bi('Запишите шагами доказательство индукцией того, что F₁ + F₂ + … + Fₙ = Fₙ₊₂ − 1.', 'Write in steps a proof by induction that F₁ + F₂ + … + Fₙ = Fₙ₊₂ − 1.')),
    proof('w5', MERGE_EXACT.steps, bi('Доказательство 5. Сравнения сортировки слиянием', 'Proof 5. The comparisons of merge sort'), bi('Запишите шагами доказательство индукцией того, что при T(1) = 0 и T(n) = 2T(n/2) + n выполнено T(2ᵏ) = k·2ᵏ.', 'Write in steps a proof by induction that T(1) = 0 and T(n) = 2T(n/2) + n give T(2ᵏ) = k·2ᵏ.')),
  ],
};

// ── lab ──

export const LAB_LESSON: Lesson = {
  id: 'csmath.m09.lab-recurrence',
  block: 'csmath',
  title: bi('Лабораторная: сравнения сортировки слиянием', 'Lab: the comparisons of merge sort'),
  summary: bi('Вы пишете на Python сортировку слиянием, которая считает свои сравнения, и функцию, которая считает наибольшее возможное число сравнений по рекуррентности. Проверка сравнивает обе функции с эталоном и измеряет, что сортировка растёт как n log n.', 'You write in Python a merge sort that counts its comparisons and a function that computes the largest possible number of comparisons by the recurrence. The check compares both functions with a reference and measures that the sort grows like n log n.'),
  introduces: [],
  uses: ['csmath.divide-and-conquer-recurrence', 'csmath.recurrence', 'csmath.asymptotic-notation', 'csmath.python-calc'],
  tier: 'core',
  minutes: 45,
  sources: both(S.pythonTutorial, CO.mergeSort),
  sections: [
    text(
      'task',
      'В уроке о методе «разделяй и властвуй» число сравнений сортировки слиянием выведено из рекуррентности. Здесь вы проверите вывод на настоящей программе: сортировка сама посчитает свои сравнения, а функция `worst` посчитает по рекуррентности, сколько их может быть в худшем случае. Если обе функции написаны верно, ни один список не потребует больше сравнений, чем говорит `worst`, а на списке, где половины при каждом слиянии перемежаются, число сравнений совпадёт с ней.',
      'In the lesson on divide and conquer the number of comparisons of merge sort was derived from the recurrence. Here you test the derivation on a real program: the sort counts its own comparisons, and the function `worst` computes by the recurrence how many there can be in the worst case. If both functions are right, no list needs more comparisons than `worst` says, and on a list where the halves interleave at every merge, the number of comparisons equals it.',
      'try',
    ),
    howto(
      'editor-howto',
      'Кнопка «Запустить» выполняет код, «Проверить» запускает все проверки: правила о рекурсии и о запрете встроенной `sorted`, примеры, сравнение `merge_sort_count` с эталоном на 120 списках, которые проверка составляет сама, с проверкой границы `worst`, сравнение `worst` с эталоном на 100 числах и измерение того, как время сортировки растёт с длиной списка. Если проверка находит список, на котором функция ошибается, она показывает его.',
      'The Run button runs the code, and Check runs every check: the rules about recursion and about not using the built-in `sorted`, examples, a comparison of `merge_sort_count` with a reference on 120 lists that the check makes up itself, with a check of the `worst` bound, a comparison of `worst` with a reference on 100 numbers and a measurement of how the time of the sort grows with the length of the list. If the check finds a list on which a function is wrong, it shows that list.',
    ),
    code('lab-b', LAB_REC_BEGINNER, { levels: ['beginner'] }),
    code('lab-x', LAB_REC_EXPERIENCED, { levels: ['intermediate', 'experienced'] }),
    text(
      'after',
      'Вызовите `worst(10**6)`: получится 18951425, то же число, что даёт формула n·⌈log₂ n⌉ − 2 в степени ⌈log₂ n⌉ + 1 при n = 10⁶. Это меньше 10⁶·log₂ 10⁶ ≈ 1,99·10⁷: слияние иногда кончается раньше, когда одна половина уже исчерпана.',
      'Call `worst(10**6)`: you get 18951425, the same number that the formula n·⌈log₂ n⌉ − 2 to the power ⌈log₂ n⌉ + 1 gives at n = 10⁶. This is less than 10⁶·log₂ 10⁶ ≈ 1.99·10⁷: a merge sometimes ends early, when one half is already used up.',
      'review',
    ),
  ],
};

// ── final ──

export const FINAL_LESSON: Lesson = {
  id: 'csmath.m09.final',
  block: 'csmath',
  title: bi('Итог модуля 9', 'Module 9 summary'),
  summary: bi('Рабочая задача о двух сортировках собрана целиком. Затем четыре вопроса о суммах, росте и рекуррентностях.', 'The working problem about two sorts is put together in full. Then four questions about sums, growth and recurrences.'),
  introduces: [],
  uses: ['csmath.closed-form-sum', 'csmath.geometric-series', 'csmath.asymptotic-notation', 'csmath.linear-recurrence', 'csmath.master-theorem', 'csmath.generating-function'],
  tier: 'core',
  minutes: 20,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'recap',
      'Вернёмся к рабочей задаче. Первая сортировка сравнивает каждый элемент со всеми следующими и делает (n − 1)n/2, почти n²/2 сравнений: это сумма 1 + 2 + … + (n − 1) в замкнутом виде. Вторая делает 20·n·log₂ n сравнений. Множитель 20 делает её медленнее на коротких списках, но n² растёт быстрее n log n, и со списков из 336 элементов вторая выигрывает. Если данных станет в тысячу раз больше, с 10⁶ до 10⁹ элементов, время первой вырастет в миллион раз, с 500 секунд почти до 16 лет, а время второй примерно в 1500 раз, с 0,4 секунды до 10 минут. Сортировка слиянием описывается рекуррентностью T(n) = 2T(n/2) + n: в её дереве вызовов все уровни делают по n, уровней log₂ n, и T(n) = n·log₂ n при n = 2ᵏ. Точное число сравнений в худшем случае при n = 10⁶ равно 18 951 425: примерно в двадцать раз меньше, чем 20·n·log₂ n, но тот же порядок роста Θ(n log n).',
      'Let us return to the working problem. The first sort compares every item with all the following ones and makes (n − 1)n/2, almost n²/2 comparisons: this is the sum 1 + 2 + … + (n − 1) in closed form. The second makes 20·n·log₂ n comparisons. The factor 20 makes it slower on short lists, but n² grows faster than n log n, and from lists of 336 items on the second wins. If there is a thousand times more data, from 10⁶ to 10⁹ items, the time of the first grows a million times, from 500 seconds to almost 16 years, and the time of the second about 1500 times, from 0.4 seconds to 10 minutes. Merge sort is described by the recurrence T(n) = 2T(n/2) + n: in its call tree every level does n, there are log₂ n levels, and T(n) = n·log₂ n at n = 2ᵏ. The exact number of comparisons in the worst case at n = 10⁶ is 18 951 425: about twenty times fewer than 20·n·log₂ n, but the same order of growth Θ(n log n).',
      'review',
    ),
    quiz('final-quiz', [
      math('csmath.m09.final-geom', bi('Найдите сумму 1 + 3 + 9 + … + 3⁶.', 'Find the sum 1 + 3 + 9 + … + 3⁶.'), { type: 'number', value: '1093', exact: true, mistakes: [{ id: 'next', answer: '2187', why: bi('2187 = 3⁷ — это 2·S + 1. По формуле S = (3⁷ − 1)/(3 − 1) = 1093.', '2187 = 3⁷ is 2·S + 1. By the formula S = (3⁷ − 1)/(3 − 1) = 1093.') }] }, { concepts: ['csmath.geometric-series'] }),
      math('csmath.m09.final-rec', bi('aₙ = 3aₙ₋₁ − 2aₙ₋₂, a₀ = 0, a₁ = 1. Найдите a₁₀.', 'aₙ = 3aₙ₋₁ − 2aₙ₋₂, a₀ = 0, a₁ = 1. Find a₁₀.'), { type: 'number', value: '1023', exact: true, mistakes: [{ id: 'pow', answer: '1024', why: bi('Корни уравнения r² = 3r − 2 равны 1 и 2, и из начальных значений aₙ = 2ⁿ − 1, поэтому a₁₀ = 1023, а не 2¹⁰.', 'The roots of r² = 3r − 2 are 1 and 2, and the initial values give aₙ = 2ⁿ − 1, so a₁₀ = 1023, not 2¹⁰.') }] }, { concepts: ['csmath.linear-recurrence'] }),
      mcq(
        'csmath.m09.final-master',
        bi('T(n) = 4T(n/2) + n. Чему равно T(n)?', 'T(n) = 4T(n/2) + n. What is T(n)?'),
        options(
          [bi('Θ(n²)', 'Θ(n²)'), bi('a = 4 > bᵈ = 2: работа растёт к листьям, а листьев n в степени log₂ 4 = n².', 'a = 4 > bᵈ = 2: the work grows towards the leaves, and there are n to the power log₂ 4 = n² leaves.')],
          [bi('Θ(n log n)', 'Θ(n log n)'), bi('Так было бы при двух вызовах, а их четыре.', 'That would be the case with two calls, but there are four.')],
          [bi('Θ(n)', 'Θ(n)'), bi('Θ(n) было бы, если бы работа сосредоточилась в корне, но a > bᵈ.', 'Θ(n) would hold if the work sat in the root, but a > bᵈ.')],
        ),
        { concepts: ['csmath.master-theorem'] },
      ),
      mcq(
        'csmath.m09.final-growth',
        bi('Какая из функций растёт быстрее всех при больших n?', 'Which of the functions grows fastest for large n?'),
        options(
          [bi('2ⁿ', '2ⁿ'), bi('Показательная функция обгоняет любую степень: уже при n = 30 2ⁿ больше миллиарда, а n¹⁰ обгоняет только при n около 59.', 'An exponential function overtakes any power: at n = 30 2ⁿ already exceeds a billion, and it overtakes n¹⁰ from about n = 59.')],
          [bi('n¹⁰', 'n¹⁰'), bi('n¹⁰ быстрее при малых n, но 2ⁿ обгоняет её и дальше уходит вперёд.', 'n¹⁰ is faster for small n, but 2ⁿ overtakes it and pulls ahead.')],
          [bi('1000·n log n', '1000·n log n'), bi('Множитель 1000 не меняет порядка роста n log n.', 'The factor 1000 does not change the order of growth of n log n.')],
        ),
        { concepts: ['csmath.asymptotic-notation'] },
      ),
    ]),
    toExam('to-exam', 'csmath.exam.m09', 'В экзамене модуля пять заданий: формула для линейной рекуррентности второго порядка, порядок роста рекуррентности «разделяй и властвуй», сумма в замкнутом виде, доказательство индукцией шагами и задание, которого не было в уроках. Ответ можно записывать числом или выражением, например 2^n + 3 (знак ^ означает степень).', 'The module exam has five tasks: a formula for a linear recurrence of second order, the order of growth of a divide-and-conquer recurrence, a sum in closed form, a proof by induction in steps and a task the lessons did not cover. An answer may be written as a number or as an expression, such as 2^n + 3 (the sign ^ means a power).'),
  ],
};

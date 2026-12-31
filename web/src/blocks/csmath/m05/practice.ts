// Practice lessons of module 5: the problems book (csmath.m05.problems:
// sixteen generated tasks mixed together and two «find the error»), the
// proof workshop (csmath.m05.proofs), the lab «Алгоритм Евклида и
// коэффициенты Безу» (csmath.m05.lab-euclid) and the final lesson, where the
// working problem of the module returns.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { MathGenerator } from '../../../engine/mathcheck/gen';
import { S, both } from '../sources';
import { code, howto, math, mcq, options, proof, quiz, task, text, toExam } from '../shared';
import { NTS } from './kit';
import * as G from './problems/gen';
import { COMBO, CONSEC, EUCLID_STEP, FIND_COMPOSITE_CASE, FIND_EUCLID_N_CASE, INFINITE, PRIME_DIV, UNIQUE } from './proofs';
import { LAB_EUCLID_BEGINNER, LAB_EUCLID_EXPERIENCED } from './tasks';

// ── problems book ──

const g = (id: string, prompt: Bi, gen: MathGenerator, title: Bi): Section => task({ id, title, prompt, gen });

const PROBLEMS: Section[] = [
  g('p01', bi('Найдите НОД({a}, {b}).', 'Find gcd({a}, {b}).'), G.gcdPair, bi('Задача 1. НОД', 'Problem 1. The gcd')),
  g('p02', bi('Разделите {a} на {b} с остатком по теореме и запишите пару (q, r) через запятую.', 'Divide {a} by {b} with remainder according to the theorem and write the pair (q, r) separated by a comma.'), G.divNeg, bi('Задача 2. Деление отрицательного числа', 'Problem 2. Dividing a negative number')),
  g('p03', bi('Разложите {n} на простые и запишите показатели при 2, 3, 5 и 7 через запятую.', 'Factor {n} into primes and write the exponents of 2, 3, 5 and 7 separated by commas.'), G.factorExps, bi('Задача 3. Разложение', 'Problem 3. Factorization')),
  g('p04', bi('Два светофора переключаются: первый каждые {a} секунд, второй каждые {b}. Сейчас они переключились одновременно. Через сколько секунд это случится снова?', 'Two traffic lights switch: the first every {a} seconds, the second every {b}. They have just switched together. After how many seconds will that happen again?'), G.signals, bi('Задача 4. Светофоры', 'Problem 4. Traffic lights')),
  g('p05', bi('Найдите целые x и y, для которых {a}·x + {b}·y = НОД({a}, {b}). Запишите их через запятую.', 'Find integers x and y with {a}·x + {b}·y = gcd({a}, {b}). Write them separated by a comma.'), G.bezoutPair, bi('Задача 5. Коэффициенты Безу', 'Problem 5. Bézout coefficients')),
  g('p06', bi('Сколько простых чисел не превосходят {N}?', 'How many primes do not exceed {N}?'), G.primeCountSmall, bi('Задача 6. Простые до N', 'Problem 6. Primes up to N')),
  g('p07', bi('Кружки на {A} и {B} литров без делений. Какой самый маленький положительный объём ими можно отмерить?', 'Jugs of {A} and {B} litres without marks. What is the smallest positive amount they can measure?'), G.jugSmallest, bi('Задача 7. Кружки', 'Problem 7. Jugs')),
  g('p08', bi('Найдите НОК({a}, {b}).', 'Find lcm({a}, {b}).'), G.lcmPair, bi('Задача 8. НОК', 'Problem 8. The lcm')),
  g('p09', bi('Сколько делений с остатком сделает алгоритм Евклида на паре ({a}, {b}), считая последнее?', 'How many divisions with remainder does the Euclidean algorithm make on the pair ({a}, {b}), counting the last one?'), G.euclidCount, bi('Задача 9. Шаги алгоритма', 'Problem 9. Steps of the algorithm')),
  g('p10', bi('a = {a}, b = {b}. Найдите НОД(a, b) числом.', 'a = {a}, b = {b}. Find gcd(a, b) as a number.'), G.gcdFactored, bi('Задача 10. НОД по разложениям', 'Problem 10. The gcd from factorizations')),
  g('p11', bi('Два зубчатых колеса сцеплены: у первого {t1} зубцов, у второго {t2}. На обоих отмечено по зубцу, и сейчас метки касаются. Сколько оборотов сделает первое колесо, прежде чем метки снова коснутся?', 'Two gears mesh: the first has {t1} teeth and the second {t2}. One tooth on each is marked, and the marks touch now. How many turns does the first gear make before the marks touch again?'), G.gears, bi('Задача 11. Шестерёнки', 'Problem 11. Gears')),
  g('p12', bi('Найдите целые x и y, для которых {a}·x + {b}·y = {c}. Запишите их через запятую.', 'Find integers x and y with {a}·x + {b}·y = {c}. Write them separated by a comma.'), G.linearSolve, bi('Задача 12. Уравнение в целых числах', 'Problem 12. An equation in integers')),
  g('p13', bi('Найдите наименьший делитель числа {n}, больший 1.', 'Find the smallest divisor of {n} greater than 1.'), G.smallestDivisor, bi('Задача 13. Простое или нет', 'Problem 13. Prime or not')),
  g('p14', bi('Известно, что НОД({a}, {b}) = {g}. Найдите НОК({a}, {b}).', 'It is known that gcd({a}, {b}) = {g}. Find lcm({a}, {b}).'), G.gcdTimesLcm, bi('Задача 14. НОД и НОК', 'Problem 14. The gcd and the lcm')),
  g('p15', bi('Решетом ищут все простые до {N}. Каким будет последнее простое, кратные которого ещё нужно вычёркивать?', 'The sieve looks for all primes up to {N}. What is the last prime whose multiples still have to be crossed out?'), G.sieveLast, bi('Задача 15. Где остановить решето', 'Problem 15. Where to stop the sieve')),
  g('p16', bi('Оцените число простых до N = {N} по формуле N / ln N; ответ принимается с точностью до процента.', 'Estimate the number of primes up to N = {N} by the formula N / ln N; the answer is accepted to within one percent.'), G.pntEstimate, bi('Задача 16. Оценка числа простых', 'Problem 16. Estimating the number of primes')),
];

export const PROBLEMS_LESSON: Lesson = {
  id: 'csmath.m05.problems',
  block: 'csmath',
  title: bi('Задачник модуля 5', 'Problems of module 5'),
  summary: bi('Шестнадцать задач на весь модуль вперемешку: НОД и НОК, деление с остатком, коэффициенты Безу, кружки, разложение на простые и решето, — и два чужих доказательства с ошибкой. Числа в задачах у каждого ученика свои.', 'Sixteen problems on the whole module, mixed together: the gcd and the lcm, division with remainder, Bézout coefficients, jugs, prime factorization and the sieve, and two proofs by someone else that contain a mistake. Every learner gets their own numbers.'),
  introduces: [],
  uses: ['csmath.division-theorem', 'csmath.gcd', 'csmath.lcm', 'csmath.euclid-algorithm', 'csmath.bezout', 'csmath.extended-euclid', 'csmath.fundamental-theorem-arithmetic', 'csmath.sieve', 'csmath.prime-distribution'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'intro',
      'Задачи идут вперемешку, чтобы по виду задачи приходилось решать, какой приём нужен: алгоритм Евклида, таблица расширенного алгоритма, разложение на простые или решето. Задачи про светофоры, кружки и шестерёнки сначала нужно перевести на язык НОД и НОК. Если задача не выходит, кнопка «Другой вариант» даст те же действия с другими числами.',
      'The problems are mixed, so that the look of a problem tells you which method it needs: the Euclidean algorithm, the table of the extended algorithm, prime factorization or the sieve. The problems about traffic lights, jugs and gears must first be translated into the language of the gcd and the lcm. If a problem does not work out, the Another variant button gives the same steps with other numbers.',
      'try',
    ),
    ...PROBLEMS,
    text(
      'find-intro',
      'Последние две задачи — чужие доказательства. В каждом выберите первый неверный шаг и причину, по которой он неверен: из списка или своими словами.',
      'The last two problems are proofs by someone else. In each, choose the first wrong step and the reason it is wrong: from the list or in your own words.',
      'explain',
    ),
    proof('f1', FIND_COMPOSITE_CASE, bi('Задача 17. Найдите ошибку', 'Problem 17. Find the error')),
    proof('f2', FIND_EUCLID_N_CASE, bi('Задача 18. Найдите ошибку', 'Problem 18. Find the error')),
  ],
};

// ── workshop ──

const BLOCKS_HOWTO = howto(
  'blocks-howto',
  'Строки доказательства перемешаны, и среди них есть лишние. Кнопка «Добавить в доказательство» переносит строку вниз, а стрелки ↑ и ↓ меняют её место. «Проверить» показывает первую строку, которая стоит не на месте или не годится. Годится любой порядок, в котором каждая строка стоит после тех, на которые опирается.',
  'The lines of the proof are shuffled, and some are extra. The Add to the proof button moves a line down, and the arrows ↑ and ↓ change its place. Check shows the first line that is out of place or does not fit. Any order in which every line stands after the lines it rests on is accepted.',
);
const STEPS_HOWTO = howto(
  'steps-howto',
  'В пошаговом режиме для каждого шага выберите утверждение, обоснование и номера шагов, на которые он опирается. Обоснование «по определению» или «по лемме» требует выбрать, какое определение или лемма имеется в виду; их список стоит над полем доказательства.',
  'In the step mode, for every step choose the statement, the justification and the numbers of the steps it rests on. The justification “by definition” or “by a lemma” requires choosing which definition or lemma is meant; their list stands above the proof field.',
);

const WORKSHOP: [string, Parameters<typeof proof>[1], Bi, Bi][] = [
  ['w1', CONSEC.blocks, bi('Доказательство 1. Соседние числа', 'Proof 1. Consecutive numbers'), bi('Соберите из блоков доказательство того, что НОД(n, n + 1) = 1 для каждого n ≥ 1. Одна строка лишняя.', 'Assemble from blocks the proof that gcd(n, n + 1) = 1 for every n ≥ 1. One line is extra.')],
  ['w2', UNIQUE.steps, bi('Доказательство 2. Единственность остатка', 'Proof 2. Uniqueness of the remainder'), bi('Запишите шагами доказательство того, что частное и остаток в теореме о делении единственны.', 'Write in steps the proof that the quotient and the remainder in the division theorem are unique.')],
  ['w3', EUCLID_STEP.steps, bi('Доказательство 3. Шаг алгоритма Евклида', 'Proof 3. The step of the Euclidean algorithm'), bi('Запишите шагами доказательство того, что при a = b·q + r общие делители пар (a, b) и (b, r) совпадают.', 'Write in steps the proof that for a = b·q + r the pairs (a, b) and (b, r) have the same common divisors.')],
  ['w4', COMBO.steps, bi('Доказательство 4. Числа вида a·x + b·y', 'Proof 4. Numbers of the form a·x + b·y'), bi('Запишите шагами доказательство того, что каждое число a·x + b·y делится на НОД(a, b).', 'Write in steps the proof that every number a·x + b·y is divisible by gcd(a, b).')],
  ['w5', PRIME_DIV.blocks, bi('Доказательство 5. Лемма Евклида', 'Proof 5. Euclid’s lemma'), bi('Соберите из блоков доказательство того, что простое, которое делит произведение и не делит первый множитель, делит второй. Одна строка лишняя.', 'Assemble from blocks the proof that a prime dividing a product and not dividing the first factor divides the second. One line is extra.')],
  ['w6', PRIME_DIV.steps, bi('Доказательство 6. Лемма Евклида шагами', 'Proof 6. Euclid’s lemma in steps'), bi('Запишите то же доказательство шагами, выбирая обоснования: определение простого числа, соотношение Безу и замкнутость целых чисел.', 'Write the same proof in steps, choosing the justifications: the definition of a prime, Bézout’s identity and the closure of the integers.')],
  ['w7', INFINITE.steps, bi('Доказательство 7. Бесконечность простых', 'Proof 7. Infinitely many primes'), bi('Запишите шагами доказательство Евклида того, что простых бесконечно много.', 'Write in steps Euclid’s proof that there are infinitely many primes.')],
];

export const PROOFS_LESSON: Lesson = {
  id: 'csmath.m05.proofs',
  block: 'csmath',
  title: bi('Мастерская доказательств модуля 5', 'Proof workshop of module 5'),
  summary: bi('Семь доказательств о делимости: соседние числа, единственность остатка, шаг алгоритма Евклида, числа вида a·x + b·y, лемма Евклида в двух видах и бесконечность простых. Часть собирается из блоков, часть пишется шагами с обоснованиями.', 'Seven proofs about divisibility: consecutive numbers, uniqueness of the remainder, the step of the Euclidean algorithm, numbers of the form a·x + b·y, Euclid’s lemma in two forms, and the infinitude of primes. Some are assembled from blocks, and some are written in steps with justifications.'),
  introduces: [],
  uses: ['csmath.division-theorem', 'csmath.gcd', 'csmath.euclid-algorithm', 'csmath.bezout', 'csmath.fundamental-theorem-arithmetic', 'csmath.divisibility', 'csmath.contradiction-proof', 'csmath.proof-writing'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(S.mcs, NTS.elementsVII30, NTS.elementsIX20, S.proofBlocks),
  sections: [
    text(
      'intro',
      'Доказательства идут от коротких к длинным. В каждом из них есть одна главная идея, и её стоит назвать себе до того, как собирать строки: разность делится на общий делитель; кратное b строго между −b и b — только 0; соотношение Безу, умноженное на b; число, которое на 1 больше произведения. Лемма Евклида встречается дважды: сначала из блоков, затем шагами, где нужно указать, на что опирается каждый переход.',
      'The proofs go from short to long. Each has one main idea, and it is worth naming it to yourself before assembling the lines: a difference is divisible by a common divisor; the only multiple of b strictly between −b and b is 0; Bézout’s identity multiplied by b; a number one greater than a product. Euclid’s lemma comes twice: first from blocks, then in steps, where you must state what each link rests on.',
      'explain',
    ),
    BLOCKS_HOWTO,
    proof(WORKSHOP[0][0], WORKSHOP[0][1], WORKSHOP[0][2], WORKSHOP[0][3]),
    STEPS_HOWTO,
    ...WORKSHOP.slice(1, 4).map(([id, c, title, prompt]) => proof(id, c, title, prompt)),
    proof(WORKSHOP[4][0], WORKSHOP[4][1], WORKSHOP[4][2], WORKSHOP[4][3]),
    ...WORKSHOP.slice(5).map(([id, c, title, prompt]) => proof(id, c, title, prompt)),
  ],
};

// ── lab ──

export const LAB_LESSON: Lesson = {
  id: 'csmath.m05.lab-euclid',
  block: 'csmath',
  title: bi('Лабораторная: алгоритм Евклида и коэффициенты Безу', 'Lab: the Euclidean algorithm and Bézout coefficients'),
  summary: bi('Вы пишете на Python функции `gcd`, `lcm` и `egcd` без модуля `math`. Проверка сверяет их с эталоном на 2000 случайных пар, проверяет соотношение Безу для каждой возвращённой тройки и убеждается, что число шагов растёт как логарифм.', 'You write the Python functions `gcd`, `lcm` and `egcd` without the `math` module. The check compares them with a reference on 2000 random pairs, verifies Bézout’s identity for every returned triple and makes sure the number of steps grows like a logarithm.'),
  introduces: [],
  uses: ['csmath.euclid-algorithm', 'csmath.extended-euclid', 'csmath.bezout', 'csmath.lcm', 'csmath.python-calc'],
  tier: 'core',
  minutes: 45,
  sources: both(S.pythonTutorial, S.pythonMath),
  sections: [
    text(
      'task',
      'В уроках «НОД и алгоритм Евклида» и «Соотношение Безу и расширенный алгоритм» вы провели алгоритм Евклида и его расширенный вариант на бумаге. Теперь они станут программой. Функция `gcd` повторяет деление с остатком, пока второе число не станет нулём; `lcm` получается из неё по формуле НОД·НОК = a·b; `egcd` ведёт таблицу строк (r, x, y) и возвращает последнюю строку с ненулевым r. Проверка не знает, какие именно x и y вы вернёте, ведь их бесконечно много: она проверяет, что a·x + b·y равно НОД. Кроме того, проверка подаст `gcd` пары вида (n, 2) для n до 64 000: алгоритм с делением справится за два шага, а вариант с вычитанием сделает десятки тысяч.',
      'In the lessons “The gcd and the Euclidean algorithm” and “Bézout’s identity and the extended algorithm” you carried out the Euclidean algorithm and its extended version on paper. Now they become a program. The function `gcd` repeats division with remainder until the second number becomes zero; `lcm` follows from it by the formula gcd·lcm = a·b; `egcd` keeps the table of rows (r, x, y) and returns the last row with nonzero r. The check does not know which x and y you will return, since there are infinitely many: it checks that a·x + b·y equals the gcd. Besides, the check gives `gcd` pairs of the form (n, 2) for n up to 64 000: the algorithm with division manages in two steps, while the version with subtraction makes tens of thousands.',
      'try',
    ),
    howto(
      'editor-howto',
      'Кнопка «Запустить» выполняет код, «Проверить» запускает все проверки: правила оформления кода, примеры для `gcd` и `lcm`, 2000 случайных пар для `gcd` и для `egcd`, 500 для `lcm` и замер роста числа шагов. Если проверка нашла пару, на которой функция ошибается, она покажет эту пару.',
      'The Run button runs the code, and Check runs every check: the rules on the shape of the code, examples for `gcd` and `lcm`, 2000 random pairs for `gcd` and for `egcd`, 500 for `lcm`, and a measurement of how the number of steps grows. If the check finds a pair on which a function is wrong, it shows that pair.',
    ),
    code('lab-b', LAB_EUCLID_BEGINNER, { levels: ['beginner'] }),
    code('lab-x', LAB_EUCLID_EXPERIENCED, { levels: ['intermediate', 'experienced'] }),
    text(
      'after',
      'Посмотрите, что вернула ваша `egcd` для пары (21, 15): скорее всего, (3, −2, 3), то есть тот же рецепт, что в таблице урока «Соотношение Безу и расширенный алгоритм». Но верна и тройка (3, 3, −4), и любая (3, −2 + 5k, 3 − 7k). Поэтому проверка сравнивает не числа, а свойство, и это обычный приём, когда у задачи много верных ответов: проверять ответ по определению, а не по образцу.',
      'Look at what your `egcd` returned for the pair (21, 15): most likely (3, −2, 3), the same recipe as in the table of the lesson “Bézout’s identity and the extended algorithm”. But the triple (3, 3, −4) is right too, and so is any (3, −2 + 5k, 3 − 7k). So the check compares a property rather than numbers, and this is the usual technique when a problem has many right answers: check the answer by the definition, not by a sample.',
      'review',
    ),
  ],
};

// ── final ──

export const FINAL_LESSON: Lesson = {
  id: 'csmath.m05.final',
  block: 'csmath',
  title: bi('Итог модуля 5', 'Module 5 summary'),
  summary: bi('Рабочая задача модуля решается целиком: процессы и кружки. Затем пять вопросов о делимости, НОД, соотношении Безу и простых числах и переход к экзамену модуля 5.', 'The working problem of the module is solved in full: the processes and the jugs. Then five questions on divisibility, the gcd, Bézout’s identity and primes, and the way to the module 5 exam.'),
  introduces: [],
  uses: ['csmath.gcd', 'csmath.lcm', 'csmath.bezout', 'csmath.extended-euclid', 'csmath.fundamental-theorem-arithmetic', 'csmath.sieve', 'csmath.division-theorem'],
  tier: 'core',
  minutes: 20,
  math: true,
  sources: both(S.mcs),
  sections: [
    text(
      'recap',
      'Вернёмся к рабочей задаче. Процессы с периодами 84 и 126 секунд проснутся вместе через НОК(84, 126) = 84·126 / НОД(84, 126) = 10 584 / 42 = 252 секунды. Кружками на 21 и 15 литров можно получить только объёмы, кратные НОД(21, 15) = 3, и по соотношению Безу все такие объёмы до 21 литра достижимы; 3 литра дают коэффициенты 3 = 21·(−2) + 15·3, то есть три наполнения малой кружки и два опустошения большой. Обе части ответа держатся на одном числе — наибольшем общем делителе, и на одном алгоритме, который находит его за число шагов, пропорциональное числу цифр. Вопросы ниже проверяют весь модуль; затем экзамен.',
      'Let us return to the working problem. The processes with periods of 84 and 126 seconds wake up together after lcm(84, 126) = 84·126 / gcd(84, 126) = 10 584 / 42 = 252 seconds. The jugs of 21 and 15 litres give only amounts that are multiples of gcd(21, 15) = 3, and by Bézout’s identity all such amounts up to 21 litres can be reached; 3 litres come from the coefficients 3 = 21·(−2) + 15·3, that is, three fillings of the small jug and two emptyings of the large one. Both parts of the answer rest on one number, the greatest common divisor, and on one algorithm, which finds it in a number of steps proportional to the number of digits. The questions below check the whole module; then comes the exam.',
      'review',
    ),
    quiz('final-quiz', [
      math('csmath.m05.final-gcd', bi('Найдите НОД(1071, 462).', 'Find gcd(1071, 462).'), { type: 'number', value: '21', exact: true, mistakes: [{ id: 'step', answer: '147', why: bi('147 — первый остаток: 1071 = 462·2 + 147. Алгоритм продолжается: 462 = 147·3 + 21, 147 = 21·7.', '147 is the first remainder: 1071 = 462·2 + 147. The algorithm goes on: 462 = 147·3 + 21, 147 = 21·7.') }] }, { concepts: ['csmath.gcd'] }),
      mcq(
        'csmath.m05.final-jug',
        bi('Кружки на 9 и 12 литров без делений. Какой объём из перечисленных можно отмерить?', 'Jugs of 9 and 12 litres without marks. Which of these amounts can be measured?'),
        options(
          [bi('6 литров', '6 litres'), bi('НОД(9, 12) = 3, и 6 кратно 3.', 'gcd(9, 12) = 3, and 6 is a multiple of 3.')],
          [bi('4 литра', '4 litres'), bi('4 не делится на НОД(9, 12) = 3.', '4 is not divisible by gcd(9, 12) = 3.')],
          [bi('5 литров', '5 litres'), bi('5 не делится на НОД(9, 12) = 3.', '5 is not divisible by gcd(9, 12) = 3.')],
        ),
        { concepts: ['csmath.bezout'] },
      ),
      math('csmath.m05.final-bezout', bi('Найдите целые x и y с 35·x + 15·y = 5. Запишите их через запятую.', 'Find integers x and y with 35·x + 15·y = 5. Write them separated by a comma.'), { type: 'predicate', parse: 'list', example: '1, -2', test: (inp) => (inp.kind === 'list' && inp.values.length === 2 && inp.values.every(Number.isInteger) && 35 * inp.values[0] + 15 * inp.values[1] === 5 ? true : { pass: false, why: bi('Проверьте: 35·x + 15·y должно равняться 5.', 'Check: 35·x + 15·y must equal 5.') }), mistakes: [{ id: 'swap', answer: '-2, 1', why: bi('Коэффициенты перепутаны: 35·(−2) + 15·1 = −55.', 'The coefficients are swapped: 35·(−2) + 15·1 = −55.') }] }, { concepts: ['csmath.bezout', 'csmath.extended-euclid'] }),
      mcq(
        'csmath.m05.final-unique',
        bi('Почему 2·3·5·7·11·13 + 1 = 30 031 не опровергает доказательство Евклида о бесконечности простых, хотя 30 031 = 59·509?', 'Why does 2·3·5·7·11·13 + 1 = 30 031 not refute Euclid’s proof of the infinitude of primes, although 30 031 = 59·509?'),
        options(
          [bi('Доказательству нужен лишь простой делитель вне списка', 'The proof needs only a prime divisor outside the list'), bi('59 и 509 — простые, которых нет среди 2, …, 13; доказательство и утверждает, что такие найдутся.', '59 and 509 are primes not among 2, …, 13; the proof asserts exactly that such primes exist.')],
          [bi('Потому что 30 031 простое', 'Because 30 031 is prime'), bi('Не простое: 30 031 = 59·509.', 'It is not prime: 30 031 = 59·509.')],
          [bi('Доказательство верно только для первых пяти простых', 'The proof holds only for the first five primes'), bi('Доказательство говорит о любом конечном списке простых.', 'The proof speaks about any finite list of primes.')],
        ),
        { concepts: ['csmath.fundamental-theorem-arithmetic'] },
      ),
      mcq(
        'csmath.m05.final-sieve',
        bi('Решетом ищут простые до 10 000. Кратные какого наибольшего простого ещё нужно вычёркивать?', 'The sieve looks for primes up to 10 000. The multiples of which largest prime still have to be crossed out?'),
        options(
          [bi('97', '97'), bi('√10 000 = 100, и 97 — наибольшее простое до 100.', '√10 000 = 100, and 97 is the largest prime up to 100.')],
          [bi('101', '101'), bi('101² = 10 201 больше 10 000, поэтому все кратные 101 в таблице уже вычеркнуты.', '101² = 10 201 is greater than 10 000, so every multiple of 101 in the table is already crossed out.')],
          [bi('4999', '4999'), bi('Кратные простых больше 100 в пределах 10 000 уже вычеркнуты меньшими простыми.', 'The multiples of primes greater than 100 up to 10 000 are already crossed out by smaller primes.')],
        ),
        { concepts: ['csmath.sieve'] },
      ),
    ]),
    toExam('to-exam', 'csmath.exam.m05', 'В экзамене модуля шесть заданий: коэффициенты Безу расширенным алгоритмом, задача о кувшинах, доказательство шагами, задача на НОД или НОК, разложение на простые и задание за пределами уроков. Первые два задания критические. Справочник курса открыт всё время экзамена.', 'The module exam has six tasks: Bézout coefficients with the extended algorithm, a jug problem, a proof in steps, a gcd or lcm problem, a prime factorization and a task beyond the lessons. The first two tasks are critical. The course handbook is open for the whole exam.'),
  ],
};

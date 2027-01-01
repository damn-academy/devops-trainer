// Practice lessons of module 4: the proof workshop (csmath.m04.proofs, eight
// proofs by induction in the CS103 template, in blocks and in steps), the
// problems book (csmath.m04.problems: fifteen generated tasks, two invariant
// tables and two «find the error»), the lab «Двоичный поиск под охраной
// инварианта» (csmath.m04.lab-invariant) and the final lesson.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { MathGenerator } from '../../../engine/mathcheck/gen';
import { S, both } from '../sources';
import { code, howto, math, mcq, options, proof, quiz, task, text, toExam } from '../shared';
import { check, M4 } from './kit';
import * as G from './problems/gen';
import { BRACKETS, COINS, DIV3, FIND_NO_BASE_CASE, FIND_STRONG_CASE, FIND_TERM_CASE, POW_GE, T_FRACTIONS, T_ODD, T_SQUARES } from './proofs';
import { LAB_SEARCH_BEGINNER, LAB_SEARCH_EXPERIENCED } from './tasks';

const TEMPLATE_HOWTO = howto(
  'template-howto',
  'Шаблон доказательства по индукции заполняется по частям. В поле P(n) впишите утверждение равенством, затем переменную и начальное значение. В базе впишите обе части равенства при начальном значении. В шаге запишите предположение P(k) и цель P(k + 1), а затем цепочку равенств от левой части цели к правой; у каждого перехода выберите, на что он опирается: на алгебру, на определение или на предположение индукции. Последним выберите заключение. Кнопка «Проверить» отмечает первую неверную часть доказательства.',
  'The induction template is filled in part by part. In the P(n) field write the statement as an equation, then the variable and the start value. In the base write both sides of the equation at the start value. In the step write the hypothesis P(k) and the goal P(k + 1), then a chain of equalities from the left side of the goal to its right side; for every link choose what it rests on: algebra, a definition or the induction hypothesis. Last, choose the conclusion. Check marks the first wrong part.',
);
const BLOCKS_HOWTO = howto(
  'blocks-howto',
  'Строки доказательства перемешаны, и среди них есть лишние. Кнопка «Добавить в доказательство» переносит строку вниз, а стрелки ↑ и ↓ меняют её место. Кнопка «Проверить» показывает первую строку, которая стоит не на месте или не годится. Годится любой порядок, в котором каждая строка стоит после тех, на которые опирается.',
  'The lines of the proof are shuffled, and some are extra. The Add to the proof button moves a line down, and the arrows ↑ and ↓ change its place. Check shows the first line that is out of place or does not fit. Any order in which every line stands after the lines it rests on is accepted.',
);
const STEPS_HOWTO = howto(
  'steps-howto',
  'В пошаговом режиме для каждого шага выберите утверждение, обоснование и номера шагов, на которые он опирается. Шаг, который выводит P(k + 1) из P(k), принимает только обоснование «по предположению индукции», а само предположение сначала нужно ввести как допущение.',
  'In the step mode, for every step choose the statement, the justification and the numbers of the steps it rests on. A step that derives P(k + 1) from P(k) accepts only the justification “by the induction hypothesis”, and the hypothesis itself must first be introduced as an assumption.',
);

// ── workshop ──

const WORKSHOP: [string, Parameters<typeof proof>[1], Bi, Bi][] = [
  ['w1', T_ODD, bi('Доказательство 1. Сумма первых n нечётных чисел', 'Proof 1. The sum of the first n odd numbers'), bi('Докажите по шаблону, что 1 + 3 + 5 + … + (2n − 1) = n². Пишите O(k) для суммы первых k нечётных чисел.', 'Prove in the template that 1 + 3 + 5 + … + (2n − 1) = n². Write O(k) for the sum of the first k odd numbers.')],
  ['w2', T_SQUARES, bi('Доказательство 2. Сумма квадратов', 'Proof 2. The sum of squares'), bi('Докажите по шаблону, что 1² + 2² + … + n² = n(n + 1)(2n + 1)/6. Пишите Q(k) для суммы первых k квадратов.', 'Prove in the template that 1² + 2² + … + n² = n(n + 1)(2n + 1)/6. Write Q(k) for the sum of the first k squares.')],
  ['w3', T_FRACTIONS, bi('Доказательство 3. Сумма дробей', 'Proof 3. A sum of fractions'), bi('Докажите по шаблону, что 1/(1·2) + 1/(2·3) + … + 1/(n(n + 1)) = n/(n + 1). Пишите F(k) для суммы первых k дробей.', 'Prove in the template that 1/(1·2) + 1/(2·3) + … + 1/(n(n + 1)) = n/(n + 1). Write F(k) for the sum of the first k fractions.')],
  ['w4', DIV3.blocks, bi('Доказательство 4. Делимость на 3', 'Proof 4. Divisibility by 3'), bi('Соберите из блоков доказательство того, что n³ − n делится на 3 для каждого n ≥ 0. Среди блоков есть лишние строки.', 'Assemble from blocks the proof that n³ − n is divisible by 3 for every n ≥ 0. There are extra lines.')],
  ['w5', POW_GE.steps, bi('Доказательство 5. Неравенство со степенью', 'Proof 5. An inequality with a power'), bi('Запишите шагами доказательство того, что 2ⁿ ≥ n + 1 для каждого n ≥ 0. У шага, который опирается на предположение, выберите обоснование «по предположению индукции».', 'Write in steps the proof that 2ⁿ ≥ n + 1 for every n ≥ 0. For the step that rests on the hypothesis choose the justification “by the induction hypothesis”.')],
  ['w6', COINS.steps, bi('Доказательство 6. Монеты сильной индукцией', 'Proof 6. Coins by strong induction'), bi('Запишите шагами доказательство того, что любую сумму от 8 можно набрать монетами по 3 и по 5.', 'Write in steps the proof that every amount from 8 on can be paid with coins of 3 and 5.')],
  ['w7', BRACKETS.steps, bi('Доказательство 7. Скобки структурной индукцией', 'Proof 7. Brackets by structural induction'), bi('Запишите шагами доказательство того, что в правильной скобочной последовательности скобок каждого вида поровну.', 'Write in steps the proof that a balanced bracket string has equally many brackets of each kind.')],
  ['w8', FIND_STRONG_CASE, bi('Доказательство 8. Где рвётся цепочка', 'Proof 8. Where the chain breaks'), bi('Ниже приведено «доказательство» ложного утверждения. Найдите первый неверный шаг и назовите причину.', 'This is a “proof” of a false statement. Find the first wrong step and name the reason.')],
];

export const PROOFS_LESSON: Lesson = {
  id: 'csmath.m04.proofs',
  block: 'csmath',
  title: bi('Мастерская доказательств модуля 4', 'Proof workshop of module 4'),
  summary: bi('В мастерской восемь доказательств по индукции: три равенства по шаблону CS103, делимость из блоков, неравенство, монеты и скобки шагами с обоснованиями и одно ложное доказательство, в котором нужно найти разрыв.', 'Eight proofs by induction: three equations in the CS103 template, divisibility from blocks, an inequality, coins and brackets in steps with justifications, and one false proof in which you find the break.'),
  introduces: [],
  uses: ['csmath.induction', 'csmath.strong-induction', 'csmath.structural-induction', 'csmath.recursive-definition', 'csmath.sum-notation', 'csmath.divisibility', 'csmath.proof-writing'],
  tier: 'core',
  minutes: 75,
  math: true,
  sources: both(S.cs103induction, S.mcs, S.proofBlocks),
  sections: [
    text(
      'intro',
      'Доказательства идут от простых к сложным. Первые три доказательства касаются равенств, и их проверяет шаблон CS103: автоматическая проверка вычисляет базу, сверяет каждое равенство цепочки и требует, чтобы хотя бы один переход опирался на предположение индукции. Четвёртое собирается из блоков, пятое, шестое и седьмое пишутся шагами, где у каждого шага есть обоснование. Восьмое доказывает ложное утверждение, и в нём нужно найти шаг, где рвётся цепочка.',
      'The proofs go from simple to hard. The first three are equations, and the CS103 template checks them: the automatic check computes the base, verifies every equality of the chain and requires at least one link to rest on the induction hypothesis. The fourth is assembled from blocks, and the fifth, sixth and seventh are written in steps, each with a justification. The eighth proves a false statement, and you must find the step where the chain breaks.',
      'explain',
    ),
    TEMPLATE_HOWTO,
    ...WORKSHOP.slice(0, 3).map(([id, c, title, prompt]) => proof(id, c, title, prompt)),
    BLOCKS_HOWTO,
    proof(WORKSHOP[3][0], WORKSHOP[3][1], WORKSHOP[3][2], WORKSHOP[3][3]),
    STEPS_HOWTO,
    ...WORKSHOP.slice(4).map(([id, c, title, prompt]) => proof(id, c, title, prompt)),
  ],
};

// ── problems book ──

const g = (id: string, prompt: Bi, gen: MathGenerator, title: Bi): Section => task({ id, title, prompt, gen });

const PROBLEMS: Section[] = [
  g('p01', bi('Последовательность задана так: {def}. Найдите a{k}.', 'A sequence is given by {def}. Find a{k}.'), G.recTerm, bi('Задача 1. Член последовательности', 'Problem 1. A term of a sequence')),
  g('p02', bi('Сколько итераций сделает цикл `{code}`?', 'How many iterations does the loop `{code}` make?'), G.loopCount, bi('Задача 2. Число итераций', 'Problem 2. The number of iterations')),
  g('p03', bi('Найдите наименьшее n ≥ 1, начиная с которого верно 2ⁿ > {c}·n для всех следующих n.', 'Find the least n ≥ 1 from which 2ⁿ > {c}·n holds for every following n.'), G.baseStart, bi('Задача 3. Откуда начинать базу', 'Problem 3. Where to start the base')),
  g('p04', bi('Дана сумма S(n) = {sum}. Какое слагаемое шаг индукции прибавляет к S(k), чтобы получить S(k + 1)? Запишите его через k.', 'Let S(n) = {sum}. Which term does the induction step add to S(k) to get S(k + 1)? Write it in terms of k.'), G.stepTerm, bi('Задача 4. Что добавляет шаг', 'Problem 4. What the step adds')),
  g('p05', bi('В дереве у каждого внутреннего узла ровно {k} потомков, а внутренних узлов {u}. Сколько в нём листьев?', 'In a tree every internal node has exactly {k} children, and there are {u} internal nodes. How many leaves does it have?'), G.treeLeaves, bi('Задача 5. Листья дерева', 'Problem 5. The leaves of a tree')),
  g('p06', bi('Последовательность задана так: {def}. Найдите c₆.', 'A sequence is given by {def}. Find c₆.'), G.rec2Term, bi('Задача 6. Два предыдущих члена', 'Problem 6. Two previous terms')),
  g('p07', bi('Какой наибольшей суммы нельзя набрать монетами по {a} и по {b}?', 'What is the largest amount that cannot be paid with coins of {a} and {b}?'), G.coinGap, bi('Задача 7. Монеты', 'Problem 7. Coins')),
  g('p08', bi('Чему будет равно k после выполнения программы `{code}`?', 'What is k after the program `{code}` runs?'), G.halvings, bi('Задача 8. Деления пополам', 'Problem 8. Halvings')),
  g('p09', bi('На доске записаны числа 1, 2, …, {n}. За ход стирают любые два числа a и b и пишут a + b − 1. Какое число останется, когда на доске будет одно число?', 'The numbers 1, 2, …, {n} are written on a board. In one move any two numbers a and b are erased and a + b − 1 is written. Which number is left when one number remains?'), G.eraseLast, bi('Задача 9. Что сохраняет ход', 'Problem 9. What a move keeps')),
  g('p10', bi('Дан цикл `{code}`. Запишите инвариант: чему равно s через i перед каждой проверкой условия?', 'The loop: `{code}`. Write the invariant: what is s in terms of i before each check of the condition?'), G.loopSum, bi('Задача 10. Инвариант цикла', 'Problem 10. A loop invariant')),
  g('p11', bi('Функция задана так: {def}. Найдите T({n}).', 'A function is given by {def}. Find T({n}).'), G.halfRec, bi('Задача 11. Половина и ещё шаг', 'Problem 11. Half and one more step')),
  g('p12', bi('К числу {n0} много раз прибавляют {a} или вычитают {b}, в любом порядке. Какой остаток от деления на {m} будет у числа после 100 ходов?', 'The number {n0} is repeatedly increased by {a} or decreased by {b}, in any order. What remainder on division by {m} will the number have after 100 moves?'), G.remainderStays, bi('Задача 12. Остаток не меняется', 'Problem 12. The remainder stays')),
  g('p13', bi('Дана функция:\n\n```\n{code}\n```\n\nСколько всего вызовов f, считая первый, сделает f({n})?', 'The function:\n\n```\n{code}\n```\n\nHow many calls of f in all, counting the first, does f({n}) make?'), G.callCount, bi('Задача 13. Дерево вызовов', 'Problem 13. The tree of calls')),
  g('p14', bi('В мешке {w} белых и {k} чёрных шаров. За ход достают два шара: если они одного цвета, в мешок кладут чёрный шар, а если разного цвета, кладут белый шар. Когда в мешке останется один шар, сколько в нём будет белых шаров: 0 или 1?', 'A bag holds {w} white and {k} black balls. In one move two balls are taken out: if they have the same colour, a black ball is put in, and if they differ, a white one. When one ball is left in the bag, how many white balls will there be: 0 or 1?'), G.lastBall, bi('Задача 14. Последний шар', 'Problem 14. The last ball')),
  g('p15', bi('Последовательность задана так: {def}. Запишите aₙ формулой через n.', 'A sequence is given by {def}. Write aₙ as a formula in n.'), G.addFormula, bi('Задача 15. Формула для последовательности', 'Problem 15. A formula for a sequence')),
];

export const PROBLEMS_LESSON: Lesson = {
  id: 'csmath.m04.problems',
  block: 'csmath',
  title: bi('Задачник модуля 4', 'Problems of module 4'),
  summary: bi('В задачнике пятнадцать задач по всему модулю вперемешку, две таблицы состояний, в которых нужно найти инвариант, и два чужих доказательства с ошибкой. Числа в задачах у каждого ученика свои.', 'Fifteen problems on the whole module, mixed together, two tables of states in which you find the invariant, and two proofs by someone else that contain a mistake. Every learner gets their own numbers.'),
  introduces: [],
  uses: ['csmath.induction', 'csmath.strong-induction', 'csmath.recursive-definition', 'csmath.structural-induction', 'csmath.invariant', 'csmath.loop-invariant', 'csmath.termination-variant', 'csmath.division-remainder', 'csmath.logarithm'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'intro',
      'Задачи идут вперемешку, чтобы по виду задачи приходилось решать, какой приём нужен: вычислить члены по определению, найти величину, которую не меняет ход, или посчитать итерации цикла. Первые задачи решаются в один шаг, а следующие требуют нескольких шагов. Если задача не получается, кнопка «Другой вариант» даст задачу того же вида с другими числами.',
      'The problems are mixed, so that the look of a problem tells you which method it needs: compute terms by the definition, find a quantity a move does not change, or count the iterations of a loop. The first problems take one step, and later ones are compound. If a problem does not work out, the Another variant button gives the same steps with other numbers.',
      'try',
    ),
    ...PROBLEMS,
    check('tables', [
      mcq(
        'csmath.m04.problems.table-sum',
        bi('Программа хранит пару (x, y) и за шаг заменяет её на (x + 2, y − 1) или на (x − 4, y + 2). Наблюдались состояния (0, 10), (2, 9), (−2, 11), (0, 10), (4, 8). Какое свойство служит инвариантом?', 'A program keeps a pair (x, y) and in one step replaces it with (x + 2, y − 1) or with (x − 4, y + 2). The states (0, 10), (2, 9), (−2, 11), (0, 10), (4, 8) were observed. Which property is an invariant?'),
        options(
          [bi('x + 2y = 20', 'x + 2y = 20'), bi('Верно: в начале 0 + 2 · 10 = 20, первый переход меняет x + 2y на 2 − 2 = 0, а второй на −4 + 4 = 0, поэтому сумма остаётся равной 20.', 'Right: at the start 0 + 2 · 10 = 20, the first transition changes x + 2y by 2 − 2 = 0 and the second by −4 + 4 = 0, so the sum stays 20.')],
          [bi('x + y = 10', 'x + y = 10'), bi('Первый переход увеличивает x + y на 1, поэтому в состоянии (2, 9) сумма уже равна 11.', 'The first transition changes x + y by +1: in (2, 9) the sum is already 11.')],
          [bi('y ≥ 8', 'y ≥ 8'), bi('Пять шагов первого вида из (0, 10) дают (10, 5), а там y = 5 < 8.', 'Five steps of the first kind from (0, 10) give (10, 5).')],
        ),
        { concepts: ['csmath.invariant'] },
      ),
      mcq(
        'csmath.m04.problems.table-parity',
        bi('Таблица прогона цикла `while i < n: i += 2; s += i`, начатого с i = 0, s = 0, при n = 8: (i, s) = (0, 0), (2, 2), (4, 6), (6, 12), (8, 20). Какое утверждение служит инвариантом цикла?', 'The trace of the loop `while i < n: i += 2; s += i`, started with i = 0, s = 0, for n = 8: (i, s) = (0, 0), (2, 2), (4, 6), (6, 12), (8, 20). Which statement is a loop invariant?'),
        options(
          [bi('i чётно и 4s = i(i + 2)', 'i is even and 4s = i(i + 2)'), bi('Верно: утверждение выполняется в каждой строке таблицы, например в (4, 6) получается 24 = 4 · 6, и итерация его сохраняет, потому что из 4s = i(i + 2) следует 4(s + i + 2) = (i + 2)(i + 4).', 'Right: the statement holds in every row of the trace, for example at (4, 6) we get 24 = 4 · 6, and an iteration keeps it, because 4s = i(i + 2) gives 4(s + i + 2) = (i + 2)(i + 4).')],
          [bi('s = 2i', 's = 2i'), bi('В состоянии (2, 2) равенство неверно, потому что 2 ≠ 4, так что утверждение нарушается уже после первой итерации.', 'Does it hold at (2, 2)? No: 2 ≠ 4. It fails after the very first iteration.')],
          [bi('s < i', 's < i'), bi('Неравенство нарушается в состоянии (4, 6), потому что 6 > 4.', 'It fails at (4, 6): 6 > 4.')],
        ),
        { concepts: ['csmath.loop-invariant'] },
      ),
    ]),
    text(
      'find-intro',
      'В последних двух задачах даны чужие доказательства. В каждом из них выберите первый неверный шаг и причину, по которой он неверен: из списка или своими словами.',
      'The last two problems are proofs by someone else. In each, choose the first wrong step and the reason it is wrong: from the list or in your own words.',
      'explain',
    ),
    proof('f1', FIND_NO_BASE_CASE, bi('Задача 18. Найдите ошибку', 'Problem 18. Find the error')),
    proof('f2', FIND_TERM_CASE, bi('Задача 19. Найдите ошибку', 'Problem 19. Find the error')),
  ],
};

// ── lab ──

export const LAB_LESSON: Lesson = {
  id: 'csmath.m04.lab-invariant',
  block: 'csmath',
  title: bi('Лабораторная: двоичный поиск под охраной инварианта', 'Lab: binary search guarded by an invariant'),
  summary: bi('Вы пишете двоичный поиск, который на каждой итерации проверяет свой инвариант через `assert`, и собственные тесты к нему. Проверка запускает поиск на 1000 случайных массивах, а ваши тесты — на пяти неверных вариантах поиска, и каждый из этих вариантов тесты должны поймать.', 'You write a binary search that checks its invariant with `assert` on every iteration, and your own tests for it. The check runs the search on 1000 random arrays and runs your tests on five wrong versions of the search, each of which your tests must catch.'),
  introduces: [],
  uses: ['csmath.loop-invariant', 'csmath.termination-variant', 'csmath.python-calc'],
  tier: 'core',
  minutes: 50,
  sources: both(S.pythonTutorial, M4.bloch),
  sections: [
    text(
      'task',
      'В уроке «Корректность программы: инвариант цикла и завершение» вы доказали, что двоичный поиск отвечает верно, потому что сохраняет инвариант «x, если он есть, лежит в a[lo:hi]», и останавливается, потому что убывает hi − lo. Теперь доказательство станет частью программы. Функция `invariant` записывает инвариант на Python, поиск проверяет его на каждой итерации, и если правка в коде нарушит инвариант, программа остановится на первой же итерации, где это случилось, а не вернёт неверный ответ где-то потом. Третья функция содержит ваши тесты. Проверка подставит в них пять вариантов поиска с типичными ошибками на единицу, и тесты должны поймать каждый из этих вариантов.',
      'In the lesson “Program correctness: the loop invariant and termination” you proved that binary search answers correctly because it keeps the invariant “x, if present, lies in a[lo:hi]”, and stops because hi − lo decreases. Now the proof becomes part of the program. The function `invariant` writes the invariant in Python, the search checks it on every iteration, and if an edit to the code breaks the invariant, the program stops at the very iteration where that happened rather than returning a wrong answer somewhere later. The third function is your tests: the check gives them five searches with typical off-by-one mistakes, and the tests must catch each.',
      'try',
    ),
    howto(
      'editor-howto',
      'Кнопка «Запустить» выполняет код, а кнопка «Проверить» запускает все проверки: правила оформления кода, примеры для `invariant`, 300 случайных проверок `invariant`, 1000 случайных массивов для `binary_search` и ваши тесты на верном поиске и пяти неверных. Если тесты пропустили неверный поиск, проверка покажет его код.',
      'The Run button runs the code, and Check runs every check: the rules on the shape of the code, examples for `invariant`, 300 random checks of `invariant`, 1000 random arrays for `binary_search`, and your tests on the correct search and on five wrong ones. If your tests let a wrong search through, the check shows its code.',
    ),
    code('lab-b', LAB_SEARCH_BEGINNER, { levels: ['beginner'] }),
    code('lab-x', LAB_SEARCH_EXPERIENCED, { levels: ['intermediate', 'experienced'] }),
    text(
      'after',
      'Обратите внимание, какие неверные поиски поймать труднее всего. Поиск, который при отсутствии x возвращает lo вместо −1, проходит все тесты с элементами, которые в массиве есть. Поиск, который после сравнения сдвигает lo на mid + 2, перескакивает через часть элементов и ошибается, только когда x стоит как раз на пропущенном месте. Тест, который проверяет лишь «удобные» случаи, пропускает обе ошибки, а инвариант ловит их сразу, потому что говорит о каждом шаге, а не только об ответе.',
      'Notice which wrong searches are the hardest to catch. A search that returns lo instead of −1 when x is absent passes every test with elements that are in the array. A search that moves lo to mid + 2 after a comparison jumps over some elements and goes wrong only when x sits exactly in a skipped place. A test that checks only “convenient” cases lets both mistakes through, while an invariant catches them at once, because it speaks about every step rather than only about the answer.',
      'review',
    ),
  ],
};

// ── final ──

export const FINAL_LESSON: Lesson = {
  id: 'csmath.m04.final',
  block: 'csmath',
  title: bi('Итог модуля 4', 'Module 4 summary'),
  summary: bi('Итог модуля состоит из пяти вопросов об индукции, инвариантах и убывающей величине, после которых вы переходите к экзамену модуля 4.', 'Five questions on induction, invariants and termination measures, then the way to the module 4 exam.'),
  introduces: [],
  uses: ['csmath.induction', 'csmath.strong-induction', 'csmath.structural-induction', 'csmath.invariant', 'csmath.loop-invariant', 'csmath.termination-variant'],
  tier: 'core',
  minutes: 15,
  math: true,
  sources: both(S.mcs),
  sections: [
    text(
      'recap',
      'Модуль начался с костяшек домино: чтобы упали все, нужно толкнуть первую и поставить каждую так, чтобы она роняла следующую. Из этой картинки выросли индукция, сильная индукция, рекурсивные определения со структурной индукцией, инварианты автоматов и, наконец, доказательство того, что двоичный поиск отвечает верно и останавливается. Вопросы ниже проверяют всё это вместе, а после них начинается экзамен модуля.',
      'The module began with dominoes: for all of them to fall, you push the first one and stand each so that it knocks over the next. From this picture grew induction, strong induction, recursive definitions with structural induction, invariants of state machines and, at last, the proof that binary search answers correctly and stops. The questions below check all of this together; then comes the module exam.',
      'review',
    ),
    quiz('final-quiz', [
      math(
        'csmath.m04.final-term',
        bi('Последовательность задана так: a₁ = 2, aₙ = aₙ₋₁ + 2n. Найдите a₅.', 'A sequence is given by a₁ = 2, aₙ = aₙ₋₁ + 2n. Find a₅.'),
        { type: 'number', value: '30', exact: true, mistakes: [{ id: 'a4', answer: '20', why: bi('Число 20 равно a₄: 2, 6, 12, 20, и ещё один шаг даёт 30.', '20 is a₄: 2, 6, 12, 20, and one more step gives 30.') }] },
        { concepts: ['csmath.recursive-definition'] },
      ),
      mcq(
        'csmath.m04.final-strong',
        bi('Когда нужна сильная индукция, а обычной не хватает?', 'When is strong induction needed and ordinary induction not enough?'),
        options(
          [bi('Когда шагу мало одного P(k)', 'When the step needs more than P(k)'), bi('Когда шаг к k + 1 опирается не на P(k), а на более раннее значение или на несколько значений.', 'When the step to k + 1 rests not on P(k) but on an earlier value or on several values.')],
          [bi('Когда утверждение верно не с n = 0', 'When the statement does not start at n = 0'), bi('Начать с любого n₀ можно и в обычной индукции.', 'Ordinary induction can start at any n₀ too.')],
          [bi('Когда база состоит из одного значения', 'When the base consists of one value'), bi('Наоборот, сильной индукции часто нужно несколько базовых значений.', 'On the contrary, strong induction often needs several base values.')],
        ),
        { concepts: ['csmath.strong-induction'] },
      ),
      mcq(
        'csmath.m04.final-invariant',
        bi('В головоломке на доске 3 × 3 каждый ход меняет число беспорядков на чётное число. Сейчас беспорядков 7, а в собранной головоломке 0. Что следует?', 'In a puzzle on a 3 × 3 board every move changes the number of inversions by an even number. There are now 7 inversions, and the solved puzzle has 0. What follows?'),
        options(
          [bi('Головоломку собрать нельзя', 'The puzzle cannot be solved'), bi('Верно: чётность числа беспорядков не меняется ни одним ходом, а у 7 и 0 она разная, поэтому из нынешнего положения собранное не получить.', 'Right: no move changes the parity of the number of inversions, and 7 and 0 differ in it, so the solved position cannot be reached from the current one.')],
          [bi('Нужно семь ходов', 'Seven moves are needed'), bi('Чётные изменения не превратят нечётное 7 в чётный 0 за любое число ходов.', 'Even changes cannot turn the odd 7 into the even 0 in any number of moves.')],
          [bi('Ничего не следует', 'Nothing follows'), bi('Вывод есть: чётность числа беспорядков служит инвариантом, а у чисел 7 и 0 чётность разная.', 'Something does: the parity of the number of inversions is an invariant, and 7 and 0 differ in it.')],
        ),
        { concepts: ['csmath.invariant'] },
      ),
      math(
        'csmath.m04.final-variant',
        bi('Для цикла `while lo < hi: mid = (lo + hi) // 2; ...` с ветками `lo = mid + 1` и `hi = mid` запишите убывающую величину через lo и hi.', 'For the loop `while lo < hi: mid = (lo + hi) // 2; ...` with the branches `lo = mid + 1` and `hi = mid`, write a termination measure in terms of lo and hi.'),
        { type: 'expr', value: 'hi - lo', vars: { hi: { min: 0, max: 50, int: true }, lo: { min: 0, max: 50, int: true } }, mistakes: [{ id: 'mid', answer: '(lo + hi)/2', why: bi('Середина может и расти: после lo = mid + 1 она сдвигается вправо. Убывает длина отрезка hi − lo.', 'The middle can grow: after lo = mid + 1 it moves right. The length of the range hi − lo decreases.') }] },
        { concepts: ['csmath.termination-variant'] },
      ),
      mcq(
        'csmath.m04.final-structural',
        bi('Утверждение доказывают обо всех двоичных деревьях. Что должен показать шаг структурной индукции?', 'A statement is proved about all binary trees. What must the step of structural induction show?'),
        options(
          [bi('От поддеревьев L и R к дереву над ними', 'From the subtrees L and R to the tree over them'), bi('Если утверждение верно для поддеревьев L и R, то оно верно для дерева с корнем над ними.', 'If the statement holds for the subtrees L and R, it holds for the tree with a root over them.')],
          [bi('Если утверждение верно для дерева с k узлами, то оно верно для дерева с k + 1 узлом', 'If it holds for a tree with k nodes, it holds for a tree with k + 1 nodes'), bi('Дерево с k + 1 узлом не всегда получается из дерева с k узлами добавлением одного узла; структурный шаг идёт по правилу построения.', 'A tree with k + 1 nodes is not always obtained from a tree with k nodes by adding one node; the structural step follows the construction rule.')],
          [bi('Утверждение верно для листа', 'The statement holds for a leaf'), bi('Утверждение о листе составляет базу структурной индукции, а не шаг.', 'The statement about a leaf is the base of structural induction, not the step.')],
        ),
        { concepts: ['csmath.structural-induction'] },
      ),
    ]),
    toExam('to-exam', 'csmath.exam.m04', 'В экзамене модуля шесть заданий: доказательство по индукции шагами с выбором обоснований, инвариант и убывающая величина для данного кода, член последовательности, функция на Python с двоичным поиском и задание за пределами уроков. Первые три задания критические. Справочник курса открыт всё время экзамена.', 'The module exam has six tasks: a proof by induction in steps with a choice of justifications, an invariant and a termination measure for given code, a term of a sequence, a Python function with binary search, and a task beyond the lessons. The first three tasks are critical. The course handbook is open for the whole exam.'),
  ],
};

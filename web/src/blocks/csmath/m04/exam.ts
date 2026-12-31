// The exam of module 4 (plan §5, module 4). Critical: a proof by induction
// written in steps without distractors, with a choice of justification
// (pool of two, 25), a loop invariant for given code (pool of two, 20) and a
// termination measure for given code (pool of two, 15). Then a term of a
// recursively defined sequence (pool of two generators, 15), a Python
// function with binary search (15) and the beyond task, 2ⁿ > n² for n ≥ 5
// from blocks with the base chosen by the learner (10).

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { HANDBOOK } from '../handbook';
import { codeTask, examTab, math, mathTask, mcq, options, proofTask } from '../shared';
import * as X from './problems/exam-gen';
import { POW_DIV5, POW_DIV7, POW_SQUARE } from './proofs';
import { EXAM_LOWER } from './tasks';

const E = (x: string) => `csmath.exam.m04.${x}`;

const PROOF = [
  proofTask(E('proof-a'), POW_DIV7.steps, bi('7ⁿ − 1 делится на 6', '7ⁿ − 1 is divisible by 6'), bi('В редакторе «7ⁿ − 1 делится на 6» докажите индукцией, что 7ⁿ − 1 делится на 6 при каждом n ≥ 0. Запишите доказательство шагами; у каждого шага выберите обоснование и шаги, на которые он опирается.', 'In the editor “7ⁿ − 1 is divisible by 6”, prove by induction that 7ⁿ − 1 is divisible by 6 for every n ≥ 0. Write the proof in steps; for every step choose the justification and the steps it rests on.'), { weight: 25, critical: true, pool: 'proof', concepts: ['csmath.induction'] }),
  proofTask(E('proof-b'), POW_DIV5.steps, bi('5ⁿ − 1 делится на 4', '5ⁿ − 1 is divisible by 4'), bi('В редакторе «5ⁿ − 1 делится на 4» докажите индукцией, что 5ⁿ − 1 делится на 4 при каждом n ≥ 0. Запишите доказательство шагами; у каждого шага выберите обоснование и шаги, на которые он опирается.', 'In the editor “5ⁿ − 1 is divisible by 4”, prove by induction that 5ⁿ − 1 is divisible by 4 for every n ≥ 0. Write the proof in steps; for every step choose the justification and the steps it rests on.'), { weight: 25, critical: true, pool: 'proof', concepts: ['csmath.induction'] }),
];

const INVARIANT: ExamTask[] = [
  mathTask(E('inv-a'), math(E('inv-a-q'), bi('Дан цикл `i, p = 0, 1; while i < n: i += 1; p *= 3`. Запишите инвариант: чему равно p через i перед каждой проверкой условия?', 'The loop: `i, p = 0, 1; while i < n: i += 1; p *= 3`. Write the invariant: what is p in terms of i before each check of the condition?'), { type: 'expr', value: '3^i', vars: { i: { min: 0, max: 12, int: true } }, mistakes: [{ id: 'times', answer: '3*i', why: bi('Переменная p умножается на 3, а не увеличивается на 3, поэтому после i итераций в ней накоплено i множителей 3.', 'p is multiplied by 3, not increased by 3: after i iterations it holds i factors of 3.') }] }, { concepts: ['csmath.loop-invariant'] }), { weight: 20, critical: true, pool: 'invariant' }),
  mathTask(E('inv-b'), math(E('inv-b-q'), bi('Дан цикл `i, s = 0, 0; while i < n: i += 1; s += 3*i*i - 3*i + 1`. Запишите инвариант: чему равно s через i перед каждой проверкой условия? Подсказка: посчитайте s при i = 1, 2, 3.', 'The loop: `i, s = 0, 0; while i < n: i += 1; s += 3*i*i - 3*i + 1`. Write the invariant: what is s in terms of i before each check of the condition? Hint: compute s for i = 1, 2, 3.'), { type: 'expr', value: 'i^3', vars: { i: { min: 0, max: 12, int: true } }, mistakes: [{ id: 'last', answer: '3*i^2 - 3*i + 1', why: bi('Это выражение даёт слагаемое последней итерации, а s равно сумме всех слагаемых: 1, 8, 27, …', 'This is the term of the last iteration, while s is the sum of all of them: 1, 8, 27, …') }] }, { concepts: ['csmath.loop-invariant'] }), { weight: 20, critical: true, pool: 'invariant' }),
];

const TERMINATION: ExamTask[] = [
  {
    id: E('term-a'),
    weight: 15,
    critical: true,
    pool: 'termination',
    kind: 'quiz',
    item: mcq(
      E('term-a-q'),
      bi('Дан цикл для целых a ≥ 1 и b ≥ 1: `while a != b: if a > b: a -= b else: b -= a`. Какая величина доказывает, что этот цикл завершается?', 'A loop for integers a ≥ 1, b ≥ 1: `while a != b: if a > b: a -= b else: b -= a`. Which quantity proves that it ends?'),
      options(
        [bi('a + b', 'a + b'), bi('Сумма a + b целая и положительная, а каждая итерация уменьшает её на меньшее из двух чисел, то есть хотя бы на 1.', 'a + b: it is whole, positive, and every iteration decreases it by the smaller number, that is, by at least 1.')],
        [bi('a − b', 'a − b'), bi('Разность a − b бывает отрицательной и может расти: при a < b итерация уменьшает b, и a − b увеличивается.', 'a − b can be negative and can grow: when a < b the iteration decreases b, and a − b increases.')],
        [bi('b', 'b'), bi('При a > b итерация меняет a, а b остаётся прежним, так что b убывает не на каждой итерации.', 'When a > b the iteration changes a while b stays the same, so b does not decrease on every iteration.')],
      ),
      { concepts: ['csmath.termination-variant'] },
    ),
  },
  {
    id: E('term-b'),
    weight: 15,
    critical: true,
    pool: 'termination',
    kind: 'quiz',
    item: mcq(
      E('term-b-q'),
      bi('Дан цикл с целыми lo < hi: `while hi - lo > 1: mid = (lo + hi) // 2; if ok(mid): lo = mid else: hi = mid`. Какая величина доказывает, что этот цикл завершается?', 'A loop with integers lo < hi: `while hi - lo > 1: mid = (lo + hi) // 2; if ok(mid): lo = mid else: hi = mid`. Which quantity proves that it ends?'),
      options(
        [bi('hi − lo', 'hi − lo'), bi('Пока разность hi − lo больше 1, середина лежит строго между lo и hi, и любая ветка уменьшает эту разность.', 'hi − lo: while it is greater than 1, the middle lies strictly between lo and hi, and either branch decreases it.')],
        [bi('hi + lo', 'hi + lo'), bi('В ветке lo = mid сумма hi + lo растёт, а не убывает.', 'In the branch lo = mid the sum hi + lo grows rather than decreases.')],
        [bi('mid', 'mid'), bi('После lo = mid следующая середина оказывается правее, то есть mid может расти.', 'After lo = mid the next middle is further right, so mid can grow.')],
      ),
      { concepts: ['csmath.termination-variant'] },
    ),
  },
];

const TERM: ExamTask[] = [
  mathTask(E('term-index'), math(E('term-index-q'), bi('Последовательность задана так: {def}. Найдите a₅.', 'A sequence is given by {def}. Find a₅.'), X.termWithIndex, { concepts: ['csmath.recursive-definition'] }), { weight: 15, pool: 'sequence' }),
  mathTask(E('term-three'), math(E('term-three-q'), bi('Последовательность задана так: {def}. Найдите t{k}.', 'A sequence is given by {def}. Find t{k}.'), X.termOfThree, { concepts: ['csmath.recursive-definition'] }), { weight: 15, pool: 'sequence' }),
];

const LOWER = codeTask(E('first-at-least'), EXAM_LOWER, EXAM_LOWER.prompt, { weight: 15, concepts: ['csmath.loop-invariant', 'csmath.python-calc'] });

const BEYOND = proofTask(E('beyond'), POW_SQUARE, bi('2ⁿ > n² при n ≥ 5', '2ⁿ > n² for n ≥ 5'), bi('В уроках такого доказательства не было. В редакторе «2ⁿ > n² при n ≥ 5» соберите из блоков доказательство неравенства. Базу выберите сами: среди строк несколько баз, и годится только одна. Подсказка: в шаге понадобится 2k² > (k + 1)², а это верно не при всех k.', 'The lessons had no such proof. In the editor “2ⁿ > n² for n ≥ 5”, assemble the proof of the inequality from blocks. Choose the base yourself: there are several base cases among the lines, and only one fits. Hint: the step needs 2k² > (k + 1)², and this does not hold for every k.'), { weight: 10, beyond: true, concepts: ['csmath.induction'] });

export const M04_EXAM: Exam = {
  id: 'csmath.exam.m04',
  block: 'csmath',
  title: bi('Экзамен модуля 4', 'Module 4 exam'),
  intro: bi(
    'В экзамене шесть заданий. Три из них критические, и без них экзамен не засчитывается даже при высоком балле: доказательство по индукции шагами с выбором обоснований, инвариант цикла для данного кода и величина, которая доказывает, что другой цикл завершается. В остальных трёх заданиях нужно найти член последовательности, написать функцию на Python с двоичным поиском и собрать из блоков доказательство неравенства, какого в уроках не было. Доказательства и программа пишутся в редакторах над списком заданий. Справочник курса открыт всё время экзамена.',
    'The exam has six tasks. Three of them are critical, and without them the exam does not count even with a high score: a proof by induction in steps with a choice of justifications, a loop invariant for given code, and a quantity that proves that another loop ends. The other tasks are a term of a sequence, a Python function with binary search, and a proof of an inequality from blocks that the lessons did not have. The proofs and the program are written in the editors above the task list. The course handbook is open for the whole exam.',
  ),
  minutes: 50,
  pass: 0.7,
  allowedDocs: [HANDBOOK],
  inTab: examTab([...PROOF, LOWER, BEYOND]),
  tasks: [...PROOF.map((w) => w.task), ...INVARIANT, ...TERMINATION, ...TERM, LOWER.task, BEYOND.task],
  explain: [
    {
      id: E('explain-base'),
      prompt: bi('Коллега доказал шаг «из P(k) следует P(k + 1)» и считает, что P(n) верно для всех n. Объясните, чего не хватает и почему без этого доказательство ничего не доказывает.', 'A colleague proved the step “P(k) implies P(k + 1)” and believes that P(n) holds for all n. Explain what is missing and why the proof proves nothing without it.'),
      keyPoints: [
        bi('Не хватает базы: проверки P(n₀) для начального значения.', 'The base is missing: a check of P(n₀) for the start value.'),
        bi('Шаг только переносит истинность с k на k + 1; если она ниоткуда не началась, переносить нечего.', 'The step only carries truth from k to k + 1; if it never started anywhere, there is nothing to carry.'),
        bi('Пример: для 1 + 2 + … + n = (n² + n + 2)/2 шаг верен, а при n = 1 утверждение ложно.', 'Example: for 1 + 2 + … + n = (n² + n + 2)/2 the step is valid, but at n = 1 the statement is false.'),
      ],
    },
    {
      id: E('explain-loop'),
      prompt: bi('Чем доказательство того, что цикл отвечает верно, отличается от доказательства того, что он остановится? Что нужно для каждого из двух?', 'How does a proof that a loop answers correctly differ from a proof that it stops at all? What is needed for each?'),
      keyPoints: [
        bi('Правильность даёт инвариант цикла: он верен перед циклом и сохраняется итерацией, а вместе с условием выхода даёт ответ.', 'Correctness comes from a loop invariant: it holds before the loop and is kept by an iteration, and together with the exit condition it gives the answer.'),
        bi('Остановку даёт убывающая величина, то есть целое неотрицательное выражение, которое уменьшается на каждой итерации.', 'Stopping comes from a termination measure: whole, non-negative and decreasing on every iteration.'),
        bi('Инвариант может сохраняться и в бесконечном цикле, поэтому одного инварианта мало.', 'An invariant can be kept in an infinite loop too, so it alone is not enough.'),
      ],
    },
  ],
};

export const M04_EXAMS: Exam[] = [M04_EXAM];

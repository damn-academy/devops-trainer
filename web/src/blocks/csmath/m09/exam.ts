// The exam of module 9 (plan §5, module 9). Critical: a closed form for a
// linear recurrence of second order with a negative root of the
// characteristic equation (25) and the order of growth of a
// divide-and-conquer recurrence (25). Then a sum in closed form (15), a proof
// by induction in steps (pool of two, 20) and the beyond task, the
// recurrence T(n) = T(n/3) + T(2n/3) + n with parts of different sizes (15).
// Every task is tagged with its course goal (plan §9) in M09_EXAM_GOALS.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { HANDBOOK } from '../handbook';
import { examTab, math, mathTask, mcq, options, proofTask } from '../shared';
import * as X from './problems/exam-gen';
import { FIB_SUM, MERGE_EXACT } from './proofs';

const E = (x: string) => `csmath.exam.m09.${x}`;

const REC = mathTask(E('recurrence'), math(E('recurrence-q'), bi('Найдите формулу для aₙ, если {rule}, a₀ = {a0}, a₁ = {a1}. Степень записывается знаком «^», отрицательное основание берётся в скобки: (-1)^n.', 'Find a formula for aₙ if {rule}, a₀ = {a0}, a₁ = {a1}. A power is written with the sign ^, and a negative base goes in brackets: (-1)^n.'), X.recNegative, { concepts: ['csmath.linear-recurrence'] }), { weight: 25, critical: true });

const DC = mathTask(E('dc'), math(E('dc-q'), bi('T(n) = {a}T(n/{b}) + {f}. Известно, что T(n) = Θ(nᵖ). Найдите показатель p.', 'T(n) = {a}T(n/{b}) + {f}. It is known that T(n) = Θ(nᵖ). Find the exponent p.'), X.dcExponent, { concepts: ['csmath.master-theorem', 'csmath.divide-and-conquer-recurrence'] }), { weight: 25, critical: true });

const SUM = mathTask(E('sum'), math(E('sum-q'), bi('Найдите сумму {sum}.', 'Find the sum {sum}.'), X.mixedSum, { concepts: ['csmath.closed-form-sum', 'csmath.geometric-series'] }), { weight: 15 });

const PROOF = [
  proofTask(E('proof-fib'), FIB_SUM.steps, bi('Сумма чисел Фибоначчи', 'The sum of Fibonacci numbers'), bi('В редакторе «Сумма чисел Фибоначчи» докажите шагами индукцией, что F₁ + F₂ + … + Fₙ = Fₙ₊₂ − 1.', 'In the editor The sum of Fibonacci numbers, prove in steps by induction that F₁ + F₂ + … + Fₙ = Fₙ₊₂ − 1.'), { weight: 20, pool: 'proof', concepts: ['csmath.induction', 'csmath.recurrence'] }),
  proofTask(E('proof-merge'), MERGE_EXACT.steps, bi('Сравнения сортировки слиянием', 'The comparisons of merge sort'), bi('В редакторе «Сравнения сортировки слиянием» докажите шагами индукцией, что при T(1) = 0 и T(n) = 2T(n/2) + n выполнено T(2ᵏ) = k·2ᵏ.', 'In the editor The comparisons of merge sort, prove in steps by induction that T(1) = 0 and T(n) = 2T(n/2) + n give T(2ᵏ) = k·2ᵏ.'), { weight: 20, pool: 'proof', concepts: ['csmath.induction', 'csmath.divide-and-conquer-recurrence'] }),
];

const BEYOND: ExamTask = {
  id: E('beyond'),
  weight: 15,
  beyond: true,
  kind: 'quiz',
  item: mcq(
    E('beyond-q'),
    bi('В уроках такого не было. Алгоритм делит задачу размера n на две части неравного размера, n/3 и 2n/3, и тратит n на деление и сборку: T(n) = T(n/3) + T(2n/3) + n. Чему равно T(n)? Подсказка: нарисуйте дерево вызовов и сложите размеры частей на каждом уровне.', 'The lessons did not cover this. An algorithm splits a problem of size n into two parts of unequal size, n/3 and 2n/3, and spends n on splitting and assembling: T(n) = T(n/3) + T(2n/3) + n. What is T(n)? A hint: draw the call tree and add up the sizes of the parts on every level.'),
    options(
      [bi('Θ(n log n)', 'Θ(n log n)'), bi('Части каждого уровня в сумме дают n, пока не начнут кончаться ветви, поэтому каждый полный уровень делает n. Самая короткая ветвь кончается через log₃ n уровней, самая длинная через log по основанию 3/2 от n, и оба числа — Θ(log n).', 'The parts of every level add up to n until branches start to end, so every full level does n. The shortest branch ends after log₃ n levels and the longest after the logarithm of n to base 3/2, and both are Θ(log n).')],
      [bi('Θ(n)', 'Θ(n)'), bi('Θ(n) было бы, если бы работа уровней убывала как геометрическая прогрессия. Здесь каждый полный уровень делает n.', 'Θ(n) would hold if the work of the levels shrank like a geometric series. Here every full level does n.')],
      [bi('Θ(n²)', 'Θ(n²)'), bi('Частей на уровне становится больше, но они в сумме не больше n: работа уровня не растёт.', 'The parts on a level multiply, but they add up to at most n: the work of a level does not grow.')],
    ),
    { concepts: ['csmath.divide-and-conquer-recurrence', 'csmath.asymptotic-notation'] },
  ),
};

export const M09_EXAM: Exam = {
  id: 'csmath.exam.m09',
  block: 'csmath',
  title: bi('Экзамен модуля 9', 'Module 9 exam'),
  intro: bi(
    'В экзамене пять заданий. Два из них критические, и без них экзамен не засчитывается даже при высоком балле: формула для линейной рекуррентности второго порядка и порядок роста рекуррентности «разделяй и властвуй». Остальные задания — сумма в замкнутом виде, доказательство индукцией шагами и задание, которого не было в уроках. Ответ можно записывать числом или выражением, например 2^n + 3·(-1)^n; знак ^ означает степень.',
    'The exam has five tasks. Two of them are critical, and without them the exam does not count even with a high score: a formula for a linear recurrence of second order and the order of growth of a divide-and-conquer recurrence. The other tasks are a sum in closed form, a proof by induction in steps and a task the lessons did not cover. An answer may be written as a number or as an expression, such as 2^n + 3·(-1)^n; the sign ^ means a power.',
  ),
  minutes: 50,
  pass: 0.7,
  allowedDocs: [HANDBOOK],
  inTab: examTab(PROOF),
  tasks: [REC, DC, SUM, ...PROOF.map((w) => w.task), BEYOND],
  explain: [
    {
      id: E('explain-factor'),
      prompt: bi('Почему алгоритм из 20·n·log₂ n шагов на больших входах быстрее алгоритма из n²/2 шагов, хотя множитель у него в 40 раз больше?', 'Why is an algorithm of 20·n·log₂ n steps faster on large inputs than one of n²/2 steps, although its factor is 40 times larger?'),
      keyPoints: [
        bi('Множитель лишь сдвигает порог, после которого одна функция обгоняет другую.', 'A factor only moves the threshold after which one function overtakes another.'),
        bi('n² растёт быстрее n log n: отношение n²/(n log n) = n/log n растёт без предела.', 'n² grows faster than n log n: the ratio n²/(n log n) = n/log n grows without limit.'),
        bi('Поэтому начиная с некоторого n (здесь 336) второй алгоритм делает меньше шагов, и дальше разрыв растёт.', 'So from some n on (here 336) the second algorithm does fewer steps, and the gap keeps growing.'),
      ],
    },
    {
      id: E('explain-levels'),
      prompt: bi('Объясните по дереву вызовов, почему T(n) = 2T(n/2) + n растёт как n log n.', 'Explain with the call tree why T(n) = 2T(n/2) + n grows as n log n.'),
      keyPoints: [
        bi('На уровне j вызовов 2ʲ, каждый на части размера n/2ʲ, поэтому уровень делает n.', 'Level j has 2ʲ calls, each on a part of size n/2ʲ, so the level does n.'),
        bi('Уровней log₂ n, пока части не станут размера 1.', 'There are log₂ n levels until the parts have size 1.'),
        bi('Сумма по уровням — n·log₂ n.', 'The sum over the levels is n·log₂ n.'),
      ],
    },
  ],
};

export const M09_EXAMS: Exam[] = [M09_EXAM];

/** The course goal (plan §9) of every exam task: 6 — counting and asymptotics, 2 — proofs. */
export const M09_EXAM_GOALS: Record<string, number> = {
  [E('recurrence')]: 6,
  [E('dc')]: 6,
  [E('sum')]: 6,
  [E('proof-fib')]: 2,
  [E('proof-merge')]: 2,
  [E('beyond')]: 6,
};

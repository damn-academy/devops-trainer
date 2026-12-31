// The exam of module 5 (plan §5, module 5). Critical: Bézout coefficients
// by the extended algorithm (pool of two, 25) and a jug problem (pool of
// two, 20). Then a proof in steps (pool of two, 20), a gcd or lcm problem
// (pool of two, 15), a prime factorization (10) and the beyond task, the
// number of divisors from the factorization (10). Every task is tagged with
// its course goal (plan §9) in M05_EXAM_GOALS.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { HANDBOOK } from '../handbook';
import { examTab, math, mathTask, proofTask } from '../shared';
import * as X from './problems/exam-gen';
import { EUCLID_STEP, JUG_MULT } from './proofs';

const E = (x: string) => `csmath.exam.m05.${x}`;

const BEZOUT: ExamTask[] = [
  mathTask(E('bezout'), math(E('bezout-q'), bi('Найдите расширенным алгоритмом Евклида целые x и y, для которых {a}·x + {b}·y = НОД({a}, {b}). Запишите x и y через запятую; годится любая верная пара.', 'Using the extended Euclidean algorithm, find integers x and y with {a}·x + {b}·y = gcd({a}, {b}). Write x and y separated by a comma; any correct pair will do.'), X.bezoutBig, { concepts: ['csmath.extended-euclid', 'csmath.bezout'] }), { weight: 25, critical: true, pool: 'bezout' }),
  mathTask(E('linear'), math(E('linear-q'), bi('Найдите целые x и y, для которых {a}·x + {b}·y = {c}. Запишите их через запятую; годится любая верная пара.', 'Find integers x and y with {a}·x + {b}·y = {c}. Write them separated by a comma; any correct pair will do.'), X.linearBig, { concepts: ['csmath.extended-euclid', 'csmath.bezout'] }), { weight: 25, critical: true, pool: 'bezout' }),
];

const JUGS: ExamTask[] = [
  mathTask(E('jug-set'), math(E('jug-set-q'), bi('Кружки на {A} и {B} {Bn} без делений, есть кран и раковина. Какие из этих объёмов в литрах можно получить в одной из кружек: {list}? Запишите их через запятую.', 'Jugs of {A} and {B} litres without marks, with a tap and a sink. Which of the amounts {list} litres can be obtained in one of the jugs? Write them separated by commas.'), X.jugSet, { concepts: ['csmath.bezout', 'csmath.gcd'] }), { weight: 20, critical: true, pool: 'jugs' }),
  mathTask(E('jug-count'), math(E('jug-count-q'), bi('Кружки на {A} и {B} {Bn} без делений. Сколько разных объёмов из 1, 2, …, {M} {Mn} можно получить в одной из кружек?', 'Jugs of {A} and {B} litres without marks. How many different amounts among 1, 2, …, {M} litres can be obtained in one of the jugs?'), X.jugCount, { concepts: ['csmath.bezout', 'csmath.gcd'] }), { weight: 20, critical: true, pool: 'jugs' }),
];

const PROOF = [
  proofTask(E('proof-jugs'), JUG_MULT.steps, bi('Объёмы в кружках кратны НОД', 'The amounts in the jugs are multiples of the gcd'), bi('В редакторе «Объёмы в кружках кратны НОД» докажите, что после любой последовательности ходов объём в каждой кружке делится на НОД(A, B). Запишите доказательство шагами; у каждого шага выберите обоснование и шаги, на которые он опирается.', 'In the editor “The amounts in the jugs are multiples of the gcd”, prove that after any sequence of moves the amount in each jug is divisible by gcd(A, B). Write the proof in steps; for every step choose the justification and the steps it rests on.'), { weight: 20, pool: 'proof', concepts: ['csmath.gcd', 'csmath.invariant'] }),
  proofTask(E('proof-step'), EUCLID_STEP.steps, bi('Шаг алгоритма Евклида', 'The step of the Euclidean algorithm'), bi('В редакторе «Шаг алгоритма Евклида» докажите, что при a = b·q + r общие делители пар (a, b) и (b, r) совпадают. Запишите доказательство шагами; у каждого шага выберите обоснование и шаги, на которые он опирается.', 'In the editor “The step of the Euclidean algorithm”, prove that for a = b·q + r the pairs (a, b) and (b, r) have the same common divisors. Write the proof in steps; for every step choose the justification and the steps it rests on.'), { weight: 20, pool: 'proof', concepts: ['csmath.euclid-algorithm'] }),
];

const GCD_LCM: ExamTask[] = [
  mathTask(E('cron'), math(E('cron-q'), bi('Две плановые задачи сервера запускаются: первая каждые {a} {an}, вторая каждые {b}. Сейчас они запустились одновременно. Через сколько минут это случится в следующий раз?', 'Two scheduled jobs of a server run: the first every {a} minutes, the second every {b}. They have just run together. After how many minutes will that happen next?'), X.cronLcm, { concepts: ['csmath.lcm'] }), { weight: 15, pool: 'gcd-lcm' }),
  mathTask(E('gcd'), math(E('gcd-q'), bi('Найдите НОД({a}, {b}).', 'Find gcd({a}, {b}).'), X.gcdBig, { concepts: ['csmath.gcd', 'csmath.euclid-algorithm'] }), { weight: 15, pool: 'gcd-lcm' }),
];

const FACTOR = mathTask(E('factor'), math(E('factor-q'), bi('Разложите {n} на простые и запишите показатели при 2, 3, 5, 7 и 11 через запятую, например 3, 1, 0, 0, 2 для 2³·3·11².', 'Factor {n} into primes and write the exponents of 2, 3, 5, 7 and 11 separated by commas, for example 3, 1, 0, 0, 2 for 2³·3·11².'), X.factorBig, { concepts: ['csmath.fundamental-theorem-arithmetic'] }), { weight: 10 });

const BEYOND = mathTask(E('beyond'), math(E('beyond-q'), bi('В уроках такого не было. Сколько натуральных делителей у числа {n} = {f}, считая 1 и само число? Подсказка: каждый делитель — произведение тех же простых в степенях не выше, чем в разложении.', 'The lessons had no such task. How many natural divisors does the number {n} = {f} have, counting 1 and the number itself? Hint: every divisor is a product of the same primes to powers no higher than in the factorization.'), X.divisorCount, { concepts: ['csmath.fundamental-theorem-arithmetic'] }), { weight: 10, beyond: true });

export const M05_EXAM: Exam = {
  id: 'csmath.exam.m05',
  block: 'csmath',
  title: bi('Экзамен модуля 5', 'Module 5 exam'),
  intro: bi(
    'В экзамене шесть заданий. Два из них критические, и без них экзамен не засчитывается даже при высоком балле: коэффициенты Безу расширенным алгоритмом Евклида и задача о кружках без делений. Остальные задания — доказательство шагами, задача на НОД или НОК, разложение на простые и задание, которого в уроках не было. Доказательство пишется в редакторе над списком заданий. Справочник курса открыт всё время экзамена.',
    'The exam has six tasks. Two of them are critical, and without them the exam does not count even with a high score: Bézout coefficients by the extended Euclidean algorithm and a problem about unmarked jugs. The other tasks are a proof in steps, a gcd or lcm problem, a prime factorization and a task the lessons did not have. The proof is written in the editor above the task list. The course handbook is open for the whole exam.',
  ),
  minutes: 50,
  pass: 0.7,
  allowedDocs: [HANDBOOK],
  inTab: examTab(PROOF),
  tasks: [...BEZOUT, ...JUGS, ...PROOF.map((w) => w.task), ...GCD_LCM, FACTOR, BEYOND],
  explain: [
    {
      id: E('explain-jugs'),
      prompt: bi('Объясните, почему кружками на 6 и 9 литров без делений нельзя отмерить 4 литра, а кружками на 7 и 9 литров можно отмерить любой целый объём до 9 литров.', 'Explain why unmarked jugs of 6 and 9 litres cannot measure 4 litres, while jugs of 7 and 9 litres can measure any whole amount up to 9 litres.'),
      keyPoints: [
        bi('Каждый ход прибавляет или отнимает целую кружку, поэтому объём всегда имеет вид A·x + B·y и делится на НОД(A, B).', 'Every move adds or removes a whole jug, so the amount always has the form A·x + B·y and is divisible by gcd(A, B).'),
        bi('НОД(6, 9) = 3, а 4 на 3 не делится.', 'gcd(6, 9) = 3, and 4 is not divisible by 3.'),
        bi('НОД(7, 9) = 1, и по соотношению Безу достижим каждый целый объём до размера кружки.', 'gcd(7, 9) = 1, and by Bézout’s identity every whole amount up to the jug size can be reached.'),
      ],
    },
    {
      id: E('explain-fast'),
      prompt: bi('Почему алгоритм Евклида находит НОД чисел из сотни цифр за сотни шагов, хотя делителей у таких чисел перебрать невозможно?', 'Why does the Euclidean algorithm find the gcd of hundred-digit numbers in hundreds of steps, although the divisors of such numbers cannot be listed?'),
      keyPoints: [
        bi('Алгоритм не перебирает делители, а заменяет пару (a, b) на (b, a mod b), сохраняя общие делители.', 'The algorithm does not list divisors; it replaces the pair (a, b) with (b, a mod b), keeping the common divisors.'),
        bi('Остатки убывают быстро: худший случай — соседние числа Фибоначчи, и число шагов не больше пятикратного числа цифр меньшего числа (Ламе).', 'The remainders shrink fast: the worst case is neighbouring Fibonacci numbers, and the number of steps is at most five times the number of digits of the smaller number (Lamé).'),
      ],
    },
  ],
};

export const M05_EXAMS: Exam[] = [M05_EXAM];

/** The course goal (plan §9) of every exam task: 4 — modular arithmetic, 2 — proofs. */
export const M05_EXAM_GOALS: Record<string, number> = {
  [E('bezout')]: 4,
  [E('linear')]: 4,
  [E('jug-set')]: 4,
  [E('jug-count')]: 4,
  [E('proof-jugs')]: 2,
  [E('proof-step')]: 2,
  [E('cron')]: 4,
  [E('gcd')]: 4,
  [E('factor')]: 4,
  [E('beyond')]: 4,
};

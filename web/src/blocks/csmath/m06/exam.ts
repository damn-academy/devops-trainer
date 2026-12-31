// The exam of module 6 (plan §5, module 6). Critical: an inverse modulo n
// (pool of two, 25) and a power by Euler's or Fermat's theorem (pool of two,
// 20). Then a system of congruences (pool of two, 15), a proof in steps
// (pool of two, 20), a bucket problem (10) and the beyond task, the last two
// digits of a tower a^(b^c) (10). Every task is tagged with its course goal
// (plan §9) in M06_EXAM_GOALS.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { HANDBOOK } from '../handbook';
import { examTab, math, mathTask, proofTask } from '../shared';
import * as G from './problems/gen';
import * as X from './problems/exam-gen';
import { CRT_UNIQUE, INV_IFF } from './proofs';

const E = (x: string) => `csmath.exam.m06.${x}`;

const INVERSE: ExamTask[] = [
  mathTask(E('inverse-prime'), math(E('inverse-prime-q'), bi('Найдите обратный к {a} по модулю {n}: число x от 1 до {n} − 1, для которого {a}·x ≡ 1 (mod {n}).', 'Find the inverse of {a} modulo {n}: the number x from 1 to {n} − 1 with {a}·x ≡ 1 (mod {n}).'), X.inversePrime, { concepts: ['csmath.modular-inverse', 'csmath.extended-euclid'] }), { weight: 25, critical: true, pool: 'inverse' }),
  mathTask(E('inverse-composite'), math(E('inverse-composite-q'), bi('Найдите обратный к {a} по модулю {n}: число x от 1 до {n} − 1, для которого {a}·x ≡ 1 (mod {n}).', 'Find the inverse of {a} modulo {n}: the number x from 1 to {n} − 1 with {a}·x ≡ 1 (mod {n}).'), X.inverseComposite, { concepts: ['csmath.modular-inverse', 'csmath.extended-euclid'] }), { weight: 25, critical: true, pool: 'inverse' }),
];

const POWER: ExamTask[] = [
  mathTask(E('euler'), math(E('euler-q'), bi('Найдите {a}^{k} mod {n}.', 'Find {a}^{k} mod {n}.'), X.eulerBig, { concepts: ['csmath.euler-theorem', 'csmath.euler-phi'] }), { weight: 20, critical: true, pool: 'power' }),
  mathTask(E('fermat'), math(E('fermat-q'), bi('Число {p} простое. Найдите {a}^{k} mod {p}.', 'The number {p} is prime. Find {a}^{k} mod {p}.'), X.fermatBig, { concepts: ['csmath.fermat-little'] }), { weight: 20, critical: true, pool: 'power' }),
];

const SYSTEM: ExamTask[] = [
  mathTask(E('crt'), math(E('crt-q'), bi('Найдите наименьшее x ≥ 0, для которого x ≡ {r1} (mod {m1}) и x ≡ {r2} (mod {m2}).', 'Find the smallest x ≥ 0 with x ≡ {r1} (mod {m1}) and x ≡ {r2} (mod {m2}).'), X.crtExam, { concepts: ['csmath.crt'] }), { weight: 15, pool: 'system' }),
  mathTask(E('crt-three'), math(E('crt-three-q'), bi('Найдите наименьшее x ≥ 0, для которого x ≡ {r1} (mod {m1}), x ≡ {r2} (mod {m2}) и x ≡ {r3} (mod {m3}).', 'Find the smallest x ≥ 0 with x ≡ {r1} (mod {m1}), x ≡ {r2} (mod {m2}) and x ≡ {r3} (mod {m3}).'), X.crtThree, { concepts: ['csmath.crt'] }), { weight: 15, pool: 'system' }),
];

const PROOF = [
  proofTask(E('proof-inverse'), INV_IFF.steps, bi('Когда существует обратный', 'When the inverse exists'), bi('В редакторе «Когда существует обратный» докажите, что у a есть обратный по модулю n тогда и только тогда, когда НОД(a, n) = 1. Запишите доказательство шагами; у каждого шага выберите обоснование и шаги, на которые он опирается.', 'In the editor “When the inverse exists”, prove that a has an inverse modulo n if and only if gcd(a, n) = 1. Write the proof in steps; for every step choose the justification and the steps it rests on.'), { weight: 20, pool: 'proof', concepts: ['csmath.modular-inverse', 'csmath.bezout'] }),
  proofTask(E('proof-crt'), CRT_UNIQUE.steps, bi('Единственность в китайской теореме', 'Uniqueness in the Chinese theorem'), bi('В редакторе «Единственность в китайской теореме» докажите, что при НОД(m, n) = 1 из x ≡ y по модулям m и n следует x ≡ y (mod m·n). Запишите доказательство шагами; у каждого шага выберите обоснование и шаги, на которые он опирается.', 'In the editor “Uniqueness in the Chinese theorem”, prove that with gcd(m, n) = 1, x ≡ y modulo m and modulo n implies x ≡ y (mod m·n). Write the proof in steps; for every step choose the justification and the steps it rests on.'), { weight: 20, pool: 'proof', concepts: ['csmath.crt'] }),
];

const BUCKETS = mathTask(E('buckets'), math(E('buckets-q'), bi('Ключи кратны {s}, таблица на {m} корзин, номер корзины — ключ mod {m}. Сколько корзин займут ключи, если их очень много?', 'The keys are multiples of {s}, the table has {m} buckets, and the bucket number is key mod {m}. How many buckets will the keys take if there are very many of them?'), G.bucketsUsed, { concepts: ['csmath.hash-modular', 'csmath.gcd'] }), { weight: 10 });

const BEYOND = mathTask(E('beyond'), math(E('beyond-q'), bi('В уроках такого не было. Найдите последние две цифры числа {a}^({b}^{c}), то есть {a} в степени {b}^{c}. Подсказка: φ(100) = 40, поэтому сначала найдите остаток показателя {b}^{c} при делении на 40.', 'The lessons had no such task. Find the last two digits of the number {a}^({b}^{c}), that is, {a} to the power {b}^{c}. Hint: φ(100) = 40, so first find the remainder of the exponent {b}^{c} on division by 40.'), X.towerDigits, { concepts: ['csmath.euler-theorem', 'csmath.fast-exponentiation'] }), { weight: 10, beyond: true });

export const M06_EXAM: Exam = {
  id: 'csmath.exam.m06',
  block: 'csmath',
  title: bi('Экзамен модуля 6', 'Module 6 exam'),
  intro: bi(
    'В экзамене шесть заданий. Два из них критические, и без них экзамен не засчитывается даже при высоком балле: обратный по модулю и степень по теореме Эйлера или Ферма. Остальные задания — система сравнений, доказательство шагами, задача о корзинах и задание, которого в уроках не было. Доказательство пишется в редакторе над списком заданий. Справочник курса открыт всё время экзамена.',
    'The exam has six tasks. Two of them are critical, and without them the exam does not count even with a high score: an inverse modulo n and a power by Euler’s or Fermat’s theorem. The other tasks are a system of congruences, a proof in steps, a bucket problem and a task the lessons did not have. The proof is written in the editor above the task list. The course handbook is open for the whole exam.',
  ),
  minutes: 50,
  pass: 0.7,
  allowedDocs: [HANDBOOK],
  inTab: examTab(PROOF),
  tasks: [...INVERSE, ...POWER, ...SYSTEM, ...PROOF.map((w) => w.task), BUCKETS, BEYOND],
  explain: [
    {
      id: E('explain-buckets'),
      prompt: bi('Объясните, почему таблица на 1000 корзин плохо подходит для ключей, кратных 8, и почему таблица на 1009 корзин с ними справляется.', 'Explain why a table of 1000 buckets suits keys that are multiples of 8 badly, and why a table of 1009 buckets copes with them.'),
      keyPoints: [
        bi('Номер корзины ключа 8k равен 8k − 1000q и делится на НОД(8, 1000) = 8, поэтому заняты лишь 125 корзин.', 'The bucket number of the key 8k is 8k − 1000q and is divisible by gcd(8, 1000) = 8, so only 125 buckets are taken.'),
        bi('1009 простое, НОД(8, 1009) = 1, и 8 обратимо по модулю 1009.', '1009 is prime, gcd(8, 1009) = 1, and 8 has an inverse modulo 1009.'),
        bi('Поэтому 8k пробегает все остатки по модулю 1009, и заняты все корзины.', 'So 8k runs through all remainders modulo 1009, and all buckets are taken.'),
      ],
    },
    {
      id: E('explain-power'),
      prompt: bi('Как посчитать 7^1000003 mod 13, не делая миллиона умножений?', 'How can 7^1000003 mod 13 be computed without a million multiplications?'),
      keyPoints: [
        bi('13 простое и не делит 7, поэтому по малой теореме Ферма 7¹² ≡ 1 (mod 13), и показатель можно заменить его остатком при делении на 12.', '13 is prime and does not divide 7, so by Fermat’s little theorem 7¹² ≡ 1 (mod 13), and the exponent can be replaced by its remainder on division by 12.'),
        bi('Оставшуюся степень считают быстрым возведением: возведение в квадрат и умножение по битам показателя с остатком после каждого шага.', 'The remaining power is computed by fast exponentiation: squaring and multiplying along the bits of the exponent with the remainder taken after every step.'),
      ],
    },
  ],
};

export const M06_EXAMS: Exam[] = [M06_EXAM];

/** The course goal (plan §9) of every exam task: 4 — modular arithmetic, 2 — proofs. */
export const M06_EXAM_GOALS: Record<string, number> = {
  [E('inverse-prime')]: 4,
  [E('inverse-composite')]: 4,
  [E('euler')]: 4,
  [E('fermat')]: 4,
  [E('crt')]: 4,
  [E('crt-three')]: 4,
  [E('proof-inverse')]: 2,
  [E('proof-crt')]: 2,
  [E('buckets')]: 4,
  [E('beyond')]: 4,
};

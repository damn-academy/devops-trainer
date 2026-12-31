// The exam of module 2 (plan §5, module 2). Critical: a proof by
// contradiction written in steps (30) and a counterexample checked by
// substitution (25). Then choosing a method (15), a direct proof from blocks
// (15) and the beyond task, infinitely many primes of the form 4k + 3 or
// 6k + 5 from blocks with the hint about the product (15). Every task is a
// pool of alternatives or a generator, so a retake draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { HANDBOOK } from '../handbook';
import { examTab, math, mathTask, mcq, options, proofTask } from '../shared';
import { primeCounter } from './problems/counter';
import { EXAM_4K3, EXAM_4X6Y, EXAM_6K5, EXAM_CONSEC, EXAM_SQRT5, EXAM_THREE_SUM } from './proofs';

const E = (x: string) => `csmath.exam.m02.${x}`;

const CONTRA = [
  proofTask(E('contra-a'), EXAM_SQRT5.steps, bi('√5 иррационально', '√5 is irrational'), bi('В редакторе «√5 иррационально» докажите от противного, что √5 нельзя записать дробью. Запишите доказательство шагами с обоснованиями.', 'In the editor “√5 is irrational”, prove by contradiction that √5 cannot be written as a fraction. Write the proof in steps with justifications.'), { weight: 30, critical: true, pool: 'contra', concepts: ['csmath.contradiction-proof'] }),
  proofTask(E('contra-b'), EXAM_4X6Y.steps, bi('Уравнение 4x + 6y = 1', 'The equation 4x + 6y = 1'), bi('В редакторе «Уравнение 4x + 6y = 1» докажите от противного, что у этого уравнения нет решений в целых числах. Запишите доказательство шагами с обоснованиями.', 'In the editor “The equation 4x + 6y = 1”, prove by contradiction that this equation has no integer solutions. Write the proof in steps with justifications.'), { weight: 30, critical: true, pool: 'contra', concepts: ['csmath.contradiction-proof'] }),
];

const DIRECT = [
  proofTask(E('direct-a'), EXAM_CONSEC.blocks, bi('Разность квадратов соседних чисел', 'The difference of neighbouring squares'), bi('В редакторе «Разность квадратов соседних чисел» соберите из блоков прямое доказательство.', 'In the editor “The difference of neighbouring squares”, assemble the direct proof from blocks.'), { weight: 15, pool: 'direct', concepts: ['csmath.direct-proof'] }),
  proofTask(E('direct-b'), EXAM_THREE_SUM.blocks, bi('Сумма трёх соседних чисел', 'The sum of three neighbouring numbers'), bi('В редакторе «Сумма трёх соседних чисел» соберите из блоков прямое доказательство.', 'In the editor “The sum of three neighbouring numbers”, assemble the direct proof from blocks.'), { weight: 15, pool: 'direct', concepts: ['csmath.direct-proof'] }),
];

const BEYOND = [
  proofTask(E('beyond-a'), EXAM_4K3.blocks, bi('Простые вида 4k + 3', 'Primes of the form 4k + 3'), bi('В уроках такого доказательства не было. В редакторе «Простые вида 4k + 3» соберите из блоков доказательство того, что простых вида 4k + 3 бесконечно много. Подсказка: произведение чисел вида 4k + 1 снова имеет вид 4k + 1.', 'The lessons had no such proof. In the editor “Primes of the form 4k + 3”, assemble from blocks the proof that there are infinitely many primes of the form 4k + 3. Hint: a product of numbers of the form 4k + 1 is again of the form 4k + 1.'), { weight: 15, beyond: true, pool: 'beyond', concepts: ['csmath.contradiction-proof'] }),
  proofTask(E('beyond-b'), EXAM_6K5.blocks, bi('Простые вида 6k + 5', 'Primes of the form 6k + 5'), bi('В уроках такого доказательства не было. В редакторе «Простые вида 6k + 5» соберите из блоков доказательство того, что простых вида 6k + 5 бесконечно много. Подсказка: произведение чисел вида 6k + 1 снова имеет вид 6k + 1.', 'The lessons had no such proof. In the editor “Primes of the form 6k + 5”, assemble from blocks the proof that there are infinitely many primes of the form 6k + 5. Hint: a product of numbers of the form 6k + 1 is again of the form 6k + 1.'), { weight: 15, beyond: true, pool: 'beyond', concepts: ['csmath.contradiction-proof'] }),
];

const COUNTER: ExamTask[] = ['a', 'b'].map((k) => mathTask(E(`counter-${k}`), math(E(`counter-${k}-q`), bi('Рассмотрим утверждение «для каждого натурального n число {f} простое». Найдите n ≥ 1, при котором это утверждение ложно. Проверка подставит ваше n в выражение.', 'Consider the claim “for every natural n the number {f} is prime”. Find an n ≥ 1 for which the claim fails. The check will substitute your n into the expression.'), primeCounter, { concepts: ['csmath.counterexample'] }), { weight: 25, critical: true, pool: 'counter' }));

const METHOD: ExamTask[] = [
  { id: E('method-a'), weight: 15, pool: 'method', kind: 'quiz', item: mcq(E('method-a-q'), bi('Нужно доказать утверждение «если n² делится на 3, то n делится на 3». Какой способ доказательства подходит для этого лучше всего?', 'You need to prove the claim “if n² is divisible by 3, then n is divisible by 3”. Which method of proof fits best?'), options(
    [bi('Контрапозиция и разбор остатков', 'The contrapositive with remainders'), bi('Верно: контрапозиция утверждает, что если n не делится на 3, то и n² не делится на 3, а квадраты (3k + 1)² и (3k + 2)² при делении на 3 дают остаток 1.', 'Right: the contrapositive says that if n is not divisible by 3, then n² is not either, and the squares (3k + 1)² and (3k + 2)² leave remainder 1 when divided by 3.')],
    [bi('Контрпример', 'A counterexample'), bi('Утверждение верно, поэтому контрпримера к нему не существует.', 'The claim is true, so there is no counterexample to it.')],
    [bi('Проверка для n от 1 до 100', 'Checking n from 1 to 100'), bi('Проверка конечного числа случаев не доказывает утверждение о всех n.', 'Checking finitely many cases does not prove a claim about all n.')],
  ), { concepts: ['csmath.contrapositive'] }) },
  { id: E('method-b'), weight: 15, pool: 'method', kind: 'quiz', item: mcq(E('method-b-q'), bi('Нужно доказать утверждение «каждое натуральное число больше 1 имеет простой делитель». Какой способ доказательства подходит для этого лучше всего?', 'You need to prove the claim “every natural number greater than 1 has a prime divisor”. Which method of proof fits best?'), options(
    [bi('Наименьший контрпример', 'The least counterexample'), bi('Верно: наименьшее число без простого делителя само не простое, поэтому у него есть делитель больше 1 и меньше самого числа. У этого меньшего делителя есть простой делитель, и он же делит исходное число, а это противоречие.', 'Right: the least number with no prime divisor is not prime itself, so it has a divisor greater than 1 and smaller than the number. That smaller divisor has a prime divisor, which also divides the original number, and this is a contradiction.')],
    [bi('Контрпример', 'A counterexample'), bi('Утверждение верно, поэтому контрпримера к нему не существует.', 'The claim is true, so there is no counterexample to it.')],
    [bi('Разбор двух случаев: число чётно или нечётно', 'Two cases: the number is even or odd'), bi('Для нечётного числа такой разбор не подсказывает, где искать простой делитель.', 'For an odd number this split gives no clue where to look for a prime divisor.')],
  ), { concepts: ['csmath.well-ordering'] }) },
];

export const M02_EXAM: Exam = {
  id: 'csmath.exam.m02',
  block: 'csmath',
  title: bi('Экзамен модуля 2', 'Module 2 exam'),
  intro: bi(
    'В экзамене пять заданий: доказательство от противного шагами, контрпример с проверкой подстановкой, выбор способа доказательства, прямое доказательство из блоков и задание за пределами уроков. Доказательство от противного и контрпример считаются критическими заданиями: без верного решения этих двух заданий экзамен не засчитывается. Доказательства строятся в редакторах над списком заданий. Справочник курса открыт на всё время экзамена.',
    'The exam has five tasks: a proof by contradiction in steps, a counterexample checked by substitution, choosing a method of proof, a direct proof from blocks and a task beyond the lessons. The proof by contradiction and the counterexample are critical tasks: the exam does not count unless both are solved correctly. Proofs are built in the editors above the task list. The course handbook is open for the whole exam.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: [HANDBOOK],
  inTab: examTab([...CONTRA, ...DIRECT, ...BEYOND]),
  tasks: [...CONTRA.map((w) => w.task), ...COUNTER, ...METHOD, ...DIRECT.map((w) => w.task), ...BEYOND.map((w) => w.task)],
  explain: [
    {
      id: E('explain-checks'),
      prompt: bi('Коллега проверил утверждение о натуральных числах программой до миллиона и считает его доказанным. Объясните, почему это не доказательство и что нужно, чтобы его опровергнуть.', 'A colleague checked a claim about natural numbers with a program up to a million and considers it proved. Explain why this is not a proof and what is needed to refute it.'),
      keyPoints: [
        bi('Утверждение «для каждого n» говорит о бесконечном количестве случаев, а программа проверила лишь конечное их число.', 'A “for every n” claim speaks about infinitely many cases, and the program checked only finitely many of them.'),
        bi('Доказательством называют рассуждение, которое верно для всех n сразу.', 'A proof is an argument valid for all n at once.'),
        bi('Для опровержения достаточно одного контрпримера, например 40 для n² + n + 41.', 'One counterexample is enough to refute it, for example 40 for n² + n + 41.'),
      ],
    },
  ],
};

export const M02_EXAMS: Exam[] = [M02_EXAM];

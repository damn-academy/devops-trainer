// Problems of the proofsteps showcase with reference, alternative and wrong
// answers, kept apart from the lesson so the tests check them
// (tests/proofsteps-engine.test.ts).

import { bi } from '../../core/i18n';
import type { BlocksProblem } from '../../engine/proofsteps/blocks';
import type { FnDef } from '../../engine/proofsteps/equation';
import type { FindErrorAnswer, FindErrorProblem } from '../../engine/proofsteps/finderror';
import type { FitchLine, FitchProblem } from '../../engine/proofsteps/fitch';
import type { InductionAnswer, InductionProblem } from '../../engine/proofsteps/induction';
import type { StepAnswer, StepsProblem } from '../../engine/proofsteps/steps';

// ── 1. Proof blocks: the sum of two odd numbers is even ───────────────────

export const ODD_BLOCKS: BlocksProblem = {
  id: 'odd-sum',
  statement: bi('Сумма двух нечётных целых чисел чётна.', 'The sum of two odd integers is even.'),
  goal: 'g',
  blocks: [
    { id: 'a', text: bi('Пусть m и n — нечётные целые числа.', 'Let m and n be odd integers.') },
    { id: 'b', text: bi('Тогда m = 2a + 1 для некоторого целого a.', 'Then m = 2a + 1 for some integer a.'), need: 'a' },
    { id: 'c', text: bi('И n = 2b + 1 для некоторого целого b.', 'And n = 2b + 1 for some integer b.'), need: 'a' },
    { id: 'd', text: bi('Сложим: m + n = 2a + 2b + 2.', 'Add them: m + n = 2a + 2b + 2.'), need: { all: ['b', 'c'] } },
    { id: 'e1', text: bi('Вынесем 2 за скобки: m + n = 2(a + b + 1).', 'Factor out 2: m + n = 2(a + b + 1).'), need: 'd' },
    { id: 'e2', text: bi('Сгруппируем единицы: m + n = (2a + 1) + (2b + 1) = 2(a + b + 1).', 'Group the ones: m + n = (2a + 1) + (2b + 1) = 2(a + b + 1).'), need: { all: ['b', 'c'] } },
    { id: 'g', text: bi('Число a + b + 1 целое, поэтому m + n чётно.', 'The number a + b + 1 is an integer, so m + n is even.'), need: { any: ['e1', 'e2'] } },
    { id: 'x1', text: bi('Тогда m = 2a и n = 2b для некоторых целых a и b.', 'Then m = 2a and n = 2b for some integers a and b.'), distractor: bi('так записываются чётные числа, а m и n нечётны.', 'this is how even numbers are written, and m and n are odd.') },
    { id: 'x2', text: bi('Сложим: m + n = 2a + 2b + 1, а это число нечётно.', 'Add them: m + n = 2a + 2b + 1, and this number is odd.'), distractor: bi('при сложении потеряна одна из двух единиц: 1 + 1 = 2.', 'one of the two ones was lost in the addition: 1 + 1 = 2.') },
  ],
};
/** Two correct proofs by different routes, each in two orders of b and c. */
export const ODD_REFERENCE = ['a', 'b', 'c', 'd', 'e1', 'g'];
export const ODD_ALTERNATIVES = [['a', 'c', 'b', 'd', 'e1', 'g'], ['a', 'b', 'c', 'e2', 'g'], ['a', 'c', 'b', 'e2', 'g']];
/** Wrong: a missing dependency, a wrong order, a distractor, an unneeded line. */
export const ODD_MISSING = ['a', 'b', 'd', 'e1', 'g'];
export const ODD_ORDER = ['a', 'b', 'd', 'c', 'e1', 'g'];
export const ODD_DISTRACTOR = ['a', 'x1', 'd', 'e1', 'g'];
export const ODD_UNUSED = ['a', 'b', 'c', 'd', 'e1', 'e2', 'g'];

// ── 2. Steps with justifications: divisibility is transitive ──────────────

export const DIV_STEPS: StepsProblem = {
  id: 'div-trans',
  theorem: bi('Для целых a, b, c: если a | b и b | c, то a | c (запись a | b читается «a делит b»).', 'For integers a, b, c: if a | b and b | c, then a | c (a | b reads “a divides b”).'),
  goal: 's7',
  assumptions: ['s1', 's2'],
  defs: [{ id: 'div', text: bi('a | b означает, что b = a·m для некоторого целого m', 'a | b means that b = a·m for some integer m') }],
  lemmas: [{ id: 'prod', text: bi('произведение целых чисел — целое число', 'the product of integers is an integer') }],
  statements: [
    { id: 's1', text: 'a | b' },
    { id: 's2', text: 'b | c' },
    { id: 's3', text: bi('b = a·m для некоторого целого m', 'b = a·m for some integer m'), accept: [{ by: 'def', ref: 'div', steps: ['s1'] }] },
    { id: 's4', text: bi('c = b·l для некоторого целого l', 'c = b·l for some integer l'), accept: [{ by: 'def', ref: 'div', steps: ['s2'] }] },
    { id: 's5', text: 'c = a·(m·l)', accept: [{ by: 'step', steps: ['s3', 's4'] }, { by: 'algebra', steps: ['s3', 's4'] }] },
    { id: 's6', text: bi('m·l — целое число', 'm·l is an integer'), accept: [{ by: 'lemma', ref: 'prod', steps: ['s3', 's4'] }] },
    { id: 's7', text: 'a | c', accept: [{ by: 'def', ref: 'div', steps: ['s5', 's6'] }] },
    { id: 'w1', text: 'c = a·m', wrong: bi('m — множитель для b, а не для c.', 'm is the multiplier for b, not for c.') },
  ],
};
export const DIV_REFERENCE: StepAnswer[] = [
  { stmt: 's1', by: 'assume' },
  { stmt: 's2', by: 'assume' },
  { stmt: 's3', by: 'def', ref: 'div', cites: [1] },
  { stmt: 's4', by: 'def', ref: 'div', cites: [2] },
  { stmt: 's5', by: 'step', cites: [3, 4] },
  { stmt: 's6', by: 'lemma', ref: 'prod', cites: [3, 4] },
  { stmt: 's7', by: 'def', ref: 'div', cites: [5, 6] },
];
/** Another valid order: both assumptions unfolded before the second one is introduced. */
export const DIV_ALTERNATIVE: StepAnswer[] = [
  { stmt: 's1', by: 'assume' },
  { stmt: 's3', by: 'def', ref: 'div', cites: [1] },
  { stmt: 's2', by: 'assume' },
  { stmt: 's4', by: 'def', ref: 'div', cites: [3] },
  { stmt: 's5', by: 'algebra', cites: [2, 4] },
  { stmt: 's6', by: 'lemma', ref: 'prod', cites: [2, 4] },
  { stmt: 's7', by: 'def', ref: 'div', cites: [5, 6] },
];
/** Wrong: step 5 does not cite step 4 it rests on. */
export const DIV_MISSING: StepAnswer[] = DIV_REFERENCE.map((s, i) => (i === 4 ? { ...s, cites: [3] } : s));
/** Wrong: step 3 cites step 4, which comes later. */
export const DIV_ORDER: StepAnswer[] = DIV_REFERENCE.map((s, i) => (i === 2 ? { ...s, cites: [4] } : s));

// ── 3. The induction template: 1 + 2 + … + n = n(n + 1)/2 ─────────────────

export const SUM_FN: FnDef = {
  name: 'S',
  real: (n) => { let s = 0; for (let i = 1; i <= n; i++) s += i; return s; },
  def: { param: 'n', body: 'S(n-1) + n' },
};

export const SUM_INDUCTION: InductionProblem = {
  id: 'sum-n',
  theorem: bi('Для каждого целого n ≥ 1 сумма S(n) = 1 + 2 + … + n равна n(n + 1)/2. По определению S(1) = 1 и S(n) = S(n − 1) + n.', 'For every integer n ≥ 1 the sum S(n) = 1 + 2 + … + n equals n(n + 1)/2. By definition S(1) = 1 and S(n) = S(n − 1) + n.'),
  v: 'n',
  start: 1,
  P: 'S(n) = n(n+1)/2',
  fns: [SUM_FN],
  conclusions: [
    { id: 'all', text: bi('Следовательно, P(n) верно для каждого целого n ≥ 1.', 'Therefore P(n) holds for every integer n ≥ 1.'), correct: true },
    { id: 'k', text: bi('Следовательно, P(k) верно.', 'Therefore P(k) holds.'), why: bi('k было произвольным числом внутри шага; заключение говорит обо всех n.', 'k was an arbitrary number inside the step; the conclusion speaks about every n.') },
    { id: 'every', text: bi('Следовательно, P(n) верно для всех целых n.', 'Therefore P(n) holds for all integers n.'), why: bi('база проверена при n = 1, поэтому про n ≤ 0 доказательство ничего не говорит.', 'the base was checked at n = 1, so the proof says nothing about n ≤ 0.') },
  ],
};
export const SUM_REFERENCE: InductionAnswer = {
  P: 'S(n) = n(n+1)/2',
  v: 'n',
  start: 1,
  base: [{ n: 1, lhs: 1, rhs: 1 }],
  assume: 'S(k) = k(k+1)/2',
  goal: 'S(k+1) = (k+1)(k+2)/2',
  chain: [
    { expr: 'S(k+1)', by: 'algebra' },
    { expr: 'S(k) + (k+1)', by: 'def' },
    { expr: 'k(k+1)/2 + (k+1)', by: 'ih' },
    { expr: '(k+1)(k+2)/2', by: 'algebra' },
  ],
  conclusion: 'all',
};
/** Another valid chain: the hypothesis and the algebra in a different split. */
export const SUM_ALTERNATIVE: InductionAnswer = {
  ...SUM_REFERENCE,
  P: 'n(n+1)/2 = S(n)',
  chain: [
    { expr: 'S(k+1)', by: 'algebra' },
    { expr: 'S(k) + k + 1', by: 'def' },
    { expr: '(k^2 + k)/2 + k + 1', by: 'ih' },
    { expr: '(k^2 + 3k + 2)/2', by: 'algebra' },
    { expr: '(k+1)(k+2)/2', by: 'algebra' },
  ],
};
/** Wrong: the chain skips the hypothesis and claims the closed form by algebra. */
export const SUM_NO_IH: InductionAnswer = { ...SUM_REFERENCE, chain: [{ expr: 'S(k+1)', by: 'algebra' }, { expr: 'S(k) + (k+1)', by: 'def' }, { expr: '(k+1)(k+2)/2', by: 'algebra' }] };
/** Wrong: assumes P(k + 1), the error the CS103 guide warns about. */
export const SUM_BACKWARDS: InductionAnswer = { ...SUM_REFERENCE, assume: 'S(k+1) = (k+1)(k+2)/2' };

// ── 4. Natural deduction ──────────────────────────────────────────────────

export const HS_FITCH: FitchProblem = { id: 'hs', premises: ['P → Q', 'Q → R'], goal: 'P → R' };
export const HS_REFERENCE: FitchLine[] = [
  { depth: 0, formula: 'P → Q', rule: 'PR' },
  { depth: 0, formula: 'Q → R', rule: 'PR' },
  { depth: 1, formula: 'P', rule: 'AS' },
  { depth: 1, formula: 'Q', rule: '→E', cites: '1, 3' },
  { depth: 1, formula: 'R', rule: '→E', cites: '2, 4' },
  { depth: 0, formula: 'P → R', rule: '→I', cites: '3–5' },
];
/** Another valid proof in ASCII, through modus tollens and indirect proof. */
export const HS_ALTERNATIVE: FitchLine[] = [
  { depth: 0, formula: 'P -> Q', rule: 'PR' },
  { depth: 0, formula: 'Q -> R', rule: 'PR' },
  { depth: 1, formula: 'P', rule: 'AS' },
  { depth: 2, formula: '~R', rule: 'AS' },
  { depth: 2, formula: '~Q', rule: 'MT', cites: '2, 4' },
  { depth: 2, formula: '~P', rule: 'MT', cites: '1, 5' },
  { depth: 2, formula: '#', rule: '~E', cites: '6, 3' },
  { depth: 1, formula: 'R', rule: 'IP', cites: '4-7' },
  { depth: 0, formula: 'P -> R', rule: '->I', cites: '3-8' },
];
/** Wrong: cites line 4 of a closed subproof (the subproof is gone). */
export const HS_CLOSED: FitchLine[] = [...HS_REFERENCE, { depth: 0, formula: 'Q', rule: 'R', cites: '4' }];

export const ALL_FITCH: FitchProblem = { id: 'all', premises: ['∀x(Fx → Gx)', '∀x Fx'], goal: '∀x Gx' };
export const ALL_REFERENCE: FitchLine[] = [
  { depth: 0, formula: '∀x(Fx → Gx)', rule: 'PR' },
  { depth: 0, formula: '∀x Fx', rule: 'PR' },
  { depth: 0, formula: 'Fa → Ga', rule: '∀E', cites: '1' },
  { depth: 0, formula: 'Fa', rule: '∀E', cites: '2' },
  { depth: 0, formula: 'Ga', rule: '→E', cites: '3, 4' },
  { depth: 0, formula: '∀x Gx', rule: '∀I', cites: '5' },
];

// ── 5. Find the error ─────────────────────────────────────────────────────

export const HORSES: FindErrorProblem = {
  id: 'horses',
  claim: bi('«Теорема»: все лошади одной масти. «Доказательство» индукцией по числу лошадей n в группе.', '“Theorem”: all horses are the same colour. “Proof” by induction on the number n of horses in a group.'),
  steps: [
    bi('P(n): в любой группе из n лошадей все лошади одной масти.', 'P(n): in any group of n horses all horses are the same colour.'),
    bi('База: в группе из одной лошади все лошади одной масти.', 'Base: in a group of one horse all horses are the same colour.'),
    bi('Предположим P(k) и возьмём группу из k + 1 лошади.', 'Assume P(k) and take a group of k + 1 horses.'),
    bi('Уберём первую лошадь: оставшиеся k одной масти по предположению. Уберём последнюю: оставшиеся k тоже одной масти.', 'Remove the first horse: the remaining k are the same colour by the hypothesis. Remove the last one: the remaining k are also the same colour.'),
    bi('Эти две группы пересекаются, поэтому все k + 1 лошадей одной масти.', 'These two groups overlap, so all k + 1 horses are the same colour.'),
    bi('По индукции все лошади одной масти.', 'By induction all horses are the same colour.'),
  ],
  wrong: 4,
  reasons: [
    { id: 'overlap', text: bi('При k = 1 две группы по одной лошади не пересекаются, и переход от одной лошади к двум не работает.', 'For k = 1 the two groups of one horse do not overlap, and the step from one horse to two fails.'), correct: true },
    { id: 'base', text: bi('База неверна: одна лошадь не может быть «одной масти».', 'The base is wrong: one horse cannot be “the same colour”.'), why: bi('Про одну лошадь утверждение верно: с ней в группе никого нет.', 'The statement is true for one horse: nobody else is in the group.') },
    { id: 'ih', text: bi('Предположение применено к группе, в которой больше k лошадей.', 'The hypothesis is applied to a group with more than k horses.'), why: bi('Обе группы в шаге 4 состоят ровно из k лошадей.', 'Both groups in step 4 have exactly k horses.') },
  ],
  keys: { ru: [['не', 'пересек'], ['нет', 'общ'], ['k', '1']], en: [['not', 'overlap'], ['don', 'overlap'], ['no', 'common'], ['k', '1']] },
  explain: bi('Шаг 4 опирается на общую лошадь двух групп, а при k = 1 её нет: группы {первая} и {вторая} не пересекаются. Поэтому P(1) не влечёт P(2), и вся цепочка рвётся на первом же звене.', 'Step 4 relies on a horse common to the two groups, and for k = 1 there is none: the groups {first} and {second} do not overlap. So P(1) does not imply P(2), and the whole chain breaks at its first link.'),
};
export const HORSES_RIGHT: FindErrorAnswer = { step: 4, reason: 'overlap' };
export const HORSES_TEXT: FindErrorAnswer = { step: 4, text: 'when k = 1 the two groups do not overlap' };
export const HORSES_WRONG_STEP: FindErrorAnswer = { step: 1, reason: 'base' };

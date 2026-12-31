// Proofs of module 9: the geometric sum by shifting it, Gauss's sum by
// pairing terms, the lower bound of the harmonic numbers by grouping terms
// between powers of two (the lesson on sums), the sum of Fibonacci numbers by
// induction (the lesson on recurrences), the exact solution of the merge sort
// recurrence at powers of two by induction (the lesson on divide and
// conquer), and three «find the error» problems: n terms that are each O(1),
// an induction that loses its constant, and the master theorem applied to a
// recurrence that does not divide.

import { bi } from '../../../core/i18n';
import type { FindErrorProblem } from '../../../engine/proofsteps/finderror';
import type { ProofCase } from '../shared';
import { both } from '../m05/prove';

const P = (x: string) => `csmath-m09-${x}`;

const INDUCTION = { id: 'induction', text: bi('если верны база и шаг, утверждение верно для всех n от базы и дальше', 'if the base and the step hold, the statement holds for every n from the base on') };
const FIB = { id: 'fib', text: bi('числа Фибоначчи: F₁ = F₂ = 1 и Fₙ₊₂ = Fₙ₊₁ + Fₙ', 'the Fibonacci numbers: F₁ = F₂ = 1 and Fₙ₊₂ = Fₙ₊₁ + Fₙ') };
const HARM = { id: 'harm', text: bi('Hₙ = 1 + 1/2 + 1/3 + … + 1/n', 'Hₙ = 1 + 1/2 + 1/3 + … + 1/n') };
const MERGE = { id: 'merge', text: bi('T(1) = 0 и T(n) = 2T(n/2) + n для n = 2, 4, 8, …', 'T(1) = 0 and T(n) = 2T(n/2) + n for n = 2, 4, 8, …') };

// ── the geometric sum ──

export const GEOM = both(P('geom'), bi('Для q ≠ 1 сумма 1 + q + q² + … + qⁿ равна (qⁿ⁺¹ − 1)/(q − 1).', 'For q ≠ 1 the sum 1 + q + q² + … + qⁿ equals (qⁿ⁺¹ − 1)/(q − 1).'), [
  { id: 'name', text: bi('Обозначим S = 1 + q + q² + … + qⁿ.', 'Let S = 1 + q + q² + … + qⁿ.') },
  { id: 'times', text: bi('Умножим на q: q·S = q + q² + … + qⁿ + qⁿ⁺¹.', 'Multiply by q: q·S = q + q² + … + qⁿ + qⁿ⁺¹.'), need: ['name'], by: 'algebra' },
  { id: 'sub', text: bi('Вычтем S из q·S: слагаемые от q до qⁿ сокращаются, и q·S − S = qⁿ⁺¹ − 1.', 'Subtract S from q·S: the terms from q to qⁿ cancel, and q·S − S = qⁿ⁺¹ − 1.'), need: ['name', 'times'], by: 'algebra' },
  { id: 'factor', text: bi('Левая часть равна (q − 1)·S, поэтому (q − 1)·S = qⁿ⁺¹ − 1.', 'The left side is (q − 1)·S, so (q − 1)·S = qⁿ⁺¹ − 1.'), need: ['sub'], by: 'algebra' },
  { id: 'g', text: bi('q ≠ 1, поэтому на q − 1 можно разделить: S = (qⁿ⁺¹ − 1)/(q − 1).', 'q ≠ 1, so we may divide by q − 1: S = (qⁿ⁺¹ − 1)/(q − 1).'), need: ['factor'], by: 'algebra' },
], [
  { id: 'x-n', text: bi('В сумме n слагаемых, каждое не больше qⁿ, поэтому S = n·qⁿ.', 'The sum has n terms, each at most qⁿ, so S = n·qⁿ.'), why: bi('слагаемых n + 1, и они не равны: это только оценка сверху, а не равенство.', 'there are n + 1 terms, and they are not equal: this is only an upper bound, not an equality.') },
]);

// ── Gauss's sum by pairing ──

export const GAUSS = both(P('gauss'), bi('1 + 2 + … + n = n(n + 1)/2.', '1 + 2 + … + n = n(n + 1)/2.'), [
  { id: 'name', text: bi('Обозначим S = 1 + 2 + … + n.', 'Let S = 1 + 2 + … + n.') },
  { id: 'rev', text: bi('Запишем ту же сумму в обратном порядке: S = n + (n − 1) + … + 1.', 'Write the same sum backwards: S = n + (n − 1) + … + 1.'), need: ['name'], by: 'algebra' },
  { id: 'pairs', text: bi('Сложим две записи по столбцам: в каждом столбце k + (n + 1 − k) = n + 1.', 'Add the two lines column by column: every column gives k + (n + 1 − k) = n + 1.'), need: ['name', 'rev'], by: 'algebra' },
  { id: 'twice', text: bi('Столбцов n, поэтому 2S = n(n + 1).', 'There are n columns, so 2S = n(n + 1).'), need: ['pairs'], by: 'algebra' },
  { id: 'g', text: bi('Значит, S = n(n + 1)/2.', 'So S = n(n + 1)/2.'), need: ['twice'], by: 'algebra' },
], [
  { id: 'x-half', text: bi('Столбцов n/2, поэтому S = n(n + 1)/2.', 'There are n/2 columns, so S = n(n + 1)/2.'), why: bi('в каждой записи по n слагаемых, и столбцов тоже n; деление на 2 появляется потому, что сумма записана дважды.', 'each line has n terms, and there are n columns too; the division by 2 comes from writing the sum twice.') },
]);

// ── the harmonic numbers grow: H(2ᵏ) ≥ 1 + k/2 ──

export const HARMONIC = both(P('harmonic'), bi('Для каждого k ≥ 0 выполнено H(2ᵏ) ≥ 1 + k/2, поэтому гармонические числа растут без предела.', 'For every k ≥ 0, H(2ᵏ) ≥ 1 + k/2, so the harmonic numbers grow without limit.'), [
  { id: 'split', text: bi('Разобьём слагаемые H(2ᵏ) после первого на k групп: от 1/2 до 1/2, от 1/3 до 1/4, от 1/5 до 1/8, …, от 1/(2ᵏ⁻¹ + 1) до 1/2ᵏ.', 'Split the terms of H(2ᵏ) after the first into k groups: from 1/2 to 1/2, from 1/3 to 1/4, from 1/5 to 1/8, …, from 1/(2ᵏ⁻¹ + 1) to 1/2ᵏ.'), by: 'def', ref: 'harm' },
  { id: 'size', text: bi('В группе с номером j слагаемых 2ʲ⁻¹, и каждое не меньше последнего, 1/2ʲ.', 'Group number j has 2ʲ⁻¹ terms, and each is at least the last one, 1/2ʲ.'), need: ['split'], by: 'algebra' },
  { id: 'half', text: bi('Поэтому сумма каждой группы не меньше 2ʲ⁻¹·1/2ʲ = 1/2.', 'So the sum of every group is at least 2ʲ⁻¹·1/2ʲ = 1/2.'), need: ['size'], by: 'algebra' },
  { id: 'add', text: bi('Первое слагаемое 1 и k групп, каждая не меньше 1/2, дают H(2ᵏ) ≥ 1 + k/2.', 'The first term 1 and k groups of at least 1/2 each give H(2ᵏ) ≥ 1 + k/2.'), need: ['split', 'half'], by: 'algebra' },
  { id: 'g', text: bi('1 + k/2 растёт без предела вместе с k, а Hₙ растёт с n, поэтому Hₙ превосходит любое число.', '1 + k/2 grows without limit with k, and Hₙ grows with n, so Hₙ exceeds any number.'), need: ['add'], by: 'step' },
], [
  { id: 'x-small', text: bi('Слагаемые 1/n стремятся к нулю, поэтому сумма ограничена.', 'The terms 1/n tend to zero, so the sum is bounded.'), why: bi('малость слагаемых не ограничивает сумму: в каждой группе их всё больше, и группа всё равно даёт не меньше 1/2.', 'small terms do not bound the sum: every group has more of them, and each group still gives at least 1/2.') },
], { defs: [HARM] });

// ── F₁ + F₂ + … + Fₙ = Fₙ₊₂ − 1 by induction ──

export const FIB_SUM = both(P('fib-sum'), bi('Для каждого n ≥ 1 выполнено F₁ + F₂ + … + Fₙ = Fₙ₊₂ − 1.', 'For every n ≥ 1, F₁ + F₂ + … + Fₙ = Fₙ₊₂ − 1.'), [
  { id: 'p', text: bi('Пусть P(n): «F₁ + … + Fₙ = Fₙ₊₂ − 1». Докажем P(n) для всех n ≥ 1 индукцией по n.', 'Let P(n) be “F₁ + … + Fₙ = Fₙ₊₂ − 1”. We prove P(n) for all n ≥ 1 by induction on n.') },
  { id: 'base', text: bi('База: F₁ = 1, а F₃ − 1 = 2 − 1 = 1, значит, P(1) верно.', 'Base: F₁ = 1 and F₃ − 1 = 2 − 1 = 1, so P(1) holds.'), need: ['p'], by: 'def', ref: 'fib', group: 'base' },
  { id: 'ih', text: bi('Шаг. Пусть k ≥ 1 и P(k) верно: F₁ + … + Fₖ = Fₖ₊₂ − 1.', 'Step. Let k ≥ 1 and suppose P(k): F₁ + … + Fₖ = Fₖ₊₂ − 1.') },
  { id: 'use', text: bi('Тогда F₁ + … + Fₖ + Fₖ₊₁ = Fₖ₊₂ − 1 + Fₖ₊₁ по предположению индукции.', 'Then F₁ + … + Fₖ + Fₖ₊₁ = Fₖ₊₂ − 1 + Fₖ₊₁ by the induction hypothesis.'), need: ['ih'], by: 'ih' },
  { id: 'next', text: bi('Fₖ₊₂ + Fₖ₊₁ = Fₖ₊₃, поэтому сумма равна Fₖ₊₃ − 1, и P(k + 1) верно.', 'Fₖ₊₂ + Fₖ₊₁ = Fₖ₊₃, so the sum equals Fₖ₊₃ − 1, and P(k + 1) holds.'), need: ['use'], by: 'def', ref: 'fib' },
  { id: 'g', text: bi('По индукции F₁ + … + Fₙ = Fₙ₊₂ − 1 для каждого n ≥ 1.', 'By induction F₁ + … + Fₙ = Fₙ₊₂ − 1 for every n ≥ 1.'), need: ['base', 'next'], by: 'rule', ref: 'induction' },
], [
  { id: 'x-check', text: bi('Проверим n = 1, 2, 3, 4: 1 = 1, 2 = 2, 4 = 4, 7 = 7. Равенство верно для всех n.', 'Check n = 1, 2, 3, 4: 1 = 1, 2 = 2, 4 = 4, 7 = 7. The equality holds for every n.'), why: bi('несколько проверок не доказывают равенство для всех n: нужен шаг от k к k + 1.', 'a few checks do not prove the equality for every n: a step from k to k + 1 is needed.') },
], { defs: [FIB], rules: [INDUCTION], ih: 'ih' });

// ── merge sort at powers of two: T(2ᵏ) = k·2ᵏ ──

export const MERGE_EXACT = both(P('merge-exact'), bi('Если T(1) = 0 и T(n) = 2T(n/2) + n, то T(2ᵏ) = k·2ᵏ, то есть T(n) = n·log₂ n при n = 2ᵏ.', 'If T(1) = 0 and T(n) = 2T(n/2) + n, then T(2ᵏ) = k·2ᵏ, that is T(n) = n·log₂ n at n = 2ᵏ.'), [
  { id: 'p', text: bi('Пусть P(k): «T(2ᵏ) = k·2ᵏ». Докажем P(k) для всех k ≥ 0 индукцией по k.', 'Let P(k) be “T(2ᵏ) = k·2ᵏ”. We prove P(k) for all k ≥ 0 by induction on k.') },
  { id: 'base', text: bi('База: T(2⁰) = T(1) = 0 = 0·2⁰, значит, P(0) верно.', 'Base: T(2⁰) = T(1) = 0 = 0·2⁰, so P(0) holds.'), need: ['p'], by: 'def', ref: 'merge', group: 'base' },
  { id: 'ih', text: bi('Шаг. Пусть k ≥ 0 и P(k) верно: T(2ᵏ) = k·2ᵏ.', 'Step. Let k ≥ 0 and suppose P(k): T(2ᵏ) = k·2ᵏ.') },
  { id: 'rec', text: bi('По рекуррентности T(2ᵏ⁺¹) = 2T(2ᵏ) + 2ᵏ⁺¹.', 'By the recurrence T(2ᵏ⁺¹) = 2T(2ᵏ) + 2ᵏ⁺¹.'), need: ['ih'], by: 'def', ref: 'merge' },
  { id: 'use', text: bi('По предположению индукции это 2·k·2ᵏ + 2ᵏ⁺¹ = k·2ᵏ⁺¹ + 2ᵏ⁺¹.', 'By the induction hypothesis this is 2·k·2ᵏ + 2ᵏ⁺¹ = k·2ᵏ⁺¹ + 2ᵏ⁺¹.'), need: ['rec', 'ih'], by: 'ih' },
  { id: 'next', text: bi('k·2ᵏ⁺¹ + 2ᵏ⁺¹ = (k + 1)·2ᵏ⁺¹, поэтому P(k + 1) верно.', 'k·2ᵏ⁺¹ + 2ᵏ⁺¹ = (k + 1)·2ᵏ⁺¹, so P(k + 1) holds.'), need: ['use'], by: 'algebra' },
  { id: 'g', text: bi('По индукции T(2ᵏ) = k·2ᵏ для каждого k ≥ 0.', 'By induction T(2ᵏ) = k·2ᵏ for every k ≥ 0.'), need: ['base', 'next'], by: 'rule', ref: 'induction' },
], [
  { id: 'x-o', text: bi('T(2ᵏ⁺¹) = 2T(2ᵏ) + 2ᵏ⁺¹ = O(2ᵏ), потому что каждое слагаемое O(2ᵏ).', 'T(2ᵏ⁺¹) = 2T(2ᵏ) + 2ᵏ⁺¹ = O(2ᵏ), because every term is O(2ᵏ).'), why: bi('T(2ᵏ) = k·2ᵏ растёт быстрее 2ᵏ, и в точном доказательстве нельзя заменять слагаемые оценками.', 'T(2ᵏ) = k·2ᵏ grows faster than 2ᵏ, and an exact proof cannot replace terms by bounds.') },
], { defs: [MERGE], rules: [INDUCTION], ih: 'ih' });

// ── find the error ──

export const FIND_TERMS: FindErrorProblem = {
  id: P('find-terms'),
  claim: bi('«Теорема»: 1 + 2 + … + n = O(n). «Доказательство».', '“Theorem”: 1 + 2 + … + n = O(n). “Proof”.'),
  steps: [
    bi('Каждое слагаемое k — фиксированное число, то есть O(1).', 'Every term k is a fixed number, that is O(1).'),
    bi('В сумме n слагаемых.', 'The sum has n terms.'),
    bi('Сумма n слагаемых, каждое из которых O(1), есть n·O(1) = O(n).', 'A sum of n terms, each O(1), is n·O(1) = O(n).'),
  ],
  wrong: 0,
  reasons: [
    { id: 'grows', text: bi('Слагаемое k не ограничено одной константой: последнее слагаемое равно n и растёт вместе с n. На самом деле сумма равна n(n + 1)/2 = Θ(n²).', 'The term k is not bounded by one constant: the last term is n and grows with n. In fact the sum is n(n + 1)/2 = Θ(n²).'), correct: true },
    { id: 'count', text: bi('Слагаемых не n.', 'There are not n terms.'), why: bi('слагаемых ровно n: от 1 до n.', 'there are exactly n terms: from 1 to n.') },
    { id: 'mult', text: bi('n·O(1) не равно O(n).', 'n·O(1) is not O(n).'), why: bi('если константа одна на все слагаемые, n·O(1) = O(n) верно; ошибка раньше, в слове «каждое».', 'if one constant serves all terms, n·O(1) = O(n) is right; the error is earlier, in the word “every”.') },
  ],
  keys: { ru: [['растёт'], ['последн', 'n'], ['квадрат'], ['одной', 'констант']], en: [['grows'], ['last', 'n'], ['square'], ['one', 'constant']] },
  explain: bi('O(1) означает «не больше одной и той же константы при всех n». Слагаемое k при k = n равно n, и никакая константа его не ограничивает. Сумма равна n(n + 1)/2, это Θ(n²).', 'O(1) means “at most one and the same constant for every n”. The term k at k = n equals n, and no constant bounds it. The sum is n(n + 1)/2, which is Θ(n²).'),
};
export const FIND_TERMS_CASE: ProofCase = { mode: 'finderror', problem: FIND_TERMS, right: [{ step: 0, reason: 'grows' }, { step: 0, text: 'последнее слагаемое равно n и растёт' }], wrong: [{ step: 1, reason: 'count' }, { step: 2, reason: 'mult' }] };

export const FIND_CONST: FindErrorProblem = {
  id: P('find-const'),
  claim: bi('«Теорема»: если T(1) = 1 и T(n) = 2T(n/2) + n, то T(n) = O(n). «Доказательство» индукцией.', '“Theorem”: if T(1) = 1 and T(n) = 2T(n/2) + n, then T(n) = O(n). “Proof” by induction.'),
  steps: [
    bi('Докажем, что T(n) ≤ c·n для некоторой константы c и всех n = 1, 2, 4, …', 'We prove that T(n) ≤ c·n for some constant c and all n = 1, 2, 4, …'),
    bi('База: T(1) = 1 ≤ c при c ≥ 1.', 'Base: T(1) = 1 ≤ c for c ≥ 1.'),
    bi('Шаг: пусть T(n/2) ≤ c·n/2. Тогда T(n) = 2T(n/2) + n ≤ c·n + n.', 'Step: suppose T(n/2) ≤ c·n/2. Then T(n) = 2T(n/2) + n ≤ c·n + n.'),
    bi('c·n + n = (c + 1)·n = O(n), поэтому T(n) = O(n).', 'c·n + n = (c + 1)·n = O(n), so T(n) = O(n).'),
  ],
  wrong: 3,
  reasons: [
    { id: 'const', text: bi('Шаг должен доказать то же неравенство T(n) ≤ c·n с той же константой c, а получено (c + 1)·n. Константа растёт на 1 на каждом уровне, и после log₂ n уровней она уже не константа. На самом деле T(n) = Θ(n log n).', 'The step must prove the same inequality T(n) ≤ c·n with the same constant c, but it gave (c + 1)·n. The constant grows by 1 on every level, and after log₂ n levels it is no longer a constant. In fact T(n) = Θ(n log n).'), correct: true },
    { id: 'base', text: bi('База неверна.', 'The base is wrong.'), why: bi('T(1) = 1 ≤ c при c ≥ 1: база верна.', 'T(1) = 1 ≤ c for c ≥ 1: the base is right.') },
    { id: 'step', text: bi('Неравенство T(n) ≤ c·n + n неверно.', 'The inequality T(n) ≤ c·n + n is wrong.'), why: bi('оно следует из рекуррентности и предположения: 2·c·n/2 + n = c·n + n.', 'it follows from the recurrence and the hypothesis: 2·c·n/2 + n = c·n + n.') },
  ],
  keys: { ru: [['констант', 'раст'], ['та', 'же', 'констант'], ['c', '1', 'констант'], ['log']], en: [['constant', 'grows'], ['same', 'constant'], ['c', '1', 'constant'], ['log']] },
  explain: bi('В индукции для O-оценки нельзя менять константу на ходу: шаг обязан вернуть ровно T(n) ≤ c·n. Здесь каждый шаг прибавляет n, константа растёт с каждым уровнем, и T(n) = n·log₂ n + n.', 'An induction for an O-bound cannot change the constant on the way: the step must give back exactly T(n) ≤ c·n. Here every step adds n, the constant grows with every level, and T(n) = n·log₂ n + n.'),
};
export const FIND_CONST_CASE: ProofCase = { mode: 'finderror', problem: FIND_CONST, right: [{ step: 3, reason: 'const' }, { step: 3, text: 'константа стала c + 1, а нужна та же c' }], wrong: [{ step: 1, reason: 'base' }, { step: 2, reason: 'step' }] };

export const FIND_MASTER: FindErrorProblem = {
  id: P('find-master'),
  claim: bi('«Теорема»: если T(1) = 1 и T(n) = T(n − 1) + n, то T(n) = Θ(n log n). «Доказательство».', '“Theorem”: if T(1) = 1 and T(n) = T(n − 1) + n, then T(n) = Θ(n log n). “Proof”.'),
  steps: [
    bi('Здесь один рекурсивный вызов, и работа вызова f(n) = n.', 'There is one recursive call here, and the work of a call is f(n) = n.'),
    bi('Применим основную теорему о рекуррентностях: уровни дерева рекурсии делают одинаковую работу n.', 'Apply the master theorem: the levels of the recursion tree do the same work n.'),
    bi('Уровней около log n, поэтому T(n) = Θ(n log n).', 'There are about log n levels, so T(n) = Θ(n log n).'),
  ],
  wrong: 1,
  reasons: [
    { id: 'divide', text: bi('Основная теорема говорит о T(n) = aT(n/b) + f(n), где часть уменьшается в b > 1 раз. Здесь часть уменьшается на 1, уровней n, а не log n, и T(n) = 1 + 2 + … + n = Θ(n²).', 'The master theorem is about T(n) = aT(n/b) + f(n), where the part shrinks b > 1 times. Here the part shrinks by 1, there are n levels, not log n, and T(n) = 1 + 2 + … + n = Θ(n²).'), correct: true },
    { id: 'calls', text: bi('Рекурсивных вызовов не один.', 'There is more than one recursive call.'), why: bi('T(n − 1) встречается один раз: вызов один.', 'T(n − 1) appears once: there is one call.') },
    { id: 'levels', text: bi('Ошибка только в шаге 3: уровней не log n.', 'The error is only in step 3: there are not log n levels.'), why: bi('шаг 3 повторяет вывод шага 2; первая ошибка — применять теорему там, где часть не делится.', 'step 3 repeats the conclusion of step 2; the first error is applying the theorem where the part is not divided.') },
  ],
  keys: { ru: [['уменьша', 'на', '1'], ['дел'], ['уровн', 'n']], en: [['shrinks', 'by', '1'], ['divid'], ['levels', 'n']] },
  explain: bi('Основная теорема работает, только когда размер части делится на b > 1. T(n) = T(n − 1) + n — это сумма 1 + 2 + … + n = n(n + 1)/2, то есть Θ(n²).', 'The master theorem works only when the size of the part is divided by b > 1. T(n) = T(n − 1) + n is the sum 1 + 2 + … + n = n(n + 1)/2, that is Θ(n²).'),
};
export const FIND_MASTER_CASE: ProofCase = { mode: 'finderror', problem: FIND_MASTER, right: [{ step: 1, reason: 'divide' }, { step: 1, text: 'часть уменьшается на 1, а не делится, ответ n²' }], wrong: [{ step: 0, reason: 'calls' }, { step: 2, reason: 'levels' }] };

export const M09_PROOFS: ProofCase[] = [
  GEOM.blocks, GEOM.steps, GAUSS.blocks, GAUSS.steps, HARMONIC.blocks, HARMONIC.steps, FIB_SUM.blocks, FIB_SUM.steps, MERGE_EXACT.blocks, MERGE_EXACT.steps,
  FIND_TERMS_CASE, FIND_CONST_CASE, FIND_MASTER_CASE,
];

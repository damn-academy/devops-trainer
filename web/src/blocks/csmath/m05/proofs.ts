// Proofs of module 5: uniqueness in the division theorem (5.1), the step of
// the Euclidean algorithm (5.2), every number of the form ax + by is a
// multiple of the gcd (5.3), the prime divisor lemma and the infinitude of
// primes (5.4), gcd(n, n + 1) = 1 for the workshop, and two «find the error»
// problems. Words of module 6 (coprime, congruence) are not used.

import { bi } from '../../../core/i18n';
import type { FindErrorProblem } from '../../../engine/proofsteps/finderror';
import type { ProofCase } from '../shared';
import { both, NT } from './prove';

const P = (x: string) => `csmath-m05-${x}`;

// ── 5.1: the quotient and the remainder are unique ──

export const UNIQUE = both(P('unique'), bi('Если a = b·q + r = b·q′ + r′, где b > 0, 0 ≤ r < b и 0 ≤ r′ < b, то q = q′ и r = r′.', 'If a = b·q + r = b·q′ + r′, where b > 0, 0 ≤ r < b and 0 ≤ r′ < b, then q = q′ and r = r′.'), [
  { id: 'given', text: bi('Пусть a = b·q + r = b·q′ + r′, где 0 ≤ r < b и 0 ≤ r′ < b.', 'Let a = b·q + r = b·q′ + r′, where 0 ≤ r < b and 0 ≤ r′ < b.') },
  { id: 'diff', text: bi('Вычтем одно равенство из другого: r − r′ = b·(q′ − q).', 'Subtract one equation from the other: r − r′ = b·(q′ − q).'), need: ['given'], by: 'algebra' },
  { id: 'bound', text: bi('Оба остатка лежат в промежутке от 0 до b − 1, поэтому −b < r − r′ < b.', 'Both remainders lie between 0 and b − 1, so −b < r − r′ < b.'), need: ['given'], by: 'algebra' },
  { id: 'zero', text: bi('Единственное кратное b строго между −b и b — это 0, поэтому r − r′ = 0 и q′ − q = 0.', 'The only multiple of b strictly between −b and b is 0, so r − r′ = 0 and q′ − q = 0.'), need: ['diff', 'bound'], by: 'def', ref: 'div' },
  { id: 'g', text: bi('Значит, q = q′ и r = r′: частное и остаток определены однозначно.', 'So q = q′ and r = r′: the quotient and the remainder are determined uniquely.'), need: ['zero'], by: 'algebra' },
], [
  { id: 'x-div', text: bi('Разделим обе части r − r′ = b·(q′ − q) на b и получим, что r = r′.', 'Divide both sides of r − r′ = b·(q′ − q) by b and get r = r′.'), why: bi('деление на b даёт (r − r′)/b = q′ − q, а не r = r′; нужна оценка −b < r − r′ < b.', 'dividing by b gives (r − r′)/b = q′ − q, not r = r′; the bound −b < r − r′ < b is what is needed.') },
], { defs: [NT.div] });

// ── 5.2: the step of the Euclidean algorithm keeps the common divisors ──

export const EUCLID_STEP = both(P('euclid-step'), bi('Если a = b·q + r, то общие делители пары (a, b) — те же, что у пары (b, r). Поэтому НОД(a, b) = НОД(b, r).', 'If a = b·q + r, then the common divisors of the pair (a, b) are the same as those of the pair (b, r). Hence gcd(a, b) = gcd(b, r).'), [
  { id: 'eq', text: bi('Пусть a = b·q + r.', 'Let a = b·q + r.') },
  { id: 'd1', text: bi('Пусть d делит a и b: a = d·s, b = d·t.', 'Let d divide a and b: a = d·s, b = d·t.') },
  { id: 'r', text: bi('Тогда r = a − b·q = d·(s − t·q), и s − t·q целое, поэтому d делит r.', 'Then r = a − b·q = d·(s − t·q), and s − t·q is an integer, so d divides r.'), need: ['eq', 'd1'], by: 'lemma', ref: 'closed' },
  { id: 'd2', text: bi('Пусть e делит b и r: b = e·u, r = e·v.', 'Let e divide b and r: b = e·u, r = e·v.') },
  { id: 'a', text: bi('Тогда a = b·q + r = e·(u·q + v), поэтому e делит a.', 'Then a = b·q + r = e·(u·q + v), so e divides a.'), need: ['eq', 'd2'], by: 'lemma', ref: 'closed' },
  { id: 'g', text: bi('Каждый общий делитель одной пары делит и другую, поэтому множества общих делителей совпадают, и наибольшие из них равны.', 'Every common divisor of one pair divides the other pair too, so the sets of common divisors coincide, and their largest elements are equal.'), need: ['r', 'a'], by: 'step' },
], [
  { id: 'x-q', text: bi('Пусть d делит a и b; тогда d делит q, потому что q = (a − r)/b.', 'Let d divide a and b; then d divides q, because q = (a − r)/b.'), why: bi('делимость q здесь не нужна и не следует: при a = 12, b = 8 частное q = 1, а d = 4 его не делит.', 'divisibility of q is neither needed nor true: for a = 12, b = 8 the quotient is q = 1, and d = 4 does not divide it.') },
], { lemmas: [NT.closed] });

// ── 5.3: every number of the form ax + by is a multiple of gcd(a, b) ──

export const COMBO = both(P('combo'), bi('Пусть d = НОД(a, b). Тогда каждое число вида a·x + b·y с целыми x и y делится на d.', 'Let d = gcd(a, b). Then every number of the form a·x + b·y with integers x and y is divisible by d.'), [
  { id: 'd', text: bi('Пусть d = НОД(a, b), и x, y — любые целые числа.', 'Let d = gcd(a, b), and let x, y be any integers.') },
  { id: 'split', text: bi('d делит a и b, поэтому a = d·s и b = d·t для некоторых целых s и t.', 'd divides a and b, so a = d·s and b = d·t for some integers s and t.'), need: ['d'], by: 'def', ref: 'div' },
  { id: 'sum', text: bi('Тогда a·x + b·y = d·s·x + d·t·y = d·(s·x + t·y).', 'Then a·x + b·y = d·s·x + d·t·y = d·(s·x + t·y).'), need: ['split'], by: 'algebra' },
  { id: 'int', text: bi('Число s·x + t·y целое.', 'The number s·x + t·y is an integer.'), need: ['split'], by: 'lemma', ref: 'closed' },
  { id: 'g', text: bi('Значит, a·x + b·y делится на d.', 'So a·x + b·y is divisible by d.'), need: ['sum', 'int'], by: 'def', ref: 'div' },
], [
  { id: 'x-ex', text: bi('Проверим: 6·1 + 9·1 = 15 и 6·2 − 9 = 3 делятся на 3, значит, утверждение верно.', 'Check: 6·1 + 9·1 = 15 and 6·2 − 9 = 3 are divisible by 3, so the statement holds.'), why: bi('два примера не доказывают утверждение для всех x и y.', 'two examples do not prove the statement for every x and y.') },
], { defs: [NT.div], lemmas: [NT.closed] });

/** The exam partner of COMBO: the jug amounts are multiples of the gcd. */
export const JUG_MULT = both(P('jug-mult'), bi('Кружки вмещают A и B литров, делений на них нет. Докажите, что после любой последовательности ходов (наполнить, вылить, перелить до края или до дна) объём воды в каждой кружке делится на d = НОД(A, B).', 'The jugs hold A and B litres and have no marks. Prove that after any sequence of moves (fill, empty, pour to the brim or to the bottom) the amount of water in each jug is divisible by d = gcd(A, B).'), [
  { id: 'start', text: bi('В начале обе кружки пусты, и 0 делится на d.', 'At the start both jugs are empty, and 0 is divisible by d.') },
  { id: 'hyp', text: bi('Пусть перед ходом объёмы x и y в кружках делятся на d.', 'Suppose that before a move the amounts x and y in the jugs are divisible by d.') },
  { id: 'fill', text: bi('Наполнить или вылить кружку — значит сделать её объём равным A, B или 0; все три делятся на d.', 'Filling or emptying a jug makes its amount A, B or 0; all three are divisible by d.'), need: ['hyp'], by: 'def', ref: 'div' },
  { id: 'pour', text: bi('Переливание кончается, когда одна кружка полна или пуста, поэтому одна из новых величин равна 0, A или B, а сумма x + y не меняется; другая величина — разность двух кратных d.', 'Pouring stops when one jug is full or empty, so one of the new amounts is 0, A or B, while the total x + y does not change; the other amount is a difference of two multiples of d.'), need: ['hyp'], by: 'lemma', ref: 'closed' },
  { id: 'g', text: bi('Свойство верно в начале и сохраняется каждым ходом, поэтому после любой последовательности ходов объёмы делятся на d.', 'The property holds at the start and is kept by every move, so after any sequence of moves the amounts are divisible by d.'), need: ['start', 'fill', 'pour'], by: 'rule', ref: 'invariant' },
], [
  { id: 'x-any', text: bi('Переливание может дать любой объём, если вовремя остановиться.', 'Pouring can give any amount if you stop at the right moment.'), why: bi('делений нет, и остановиться можно только у края или у дна.', 'there are no marks, so you can stop only at the brim or at the bottom.') },
], { defs: [NT.div], lemmas: [NT.closed], rules: [{ id: 'invariant', text: bi('свойство, верное в начале и сохраняемое каждым ходом, верно после любой последовательности ходов', 'a property that holds at the start and is kept by every move holds after any sequence of moves') }] });

// ── 5.4: a prime that divides a product divides a factor ──

export const PRIME_DIV = both(P('prime-div'), bi('Если простое p делит произведение a·b и не делит a, то p делит b (Евклид, «Начала», VII.30).', 'If a prime p divides a product a·b and does not divide a, then p divides b (Euclid, Elements, VII.30).'), [
  { id: 'given', text: bi('Пусть p простое, p делит a·b и p не делит a.', 'Let p be prime, p divides a·b and p does not divide a.') },
  { id: 'gcd', text: bi('Делители p — только 1 и p, а p не делит a, поэтому НОД(p, a) = 1.', 'The divisors of p are only 1 and p, and p does not divide a, so gcd(p, a) = 1.'), need: ['given'], by: 'def', ref: 'prime' },
  { id: 'bez', text: bi('По соотношению Безу есть целые x и y с p·x + a·y = 1.', 'By Bézout’s identity there are integers x and y with p·x + a·y = 1.'), need: ['gcd'], by: 'lemma', ref: 'bezout' },
  { id: 'mul', text: bi('Умножим на b: b = p·b·x + a·b·y.', 'Multiply by b: b = p·b·x + a·b·y.'), need: ['bez'], by: 'algebra' },
  { id: 'g', text: bi('Оба слагаемых делятся на p: первое содержит множитель p, второе содержит a·b. Значит, p делит b.', 'Both terms are divisible by p: the first contains the factor p, and the second contains a·b. So p divides b.'), need: ['mul', 'given'], by: 'lemma', ref: 'closed' },
], [
  { id: 'x-comp', text: bi('Значит, p делит a или b, как и любое число, которое делит произведение.', 'So p divides a or b, like any number that divides a product.'), why: bi('для составных чисел это неверно: 6 делит 4·9 = 36, но не делит ни 4, ни 9.', 'this is false for composite numbers: 6 divides 4·9 = 36 but divides neither 4 nor 9.') },
], { defs: [NT.prime], lemmas: [NT.closed, { id: 'bezout', text: bi('если НОД(a, b) = d, то d = a·x + b·y для некоторых целых x и y', 'if gcd(a, b) = d, then d = a·x + b·y for some integers x and y') }] });

// ── 5.4: there are infinitely many primes ──

export const INFINITE = both(P('infinite'), bi('Простых чисел бесконечно много (Евклид, «Начала», IX.20).', 'There are infinitely many primes (Euclid, Elements, IX.20).'), [
  { id: 'assume', text: bi('Допустим, что простых чисел конечное число: p₁, p₂, …, pₙ.', 'Assume there are finitely many primes: p₁, p₂, …, pₙ.') },
  { id: 'n', text: bi('Рассмотрим N = p₁·p₂·…·pₙ + 1. Оно больше 1, поэтому у него есть простой делитель q.', 'Consider N = p₁·p₂·…·pₙ + 1. It is greater than 1, so it has a prime divisor q.'), need: ['assume'], by: 'step' },
  { id: 'rem', text: bi('При делении N на любое pᵢ остаток равен 1, поэтому ни одно pᵢ не делит N.', 'Dividing N by any pᵢ leaves the remainder 1, so no pᵢ divides N.'), need: ['n'], by: 'def', ref: 'div' },
  { id: 'new', text: bi('Значит, q не входит в список p₁, …, pₙ, хотя список содержит все простые. Это противоречие.', 'So q is not in the list p₁, …, pₙ, although the list contains every prime. This is a contradiction.'), need: ['n', 'rem', 'assume'], by: 'step' },
  { id: 'g', text: bi('Допущение ложно: простых чисел бесконечно много.', 'The assumption is false: there are infinitely many primes.'), need: ['new'], by: 'rule', ref: 'contra' },
], [
  { id: 'x-prime', text: bi('Число N само простое, и его нет в списке.', 'The number N itself is prime and is not in the list.'), why: bi('N не обязано быть простым: 2·3·5·7·11·13 + 1 = 30 031 = 59·509. Доказательству нужен лишь простой делитель N.', 'N need not be prime: 2·3·5·7·11·13 + 1 = 30 031 = 59·509. The proof only needs a prime divisor of N.') },
], { defs: [NT.div], rules: [NT.contra] });

// ── workshop: consecutive numbers ──

export const CONSEC = both(P('consec'), bi('Для каждого целого n ≥ 1 верно НОД(n, n + 1) = 1.', 'For every integer n ≥ 1, gcd(n, n + 1) = 1.'), [
  { id: 'd', text: bi('Пусть d — общий делитель n и n + 1, d ≥ 1.', 'Let d be a common divisor of n and n + 1, d ≥ 1.') },
  { id: 'diff', text: bi('Тогда d делит разность (n + 1) − n = 1.', 'Then d divides the difference (n + 1) − n = 1.'), need: ['d'], by: 'lemma', ref: 'closed' },
  { id: 'one', text: bi('Единственный положительный делитель 1 — сама 1, поэтому d = 1.', 'The only positive divisor of 1 is 1 itself, so d = 1.'), need: ['diff'], by: 'def', ref: 'div' },
  { id: 'g', text: bi('У n и n + 1 нет общих делителей, кроме 1, значит, НОД(n, n + 1) = 1.', 'n and n + 1 have no common divisors except 1, so gcd(n, n + 1) = 1.'), need: ['one'], by: 'step' },
], [
  { id: 'x-parity', text: bi('Одно из чисел n и n + 1 чётное, другое нечётное, поэтому общих делителей у них нет.', 'One of n and n + 1 is even and the other is odd, so they have no common divisors.'), why: bi('разная чётность исключает только общий делитель 2: у чисел 9 и 6 разная чётность, а общий делитель 3 есть.', 'different parity rules out only the common divisor 2: 9 and 6 have different parity, yet they share the divisor 3.') },
], { defs: [NT.div], lemmas: [NT.closed] });

// ── find the error ──

export const FIND_COMPOSITE: FindErrorProblem = {
  id: P('find-composite'),
  claim: bi('«Теорема»: если 6 делит a·b, то 6 делит a или 6 делит b. «Доказательство» по образцу леммы о простом делителе.', '“Theorem”: if 6 divides a·b, then 6 divides a or 6 divides b. “Proof” modelled on the prime divisor lemma.'),
  steps: [
    bi('Пусть 6 делит a·b и 6 не делит a.', 'Let 6 divide a·b, and let 6 not divide a.'),
    bi('Тогда НОД(6, a) = 1.', 'Then gcd(6, a) = 1.'),
    bi('По соотношению Безу 6x + ay = 1 для некоторых целых x и y.', 'By Bézout’s identity 6x + ay = 1 for some integers x and y.'),
    bi('Умножим на b: b = 6bx + aby, и оба слагаемых делятся на 6.', 'Multiply by b: b = 6bx + aby, and both terms are divisible by 6.'),
    bi('Значит, 6 делит b.', 'So 6 divides b.'),
  ],
  wrong: 1,
  reasons: [
    { id: 'gcd', text: bi('Из того, что 6 не делит a, не следует НОД(6, a) = 1: у 6 есть делители 2 и 3, и при a = 4 НОД равен 2.', 'That 6 does not divide a does not give gcd(6, a) = 1: 6 has the divisors 2 and 3, and for a = 4 the gcd is 2.'), correct: true },
    { id: 'bez', text: bi('Соотношение Безу применено неверно.', 'Bézout’s identity is applied wrongly.'), why: bi('если бы НОД(6, a) был равен 1, такие x и y нашлись бы; ошибка раньше.', 'if gcd(6, a) were 1, such x and y would exist; the error comes earlier.') },
    { id: 'mul', text: bi('Слагаемое aby не делится на 6.', 'The term aby is not divisible by 6.'), why: bi('делится: 6 делит a·b по условию.', 'it is: 6 divides a·b by assumption.') },
  ],
  keys: { ru: [['НОД', '2'], ['делител', '2', '3'], ['не прост']], en: [['gcd', '2'], ['divisor', '2', '3'], ['not prime']] },
  explain: bi('Шаг 2 работает только для простого числа: у простого p нет делителей, кроме 1 и p, поэтому НОД(p, a) равен 1 или p. У 6 есть делители 2 и 3. Контрпример: 6 делит 4·9 = 36, но не делит ни 4, ни 9.', 'Step 2 works only for a prime: a prime p has no divisors other than 1 and p, so gcd(p, a) is 1 or p. The number 6 has the divisors 2 and 3. A counterexample: 6 divides 4·9 = 36 but divides neither 4 nor 9.'),
};
export const FIND_COMPOSITE_CASE: ProofCase = { mode: 'finderror', problem: FIND_COMPOSITE, right: [{ step: 1, reason: 'gcd' }, { step: 1, text: 'НОД(6, 4) = 2, у 6 есть делители 2 и 3' }], wrong: [{ step: 2, reason: 'bez' }, { step: 3, reason: 'mul' }] };

export const FIND_EUCLID_N: FindErrorProblem = {
  id: P('find-euclid-n'),
  claim: bi('«Теорема»: если p₁, …, pₙ — первые n простых чисел, то p₁·…·pₙ + 1 — простое число. «Доказательство».', '“Theorem”: if p₁, …, pₙ are the first n primes, then p₁·…·pₙ + 1 is prime. “Proof”.'),
  steps: [
    bi('Обозначим N = p₁·…·pₙ + 1.', 'Write N = p₁·…·pₙ + 1.'),
    bi('При делении N на каждое pᵢ остаток равен 1, поэтому ни одно pᵢ не делит N.', 'Dividing N by each pᵢ leaves the remainder 1, so no pᵢ divides N.'),
    bi('Значит, у N нет простых делителей, и N — простое число.', 'So N has no prime divisors, and N is prime.'),
  ],
  wrong: 2,
  reasons: [
    { id: 'big', text: bi('Шаг 2 исключает только простые делители из списка; у N может быть простой делитель больше pₙ: 2·3·5·7·11·13 + 1 = 30 031 = 59·509.', 'Step 2 rules out only the primes in the list; N may have a prime divisor greater than pₙ: 2·3·5·7·11·13 + 1 = 30 031 = 59·509.'), correct: true },
    { id: 'rem', text: bi('Остаток при делении N на pᵢ не равен 1.', 'The remainder of N divided by pᵢ is not 1.'), why: bi('равен: N = pᵢ·(произведение остальных) + 1.', 'it is: N = pᵢ·(the product of the others) + 1.') },
    { id: 'def', text: bi('N меньше 2, поэтому не может быть простым.', 'N is less than 2, so it cannot be prime.'), why: bi('N ≥ 2 + 1 = 3.', 'N ≥ 2 + 1 = 3.') },
  ],
  keys: { ru: [['59'], ['30 031'], ['30031'], ['больш', 'делител']], en: [['59'], ['30,031'], ['30031'], ['larger', 'divisor'], ['greater', 'divisor']] },
  explain: bi('Из шага 2 следует только, что простые делители N не входят в список первых n простых. Они могут быть больше pₙ: при n = 6 получается 30 031 = 59·509. Доказательство Евклида рассуждает верно: оно выводит, что существует простое вне списка, а не что N простое.', 'Step 2 only gives that the prime divisors of N are not among the first n primes. They can be larger than pₙ: for n = 6 we get 30 031 = 59·509. Euclid’s proof reasons correctly: it concludes that some prime lies outside the list, not that N is prime.'),
};
export const FIND_EUCLID_N_CASE: ProofCase = { mode: 'finderror', problem: FIND_EUCLID_N, right: [{ step: 2, reason: 'big' }, { step: 2, text: '30031 = 59 · 509' }], wrong: [{ step: 1, reason: 'rem' }, { step: 0, reason: 'def' }] };

export const M05_PROOFS: ProofCase[] = [
  UNIQUE.blocks, UNIQUE.steps, EUCLID_STEP.blocks, EUCLID_STEP.steps, COMBO.blocks, COMBO.steps, JUG_MULT.blocks, JUG_MULT.steps,
  PRIME_DIV.blocks, PRIME_DIV.steps, INFINITE.blocks, INFINITE.steps, CONSEC.blocks, CONSEC.steps, FIND_COMPOSITE_CASE, FIND_EUCLID_N_CASE,
];

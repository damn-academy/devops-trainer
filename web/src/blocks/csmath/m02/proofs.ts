// Proofs of module 2. Every proof is written once as a list of lines with the
// lines each one rests on and its justification; `both()` turns it into a
// proof from blocks (with distractors) and into numbered steps with
// justifications after Lamport, with right and wrong answers the course test
// runs through the engine. The workshop has eight proofs in both modes; the
// lessons, the exam and the three false proofs of lesson 2.5 use the rest.

import { bi, type Bi } from '../../../core/i18n';
import type { BlocksProblem } from '../../../engine/proofsteps/blocks';
import type { FindErrorProblem } from '../../../engine/proofsteps/finderror';
import type { JustKind, StepAnswer, StepsProblem } from '../../../engine/proofsteps/steps';
import type { ProofCase } from '../shared';

interface Line {
  id: string;
  text: Bi | string;
  /** The lines this one rests on; none means an assumption. */
  need?: string[];
  by?: JustKind;
  ref?: string;
}
interface Distractor { id: string; text: Bi | string; why: Bi }
interface Kit {
  defs?: { id: string; text: Bi }[];
  lemmas?: { id: string; text: Bi }[];
  rules?: { id: string; text: Bi }[];
}

const RULES = {
  contra: { id: 'contra', text: bi('допущение привело к противоречию, значит, оно ложно', 'the assumption led to a contradiction, so it is false') },
  cases: { id: 'cases', text: bi('утверждение верно в каждом случае, а случаи исчерпывают все возможности', 'the claim holds in every case, and the cases exhaust all possibilities') },
  contrapos: { id: 'contrapos', text: bi('¬Q → ¬P равносильно P → Q', '¬Q → ¬P is equivalent to P → Q') },
  least: { id: 'least', text: bi('у непустого множества натуральных чисел есть наименьший элемент', 'a non-empty set of natural numbers has a least element') },
};
const DEFS = {
  odd: { id: 'odd', text: bi('n нечётно, если n = 2k + 1 для некоторого целого k', 'n is odd if n = 2k + 1 for some integer k') },
  even: { id: 'even', text: bi('n чётно, если n = 2k для некоторого целого k', 'n is even if n = 2k for some integer k') },
  div: { id: 'div', text: bi('a | b, если b = a·m для некоторого целого m', 'a | b if b = a·m for some integer m') },
  rational: { id: 'rational', text: bi('число рационально, если его можно записать дробью p/q с целыми p и q ≠ 0', 'a number is rational if it can be written as a fraction p/q with integers p and q ≠ 0') },
  prime: { id: 'prime', text: bi('натуральное число называется простым, если оно больше 1 и делится только на 1 и на себя', 'a natural number is prime if it is greater than 1 and divisible only by 1 and itself') },
};
const LEMMAS = {
  closed: { id: 'closed', text: bi('сумма, разность и произведение целых чисел — целые числа', 'the sum, difference and product of integers are integers') },
  lowest: { id: 'lowest', text: bi('любую дробь можно сократить так, что числитель и знаменатель не имеют общего делителя больше 1', 'any fraction can be reduced so that the numerator and denominator have no common divisor greater than 1') },
  evensq: { id: 'evensq', text: bi('если n² чётно, то n чётно', 'if n² is even, then n is even') },
  three: { id: 'three', text: bi('если 3 | n², то 3 | n', 'if 3 | n², then 3 | n') },
  five: { id: 'five', text: bi('если 5 | n², то 5 | n', 'if 5 | n², then 5 | n') },
  primediv: { id: 'primediv', text: bi('у каждого целого числа больше 1 есть простой делитель', 'every integer greater than 1 has a prime divisor') },
  oddprod: { id: 'oddprod', text: bi('произведение чисел вида 4k + 1 тоже имеет вид 4k + 1', 'a product of numbers of the form 4k + 1 is again of the form 4k + 1') },
};

/** A proof in both modes, with the answers the course test checks. */
function both(id: string, statement: Bi, lines: Line[], distractors: Distractor[], kit: Kit = {}): { blocks: ProofCase; steps: ProofCase } {
  const goal = lines[lines.length - 1].id;
  const blocks: BlocksProblem = {
    id: `${id}-blocks`,
    statement,
    goal,
    blocks: [
      ...lines.map((l) => ({ id: l.id, text: l.text, ...(l.need?.length ? { need: l.need.length === 1 ? l.need[0] : { all: l.need } } : {}) })),
      ...distractors.map((d) => ({ id: d.id, text: d.text, distractor: d.why })),
    ],
  };
  const order = lines.map((l) => l.id);
  // A wrong order: the second line left out (a later line needs it) and a distractor used.
  const withDistractor = distractors.length ? [...order.slice(0, -1), distractors[0].id, goal] : order.slice(1);
  const blocksCase: ProofCase = { mode: 'blocks', problem: blocks, right: [order], wrong: [order.filter((x) => x !== lines[1].id), withDistractor] };

  const assumptions = lines.filter((l) => !l.need?.length).map((l) => l.id);
  const steps: StepsProblem = {
    id: `${id}-steps`,
    theorem: statement,
    goal,
    assumptions,
    ...(kit.defs ? { defs: kit.defs } : {}),
    ...(kit.lemmas ? { lemmas: kit.lemmas } : {}),
    ...(kit.rules ? { rules: kit.rules } : {}),
    statements: [
      ...lines.map((l) => ({ id: l.id, text: l.text, ...(l.need?.length ? { accept: [{ by: l.by ?? 'step', ...(l.ref ? { ref: l.ref } : {}), steps: l.need }] } : {}) })),
      ...distractors.map((d) => ({ id: d.id, text: d.text, wrong: d.why })),
    ],
  };
  const index = new Map(order.map((x, i) => [x, i + 1]));
  const ref: StepAnswer[] = lines.map((l) => (l.need?.length
    ? { stmt: l.id, by: l.by ?? 'step', ...(l.ref ? { ref: l.ref } : {}), cites: l.need.map((x) => index.get(x)!) }
    : { stmt: l.id, by: 'assume' }));
  const noCite = ref.map((s, i) => (i === ref.length - 1 ? { ...s, cites: [] } : s));
  const wrongStmt = distractors.length ? [...ref.slice(0, -1), { stmt: distractors[0].id, by: 'step' as const, cites: [1] }, ref[ref.length - 1]] : ref.slice(1);
  const stepsCase: ProofCase = { mode: 'steps', problem: steps, right: [ref], wrong: [noCite, wrongStmt] };
  return { blocks: blocksCase, steps: stepsCase };
}

const P = (x: string) => `csmath-m02-${x}`;

// ── lesson 2.1: the sum of two odd numbers is even ──

export const ODD_SUM = both(P('odd-sum'), bi('Сумма двух нечётных целых чисел чётна.', 'The sum of two odd integers is even.'), [
  { id: 'a', text: bi('Пусть m и n — нечётные целые числа.', 'Let m and n be odd integers.') },
  { id: 'b', text: bi('Тогда m = 2a + 1 и n = 2b + 1 для некоторых целых a и b.', 'Then m = 2a + 1 and n = 2b + 1 for some integers a and b.'), need: ['a'], by: 'def', ref: 'odd' },
  { id: 'c', text: bi('Сложим: m + n = 2a + 2b + 2 = 2(a + b + 1).', 'Add them: m + n = 2a + 2b + 2 = 2(a + b + 1).'), need: ['b'], by: 'algebra' },
  { id: 'd', text: bi('Число a + b + 1 целое, потому что a и b целые.', 'The number a + b + 1 is an integer, because a and b are integers.'), need: ['b'], by: 'lemma', ref: 'closed' },
  { id: 'g', text: bi('Значит, m + n = 2·(целое число), то есть m + n чётно.', 'So m + n = 2·(an integer), that is, m + n is even.'), need: ['c', 'd'], by: 'def', ref: 'even' },
], [
  { id: 'x1', text: bi('Тогда m = 2a + 1 и n = 2a + 1 для некоторого целого a.', 'Then m = 2a + 1 and n = 2a + 1 for some integer a.'), why: bi('одна буква a для обоих чисел означает, что m = n, а числа могут быть разными.', 'one letter a for both numbers means m = n, while the numbers may differ.') },
  { id: 'x2', text: bi('Проверим: 3 + 5 = 8 и 7 + 9 = 16 — чётные, значит, утверждение верно.', 'Check: 3 + 5 = 8 and 7 + 9 = 16 are even, so the claim is true.'), why: bi('примеры не доказывают утверждение о всех нечётных числах.', 'examples do not prove a claim about all odd numbers.') },
], { defs: [DEFS.odd, DEFS.even], lemmas: [LEMMAS.closed] });

// ── lesson 2.2: √2 is irrational (steps) and n² even → n even (blocks) ──

export const SQRT2 = both(P('sqrt2'), bi('√2 — иррациональное число.', '√2 is an irrational number.'), [
  { id: 'a', text: bi('Предположим противное: √2 = p/q, где p и q целые, q ≠ 0, и дробь несократима.', 'Suppose the opposite: √2 = p/q, where p and q are integers, q ≠ 0, and the fraction is in lowest terms.') },
  { id: 'b', text: bi('Возведём в квадрат: p² = 2q², значит, p² чётно.', 'Square it: p² = 2q², so p² is even.'), need: ['a'], by: 'algebra' },
  { id: 'c', text: bi('Тогда p чётно: p = 2r для некоторого целого r.', 'Then p is even: p = 2r for some integer r.'), need: ['b'], by: 'lemma', ref: 'evensq' },
  { id: 'd', text: bi('Подставим: 4r² = 2q², то есть q² = 2r², и q² чётно.', 'Substitute: 4r² = 2q², that is, q² = 2r², and q² is even.'), need: ['b', 'c'], by: 'algebra' },
  { id: 'e', text: bi('Тогда q тоже чётно.', 'Then q is even too.'), need: ['d'], by: 'lemma', ref: 'evensq' },
  { id: 'f', text: bi('p и q оба делятся на 2, а дробь p/q была несократимой: противоречие.', 'p and q are both divisible by 2, while the fraction p/q was in lowest terms: a contradiction.'), need: ['a', 'c', 'e'] },
  { id: 'g', text: bi('Значит, √2 нельзя записать дробью: √2 иррационально.', 'So √2 cannot be written as a fraction: √2 is irrational.'), need: ['a', 'f'], by: 'rule', ref: 'contra' },
], [
  { id: 'x1', text: bi('Тогда q чётно, потому что p² = 2q².', 'Then q is even, because p² = 2q².'), why: bi('из p² = 2q² следует чётность p², а не q; о q можно судить только после подстановки p = 2r.', 'p² = 2q² gives the parity of p², not of q; q can be judged only after substituting p = 2r.') },
  { id: 'x2', text: bi('√2 ≈ 1,41421356…, и цифры не повторяются, значит, √2 иррационально.', '√2 ≈ 1.41421356…, and the digits do not repeat, so √2 is irrational.'), why: bi('по конечному числу цифр нельзя увидеть, что они никогда не начнут повторяться.', 'finitely many digits cannot show that they will never start repeating.') },
], { defs: [DEFS.rational, DEFS.even], lemmas: [LEMMAS.evensq], rules: [RULES.contra] });

export const EVEN_SQ = both(P('even-square'), bi('Для целого n: если n² чётно, то n чётно.', 'For an integer n: if n² is even, then n is even.'), [
  { id: 'a', text: bi('Докажем контрапозицию: если n нечётно, то n² нечётно. Пусть n нечётно.', 'We prove the contrapositive: if n is odd, then n² is odd. Let n be odd.') },
  { id: 'b', text: bi('Тогда n = 2k + 1 для некоторого целого k.', 'Then n = 2k + 1 for some integer k.'), need: ['a'], by: 'def', ref: 'odd' },
  { id: 'c', text: bi('n² = 4k² + 4k + 1 = 2(2k² + 2k) + 1.', 'n² = 4k² + 4k + 1 = 2(2k² + 2k) + 1.'), need: ['b'], by: 'algebra' },
  { id: 'd', text: bi('2k² + 2k — целое число, поэтому n² нечётно.', '2k² + 2k is an integer, so n² is odd.'), need: ['c'], by: 'def', ref: 'odd' },
  { id: 'g', text: bi('Контрапозиция доказана, значит, если n² чётно, то n чётно.', 'The contrapositive is proved, so if n² is even, then n is even.'), need: ['a', 'd'], by: 'rule', ref: 'contrapos' },
], [
  { id: 'x1', text: bi('Пусть n чётно; тогда n = 2k и n² = 4k², а это чётное число.', 'Let n be even; then n = 2k and n² = 4k², which is even.'), why: bi('это доказывает обратное утверждение «если n чётно, то n² чётно», а не исходное.', 'this proves the converse “if n is even, then n² is even”, not the original.') },
], { defs: [DEFS.odd], rules: [RULES.contrapos] });

// ── lesson 2.3: n² + n is even (cases) ──

export const SQ_PLUS = both(P('square-plus'), bi('Для каждого целого n число n² + n чётно.', 'For every integer n the number n² + n is even.'), [
  { id: 'a', text: bi('Пусть n — целое число. Оно либо чётно, либо нечётно; разберём оба случая.', 'Let n be an integer. It is either even or odd; we consider both cases.') },
  { id: 'b', text: bi('Случай 1: n = 2k. Тогда n² + n = 4k² + 2k = 2(2k² + k), и это чётное число.', 'Case 1: n = 2k. Then n² + n = 4k² + 2k = 2(2k² + k), an even number.'), need: ['a'], by: 'def', ref: 'even' },
  { id: 'c', text: bi('Случай 2: n = 2k + 1. Тогда n² + n = (2k + 1)(2k + 2) = 2(2k + 1)(k + 1), и это чётное число.', 'Case 2: n = 2k + 1. Then n² + n = (2k + 1)(2k + 2) = 2(2k + 1)(k + 1), an even number.'), need: ['a'], by: 'def', ref: 'odd' },
  { id: 'g', text: bi('В обоих случаях n² + n чётно, а других случаев нет.', 'In both cases n² + n is even, and there are no other cases.'), need: ['b', 'c'], by: 'rule', ref: 'cases' },
], [
  { id: 'x1', text: bi('Случай n = 0: 0² + 0 = 0 — чётное. Случай n = 1: 1 + 1 = 2 — чётное.', 'Case n = 0: 0² + 0 = 0 is even. Case n = 1: 1 + 1 = 2 is even.'), why: bi('числа 0 и 1 дают два примера, а не два случая, которые вместе покрывают все целые числа.', 'the numbers 0 and 1 give two examples, not two cases that together cover all integers.') },
], { defs: [DEFS.even, DEFS.odd], rules: [RULES.cases] });

// ── lesson 2.4: every integer > 1 is a product of primes (least element) ──

export const FACTOR = both(P('factor'), bi('Каждое целое число больше 1 можно записать произведением простых чисел (одно простое число тоже считается таким произведением).', 'Every integer greater than 1 can be written as a product of primes (a single prime also counts as such a product).'), [
  { id: 'a', text: bi('Предположим противное: множество C целых чисел больше 1, которые нельзя записать произведением простых, не пусто.', 'Suppose the opposite: the set C of integers greater than 1 that cannot be written as a product of primes is not empty.') },
  { id: 'b', text: bi('По принципу наименьшего элемента в C есть наименьшее число m.', 'By the well-ordering principle C has a least number m.'), need: ['a'], by: 'rule', ref: 'least' },
  { id: 'c', text: bi('m не простое, иначе оно само было бы произведением из одного простого.', 'm is not prime, otherwise it would itself be a product of one prime.'), need: ['b'], by: 'def', ref: 'prime' },
  { id: 'd', text: bi('Значит, m = a·b, где 1 < a < m и 1 < b < m.', 'So m = a·b, where 1 < a < m and 1 < b < m.'), need: ['c'], by: 'def', ref: 'prime' },
  { id: 'e', text: bi('a и b меньше m, поэтому они не лежат в C и раскладываются в произведения простых.', 'a and b are less than m, so they are not in C and are products of primes.'), need: ['b', 'd'] },
  { id: 'f', text: bi('Перемножив эти разложения, получим разложение m, то есть m не лежит в C: противоречие.', 'Multiplying these products gives a product for m, so m is not in C: a contradiction.'), need: ['d', 'e'] },
  { id: 'g', text: bi('Значит, C пусто, и каждое целое число больше 1 — произведение простых.', 'So C is empty, and every integer greater than 1 is a product of primes.'), need: ['a', 'f'], by: 'rule', ref: 'contra' },
], [
  { id: 'x1', text: bi('Пусть m — наибольшее число в C.', 'Let m be the largest number in C.'), why: bi('у множества натуральных чисел может не быть наибольшего элемента; принцип говорит только о наименьшем.', 'a set of natural numbers may have no largest element; the principle speaks only of the least one.') },
], { defs: [DEFS.prime], rules: [RULES.least, RULES.contra] });

// ── the workshop: eight proofs, each in two modes ──

export const W_ODD_PROD = both(P('w-odd-product'), bi('Произведение двух нечётных целых чисел нечётно.', 'The product of two odd integers is odd.'), [
  { id: 'a', text: bi('Пусть m и n нечётны.', 'Let m and n be odd.') },
  { id: 'b', text: bi('Тогда m = 2a + 1 и n = 2b + 1 для некоторых целых a и b.', 'Then m = 2a + 1 and n = 2b + 1 for some integers a and b.'), need: ['a'], by: 'def', ref: 'odd' },
  { id: 'c', text: bi('mn = 4ab + 2a + 2b + 1 = 2(2ab + a + b) + 1.', 'mn = 4ab + 2a + 2b + 1 = 2(2ab + a + b) + 1.'), need: ['b'], by: 'algebra' },
  { id: 'd', text: bi('2ab + a + b — целое число.', '2ab + a + b is an integer.'), need: ['b'], by: 'lemma', ref: 'closed' },
  { id: 'g', text: bi('Значит, mn нечётно.', 'So mn is odd.'), need: ['c', 'd'], by: 'def', ref: 'odd' },
], [
  { id: 'x1', text: bi('mn = (2a + 1)(2b + 1) = 4ab + 1.', 'mn = (2a + 1)(2b + 1) = 4ab + 1.'), why: bi('при раскрытии скобок пропущены слагаемые 2a и 2b.', 'the terms 2a and 2b were lost when the brackets were expanded.') },
], { defs: [DEFS.odd], lemmas: [LEMMAS.closed] });

export const W_DIV_SUM = both(P('w-div-sum'), bi('Для целых a, b, c: если a | b и a | c, то a | (b + c).', 'For integers a, b, c: if a | b and a | c, then a | (b + c).'), [
  { id: 'a', text: bi('Пусть a | b и a | c.', 'Let a | b and a | c.') },
  { id: 'b', text: bi('Тогда b = a·m и c = a·l для некоторых целых m и l.', 'Then b = a·m and c = a·l for some integers m and l.'), need: ['a'], by: 'def', ref: 'div' },
  { id: 'c', text: bi('b + c = a·m + a·l = a·(m + l).', 'b + c = a·m + a·l = a·(m + l).'), need: ['b'], by: 'algebra' },
  { id: 'd', text: bi('m + l — целое число.', 'm + l is an integer.'), need: ['b'], by: 'lemma', ref: 'closed' },
  { id: 'g', text: bi('Значит, a | (b + c).', 'So a | (b + c).'), need: ['c', 'd'], by: 'def', ref: 'div' },
], [
  { id: 'x1', text: bi('Тогда b = a·m и c = a·m для некоторого целого m.', 'Then b = a·m and c = a·m for some integer m.'), why: bi('одна буква m для двух множителей означает, что b = c.', 'one letter m for both multipliers means b = c.') },
], { defs: [DEFS.div], lemmas: [LEMMAS.closed] });

export const W_CONTRA_SUM = both(P('w-contra-sum'), bi('Для целых a и b: если a + b нечётно, то одно из чисел a, b чётно.', 'For integers a and b: if a + b is odd, then one of a, b is even.'), [
  { id: 'a', text: bi('Докажем контрапозицию: если a и b оба нечётны, то a + b чётно. Пусть a и b нечётны.', 'We prove the contrapositive: if a and b are both odd, then a + b is even. Let a and b be odd.') },
  { id: 'b', text: bi('a = 2k + 1 и b = 2l + 1 для некоторых целых k и l.', 'a = 2k + 1 and b = 2l + 1 for some integers k and l.'), need: ['a'], by: 'def', ref: 'odd' },
  { id: 'c', text: bi('a + b = 2(k + l + 1), и это чётное число.', 'a + b = 2(k + l + 1), an even number.'), need: ['b'], by: 'def', ref: 'even' },
  { id: 'g', text: bi('Контрапозиция доказана, значит, если a + b нечётно, то одно из чисел чётно.', 'The contrapositive is proved, so if a + b is odd, one of the numbers is even.'), need: ['a', 'c'], by: 'rule', ref: 'contrapos' },
], [
  { id: 'x1', text: bi('Пусть a чётно; тогда a + b нечётно.', 'Let a be even; then a + b is odd.'), why: bi('из чётности a это не следует: при чётных a и b сумма тоже чётна. К тому же такой шаг доказывал бы обратную импликацию, а не исходную.', 'this does not follow from a being even: with even a and b the sum is even too. Besides, such a step would prove the converse implication, not the original one.') },
], { defs: [DEFS.odd, DEFS.even], rules: [RULES.contrapos] });

export const W_SQRT3 = both(P('w-sqrt3'), bi('√3 — иррациональное число.', '√3 is an irrational number.'), [
  { id: 'a', text: bi('Предположим противное: √3 = p/q, где p и q целые, q ≠ 0, и дробь несократима.', 'Suppose the opposite: √3 = p/q, where p and q are integers, q ≠ 0, and the fraction is in lowest terms.') },
  { id: 'b', text: bi('Тогда p² = 3q², значит, 3 | p².', 'Then p² = 3q², so 3 | p².'), need: ['a'], by: 'algebra' },
  { id: 'c', text: bi('Значит, 3 | p: p = 3r.', 'So 3 | p: p = 3r.'), need: ['b'], by: 'lemma', ref: 'three' },
  { id: 'd', text: bi('9r² = 3q², то есть q² = 3r², и 3 | q².', '9r² = 3q², that is, q² = 3r², and 3 | q².'), need: ['b', 'c'], by: 'algebra' },
  { id: 'e', text: bi('Значит, 3 | q.', 'So 3 | q.'), need: ['d'], by: 'lemma', ref: 'three' },
  { id: 'f', text: bi('p и q оба делятся на 3, а дробь несократима: противоречие.', 'p and q are both divisible by 3, while the fraction is in lowest terms: a contradiction.'), need: ['a', 'c', 'e'] },
  { id: 'g', text: bi('Значит, √3 иррационально.', 'So √3 is irrational.'), need: ['a', 'f'], by: 'rule', ref: 'contra' },
], [
  { id: 'x1', text: bi('Значит, p чётно.', 'So p is even.'), why: bi('из p² = 3q² ничего не следует о чётности p; следует делимость на 3.', 'p² = 3q² says nothing about the parity of p; what follows is divisibility by 3.') },
], { defs: [DEFS.rational, DEFS.div], lemmas: [LEMMAS.three], rules: [RULES.contra] });

export const W_SQ_MOD4 = both(P('w-square-mod4'), bi('Квадрат любого целого числа при делении на 4 даёт остаток 0 или 1.', 'The square of any integer leaves a remainder of 0 or 1 when divided by 4.'), [
  { id: 'a', text: bi('Пусть n — целое число; разберём два случая: n чётно и n нечётно.', 'Let n be an integer; consider two cases: n even and n odd.') },
  { id: 'b', text: bi('Случай 1: n = 2k. Тогда n² = 4k², остаток 0.', 'Case 1: n = 2k. Then n² = 4k², remainder 0.'), need: ['a'], by: 'def', ref: 'even' },
  { id: 'c', text: bi('Случай 2: n = 2k + 1. Тогда n² = 4(k² + k) + 1, остаток 1.', 'Case 2: n = 2k + 1. Then n² = 4(k² + k) + 1, remainder 1.'), need: ['a'], by: 'def', ref: 'odd' },
  { id: 'g', text: bi('В каждом случае остаток 0 или 1, а других случаев нет.', 'In each case the remainder is 0 or 1, and there are no other cases.'), need: ['b', 'c'], by: 'rule', ref: 'cases' },
], [
  { id: 'x1', text: bi('Случай 3: n делится на 3.', 'Case 3: n is divisible by 3.'), why: bi('этот случай лишний и не отделён от первых двух: чётные и нечётные числа уже покрывают всё.', 'this case is redundant and overlaps the first two: even and odd numbers already cover everything.') },
], { defs: [DEFS.even, DEFS.odd], rules: [RULES.cases] });

export const W_NO_LARGEST = both(P('w-no-largest'), bi('Простых чисел бесконечно много.', 'There are infinitely many primes.'), [
  { id: 'a', text: bi('Предположим противное: простых чисел конечное число, p₁, p₂, …, pₖ.', 'Suppose the opposite: there are finitely many primes, p₁, p₂, …, pₖ.') },
  { id: 'b', text: bi('Рассмотрим N = p₁·p₂·…·pₖ + 1; оно больше 1.', 'Consider N = p₁·p₂·…·pₖ + 1; it is greater than 1.'), need: ['a'], by: 'algebra' },
  { id: 'c', text: bi('У N есть простой делитель p.', 'N has a prime divisor p.'), need: ['b'], by: 'lemma', ref: 'primediv' },
  { id: 'd', text: bi('p — одно из p₁, …, pₖ, поэтому p делит произведение p₁·…·pₖ.', 'p is one of p₁, …, pₖ, so p divides the product p₁·…·pₖ.'), need: ['a', 'c'] },
  { id: 'e', text: bi('Тогда p делит N − p₁·…·pₖ = 1, а простое число 1 не делит: противоречие.', 'Then p divides N − p₁·…·pₖ = 1, and a prime does not divide 1: a contradiction.'), need: ['c', 'd'], by: 'def', ref: 'div' },
  { id: 'g', text: bi('Значит, простых чисел бесконечно много.', 'So there are infinitely many primes.'), need: ['a', 'e'], by: 'rule', ref: 'contra' },
], [
  { id: 'x1', text: bi('N — простое число, которого нет в списке.', 'N is a prime that is not in the list.'), why: bi('N не обязано быть простым: 2·3·5·7·11·13 + 1 = 30031 = 59·509. Доказательство опирается только на его простой делитель.', 'N need not be prime: 2·3·5·7·11·13 + 1 = 30031 = 59·509. The proof relies only on its prime divisor.') },
], { defs: [DEFS.div], lemmas: [LEMMAS.primediv], rules: [RULES.contra] });

export const W_EXIST = both(P('w-exists'), bi('Существуют иррациональные числа a и b, для которых aᵇ рационально.', 'There exist irrational numbers a and b such that aᵇ is rational.'), [
  { id: 'a', text: bi('Рассмотрим число √2^√2. Оно либо рационально, либо иррационально.', 'Consider the number √2^√2. It is either rational or irrational.') },
  { id: 'b', text: bi('Случай 1: √2^√2 рационально. Тогда подходят a = b = √2.', 'Case 1: √2^√2 is rational. Then a = b = √2 fit.'), need: ['a'] },
  { id: 'c', text: bi('Случай 2: √2^√2 иррационально. Возьмём a = √2^√2 и b = √2.', 'Case 2: √2^√2 is irrational. Take a = √2^√2 and b = √2.'), need: ['a'] },
  { id: 'd', text: bi('Тогда aᵇ = √2^(√2·√2) = √2² = 2, а это рациональное число.', 'Then aᵇ = √2^(√2·√2) = √2² = 2, a rational number.'), need: ['c'], by: 'algebra' },
  { id: 'g', text: bi('В обоих случаях подходящая пара есть, хотя мы не знаем, какой случай верен.', 'In both cases a suitable pair exists, although we do not know which case holds.'), need: ['b', 'd'], by: 'rule', ref: 'cases' },
], [
  { id: 'x1', text: bi('√2^√2 ≈ 2,665, а это число иррационально.', '√2^√2 ≈ 2.665, and this number is irrational.'), why: bi('по приближённому значению нельзя судить об иррациональности; доказательство обходится без этого знания.', 'an approximate value cannot show irrationality; the proof does without this knowledge.') },
], { rules: [RULES.cases] });

export const W_LEAST = both(P('w-least'), bi('Каждое целое число больше 1 имеет простой делитель.', 'Every integer greater than 1 has a prime divisor.'), [
  { id: 'a', text: bi('Предположим противное: множество C чисел больше 1 без простого делителя не пусто.', 'Suppose the opposite: the set C of numbers greater than 1 with no prime divisor is not empty.') },
  { id: 'b', text: bi('В C есть наименьшее число m.', 'C has a least number m.'), need: ['a'], by: 'rule', ref: 'least' },
  { id: 'c', text: bi('m не простое, иначе оно само было бы своим простым делителем.', 'm is not prime, otherwise it would be its own prime divisor.'), need: ['b'], by: 'def', ref: 'prime' },
  { id: 'd', text: bi('Значит, у m есть делитель d, где 1 < d < m.', 'So m has a divisor d with 1 < d < m.'), need: ['c'], by: 'def', ref: 'prime' },
  { id: 'e', text: bi('d < m, поэтому d не лежит в C, и у d есть простой делитель p.', 'd < m, so d is not in C, and d has a prime divisor p.'), need: ['b', 'd'] },
  { id: 'f', text: bi('p делит d, а d делит m, значит, p — простой делитель m: противоречие.', 'p divides d and d divides m, so p is a prime divisor of m: a contradiction.'), need: ['d', 'e'], by: 'def', ref: 'div' },
  { id: 'g', text: bi('Значит, C пусто.', 'So C is empty.'), need: ['a', 'f'], by: 'rule', ref: 'contra' },
], [
  { id: 'x1', text: bi('Возьмём d = 2: это простой делитель m.', 'Take d = 2: it is a prime divisor of m.'), why: bi('m может быть нечётным, тогда 2 его не делит.', 'm may be odd, and then 2 does not divide it.') },
], { defs: [DEFS.prime, DEFS.div], rules: [RULES.least, RULES.contra] });

export const WORKSHOP = [W_ODD_PROD, W_DIV_SUM, W_CONTRA_SUM, W_SQRT3, W_SQ_MOD4, W_NO_LARGEST, W_EXIST, W_LEAST];

// ── lesson 2.5: three false proofs ──

export const FE_DIVIDE: { mode: 'finderror'; problem: FindErrorProblem; right: { step: number; reason?: string; text?: string }[]; wrong: { step: number; reason?: string }[] } = {
  mode: 'finderror',
  problem: {
    id: P('fe-divide'),
    claim: bi('«Теорема»: 1 = 2.', '“Theorem”: 1 = 2.'),
    steps: [
      bi('Пусть a = b, где a — ненулевое число.', 'Let a = b, where a is a nonzero number.'),
      bi('Умножим обе части на a: a² = ab.', 'Multiply both sides by a: a² = ab.'),
      bi('Вычтем b²: a² − b² = ab − b².', 'Subtract b²: a² − b² = ab − b².'),
      bi('Разложим: (a + b)(a − b) = b(a − b).', 'Factor: (a + b)(a − b) = b(a − b).'),
      bi('Сократим на a − b: a + b = b.', 'Cancel a − b: a + b = b.'),
      bi('Так как a = b, получаем 2b = b, то есть 2 = 1.', 'Since a = b, we get 2b = b, that is, 2 = 1.'),
    ],
    wrong: 4,
    reasons: [
      { id: 'zero', text: bi('a − b = 0, а делить на ноль нельзя.', 'a − b = 0, and division by zero is not allowed.'), correct: true },
      { id: 'factor', text: bi('Разложение на множители неверно.', 'The factorisation is wrong.'), why: bi('разложение верно, потому что (a + b)(a − b) = a² − b².', 'the factorisation is right, because (a + b)(a − b) = a² − b².') },
      { id: 'mult', text: bi('Нельзя умножать обе части на a.', 'Both sides cannot be multiplied by a.'), why: bi('умножать обе части равенства на одно число можно всегда.', 'both sides of an equation may always be multiplied by the same number.') },
    ],
    keys: { ru: [['нол'], ['нул']], en: [['zero']] },
    explain: bi('Из a = b следует a − b = 0, и в шаге 5 обе части делятся на ноль. Равенство 0 = 0 верно, а сокращать на ноль нельзя: из (a + b)·0 = b·0 ничего не следует о a + b и b.', 'From a = b it follows that a − b = 0, and step 5 divides both sides by zero. The equation 0 = 0 holds, but zero cannot be cancelled: (a + b)·0 = b·0 says nothing about a + b and b.'),
  },
  right: [{ step: 4, reason: 'zero' }, { step: 4, text: 'деление на ноль' }],
  wrong: [{ step: 3, reason: 'factor' }, { step: 4, reason: 'mult' }],
};

export const FE_CONVERSE: typeof FE_DIVIDE = {
  mode: 'finderror',
  problem: {
    id: P('fe-converse'),
    claim: bi('«Теорема»: если n² делится на 4, то n делится на 4.', '“Theorem”: if n² is divisible by 4, then n is divisible by 4.'),
    steps: [
      bi('Пусть n делится на 4.', 'Let n be divisible by 4.'),
      bi('Тогда n = 4k для некоторого целого k.', 'Then n = 4k for some integer k.'),
      bi('n² = 16k² = 4·(4k²).', 'n² = 16k² = 4·(4k²).'),
      bi('Значит, n² делится на 4, что и требовалось.', 'So n² is divisible by 4, as required.'),
    ],
    wrong: 0,
    reasons: [
      { id: 'converse', text: bi('Доказательство предполагает заключение вместо посылки и поэтому доказывает обратное утверждение.', 'The proof assumes the conclusion instead of the premise and therefore proves the converse.'), correct: true },
      { id: 'algebra', text: bi('16k² не равно 4·(4k²).', '16k² does not equal 4·(4k²).'), why: bi('равенство 16k² = 4·(4k²) верно.', 'the equation 16k² = 4·(4k²) holds.') },
      { id: 'def', text: bi('Делимость на 4 определена неверно.', 'Divisibility by 4 is defined wrongly.'), why: bi('запись n = 4k верно выражает делимость n на 4.', 'writing n = 4k correctly expresses that n is divisible by 4.') },
    ],
    keys: { ru: [['обратн'], ['заключ']], en: [['converse'], ['conclusion']] },
    explain: bi('Доказательство начинает с заключения «n делится на 4» и приходит к посылке, то есть доказывает обратное утверждение. А само утверждение ложно: при n = 2 получаем n² = 4, и 4 делится на 4, хотя 2 на 4 не делится.', 'The proof starts from the conclusion “n is divisible by 4” and arrives at the premise, so it proves the converse. The claim itself is false: n = 2 gives n² = 4, which is divisible by 4, while 2 is not.'),
  },
  right: [{ step: 0, reason: 'converse' }],
  wrong: [{ step: 2, reason: 'algebra' }, { step: 1, reason: 'def' }],
};

export const FE_CASES: typeof FE_DIVIDE = {
  mode: 'finderror',
  problem: {
    id: P('fe-cases'),
    claim: bi('«Теорема»: для каждого целого n число n² − n делится на 6.', '“Theorem”: for every integer n the number n² − n is divisible by 6.'),
    steps: [
      bi('n² − n = n(n − 1) — произведение двух соседних чисел.', 'n² − n = n(n − 1) is a product of two neighbouring numbers.'),
      bi('Из двух соседних чисел одно чётно, поэтому n(n − 1) делится на 2.', 'Of two neighbouring numbers one is even, so n(n − 1) is divisible by 2.'),
      bi('Из двух соседних чисел одно делится на 3, поэтому n(n − 1) делится на 3.', 'Of two neighbouring numbers one is divisible by 3, so n(n − 1) is divisible by 3.'),
      bi('Число n(n − 1) делится на 2 и на 3, значит, оно делится на 6.', 'The number n(n − 1) is divisible by 2 and by 3, so it is divisible by 6.'),
    ],
    wrong: 2,
    reasons: [
      { id: 'three', text: bi('Среди двух соседних чисел может не быть числа, кратного 3: например, 4 и 5.', 'Two neighbouring numbers may contain no multiple of 3: for example, 4 and 5.'), correct: true },
      { id: 'two', text: bi('Из двух соседних чисел не всегда одно чётно.', 'Of two neighbouring numbers, one is not always even.'), why: bi('чётные и нечётные числа чередуются, так что одно из двух соседних всегда чётно.', 'even and odd numbers alternate, so one of two neighbours is always even.') },
      { id: 'six', text: bi('Из делимости на 2 и на 3 не следует делимость на 6.', 'Divisibility by 2 and by 3 does not imply divisibility by 6.'), why: bi('делимость на 6 следует, потому что 2 и 3 взаимно просты; ошибка в доказательстве стоит раньше.', 'it does, because 2 and 3 share no common divisor; the error in the proof comes earlier.') },
    ],
    keys: { ru: [['трёх'], ['4', '5'], ['трех']], en: [['three'], ['4', '5']] },
    explain: bi('Кратное 3 встречается среди любых трёх соседних чисел, а среди двух его может не быть: при n = 5 получается 5·4 = 20, и 20 на 6 не делится. Утверждение ложно, и n = 5 — контрпример к нему.', 'A multiple of 3 occurs among any three neighbouring numbers, but two may contain none: at n = 5 we get 5·4 = 20, and 20 is not divisible by 6. The claim is false, and n = 5 is a counterexample to it.'),
  },
  right: [{ step: 2, reason: 'three' }],
  wrong: [{ step: 1, reason: 'two' }, { step: 3, reason: 'six' }],
};

// ── the exam ──

export const EXAM_SQRT5 = both(P('exam-sqrt5'), bi('√5 — иррациональное число.', '√5 is an irrational number.'), [
  { id: 'a', text: bi('Предположим противное: √5 = p/q, где p и q целые, q ≠ 0, и дробь несократима.', 'Suppose the opposite: √5 = p/q, where p and q are integers, q ≠ 0, and the fraction is in lowest terms.') },
  { id: 'b', text: bi('Тогда p² = 5q², значит, 5 | p².', 'Then p² = 5q², so 5 | p².'), need: ['a'], by: 'algebra' },
  { id: 'c', text: bi('Значит, 5 | p: p = 5r.', 'So 5 | p: p = 5r.'), need: ['b'], by: 'lemma', ref: 'five' },
  { id: 'd', text: bi('25r² = 5q², то есть q² = 5r², и 5 | q².', '25r² = 5q², that is, q² = 5r², and 5 | q².'), need: ['b', 'c'], by: 'algebra' },
  { id: 'e', text: bi('Значит, 5 | q.', 'So 5 | q.'), need: ['d'], by: 'lemma', ref: 'five' },
  { id: 'f', text: bi('p и q оба делятся на 5, а дробь несократима: противоречие.', 'p and q are both divisible by 5, while the fraction is in lowest terms: a contradiction.'), need: ['a', 'c', 'e'] },
  { id: 'g', text: bi('Значит, √5 иррационально.', 'So √5 is irrational.'), need: ['a', 'f'], by: 'rule', ref: 'contra' },
], [
  { id: 'x1', text: bi('Значит, 5 | q, потому что p² = 5q².', 'So 5 | q, because p² = 5q².'), why: bi('из p² = 5q² следует делимость p², а не q.', 'p² = 5q² gives the divisibility of p², not of q.') },
], { defs: [DEFS.rational, DEFS.div], lemmas: [LEMMAS.five], rules: [RULES.contra] });

export const EXAM_4X6Y = both(P('exam-4x6y'), bi('Не существует целых x и y, для которых 4x + 6y = 1.', 'There are no integers x and y with 4x + 6y = 1.'), [
  { id: 'a', text: bi('Предположим противное: 4x + 6y = 1 для некоторых целых x и y.', 'Suppose the opposite: 4x + 6y = 1 for some integers x and y.') },
  { id: 'b', text: bi('4x + 6y = 2(2x + 3y).', '4x + 6y = 2(2x + 3y).'), need: ['a'], by: 'algebra' },
  { id: 'c', text: bi('2x + 3y — целое число, поэтому 4x + 6y чётно.', '2x + 3y is an integer, so 4x + 6y is even.'), need: ['b'], by: 'def', ref: 'even' },
  { id: 'd', text: bi('Но 1 нечётно, и чётное число не может равняться нечётному: противоречие.', 'But 1 is odd, and an even number cannot equal an odd one: a contradiction.'), need: ['a', 'c'] },
  { id: 'g', text: bi('Значит, таких x и y нет.', 'So there are no such x and y.'), need: ['a', 'd'], by: 'rule', ref: 'contra' },
], [
  { id: 'x1', text: bi('Попробуем x = 1, y = −1: 4 − 6 = −2 ≠ 1, значит, решений нет.', 'Try x = 1, y = −1: 4 − 6 = −2 ≠ 1, so there are no solutions.'), why: bi('одна неподходящая пара не исключает, что подойдёт какая-то другая.', 'one pair that fails does not rule out that some other pair works.') },
], { defs: [DEFS.even], rules: [RULES.contra] });

export const EXAM_CONSEC = both(P('exam-consecutive'), bi('Разность квадратов двух соседних целых чисел нечётна.', 'The difference of the squares of two neighbouring integers is odd.'), [
  { id: 'a', text: bi('Пусть n и n + 1 — соседние целые числа.', 'Let n and n + 1 be neighbouring integers.') },
  { id: 'b', text: bi('(n + 1)² − n² = n² + 2n + 1 − n² = 2n + 1.', '(n + 1)² − n² = n² + 2n + 1 − n² = 2n + 1.'), need: ['a'], by: 'algebra' },
  { id: 'g', text: bi('n целое, поэтому 2n + 1 нечётно.', 'n is an integer, so 2n + 1 is odd.'), need: ['b'], by: 'def', ref: 'odd' },
], [
  { id: 'x1', text: bi('(n + 1)² − n² = 1.', '(n + 1)² − n² = 1.'), why: bi('квадрат суммы равен n² + 2n + 1, а не n² + 1.', 'the square of a sum is n² + 2n + 1, not n² + 1.') },
], { defs: [DEFS.odd] });

export const EXAM_THREE_SUM = both(P('exam-three-sum'), bi('Сумма трёх соседних целых чисел делится на 3.', 'The sum of three neighbouring integers is divisible by 3.'), [
  { id: 'a', text: bi('Пусть n, n + 1, n + 2 — три соседних целых числа.', 'Let n, n + 1, n + 2 be three neighbouring integers.') },
  { id: 'b', text: bi('n + (n + 1) + (n + 2) = 3n + 3 = 3(n + 1).', 'n + (n + 1) + (n + 2) = 3n + 3 = 3(n + 1).'), need: ['a'], by: 'algebra' },
  { id: 'g', text: bi('n + 1 целое, поэтому сумма делится на 3.', 'n + 1 is an integer, so the sum is divisible by 3.'), need: ['b'], by: 'def', ref: 'div' },
], [
  { id: 'x1', text: bi('1 + 2 + 3 = 6 делится на 3, значит, утверждение верно.', '1 + 2 + 3 = 6 is divisible by 3, so the claim is true.'), why: bi('один пример ничего не доказывает о всех тройках.', 'one example proves nothing about all triples.') },
], { defs: [DEFS.div] });

export const EXAM_4K3 = both(P('exam-4k3'), bi('Простых чисел вида 4k + 3 бесконечно много.', 'There are infinitely many primes of the form 4k + 3.'), [
  { id: 'a', text: bi('Предположим противное: таких простых конечное число, q₁, …, qₘ.', 'Suppose the opposite: there are finitely many such primes, q₁, …, qₘ.') },
  { id: 'b', text: bi('Рассмотрим N = 4·q₁·…·qₘ − 1. Оно имеет вид 4k + 3 и нечётно.', 'Consider N = 4·q₁·…·qₘ − 1. It has the form 4k + 3 and is odd.'), need: ['a'], by: 'algebra' },
  { id: 'c', text: bi('Все простые делители N нечётны, то есть имеют вид 4k + 1 или 4k + 3.', 'All prime divisors of N are odd, that is, of the form 4k + 1 or 4k + 3.'), need: ['b'] },
  { id: 'd', text: bi('Если бы все они имели вид 4k + 1, то и N имело бы вид 4k + 1. Значит, у N есть простой делитель q вида 4k + 3.', 'If all of them were of the form 4k + 1, N would be of the form 4k + 1 too. So N has a prime divisor q of the form 4k + 3.'), need: ['b', 'c'], by: 'lemma', ref: 'oddprod' },
  { id: 'e', text: bi('q — одно из q₁, …, qₘ, поэтому q делит 4·q₁·…·qₘ, а значит, и 4·q₁·…·qₘ − N = 1: противоречие.', 'q is one of q₁, …, qₘ, so q divides 4·q₁·…·qₘ, and hence 4·q₁·…·qₘ − N = 1: a contradiction.'), need: ['a', 'd'], by: 'def', ref: 'div' },
  { id: 'g', text: bi('Значит, простых вида 4k + 3 бесконечно много.', 'So there are infinitely many primes of the form 4k + 3.'), need: ['a', 'e'], by: 'rule', ref: 'contra' },
], [
  { id: 'x1', text: bi('N само простое и имеет вид 4k + 3.', 'N itself is prime and of the form 4k + 3.'), why: bi('N не обязано быть простым; доказательство опирается на его простой делитель.', 'N need not be prime; the proof relies on its prime divisor.') },
], { defs: [DEFS.div], lemmas: [LEMMAS.oddprod], rules: [RULES.contra] });

export const EXAM_6K5 = both(P('exam-6k5'), bi('Простых чисел вида 6k + 5 бесконечно много.', 'There are infinitely many primes of the form 6k + 5.'), [
  { id: 'a', text: bi('Предположим противное: таких простых конечное число, q₁, …, qₘ.', 'Suppose the opposite: there are finitely many such primes, q₁, …, qₘ.') },
  { id: 'b', text: bi('Рассмотрим N = 6·q₁·…·qₘ − 1. Оно имеет вид 6k + 5 и не делится ни на 2, ни на 3.', 'Consider N = 6·q₁·…·qₘ − 1. It has the form 6k + 5 and is divisible neither by 2 nor by 3.'), need: ['a'], by: 'algebra' },
  { id: 'c', text: bi('Поэтому все простые делители N имеют вид 6k + 1 или 6k + 5.', 'So all prime divisors of N are of the form 6k + 1 or 6k + 5.'), need: ['b'] },
  { id: 'd', text: bi('Если бы все они имели вид 6k + 1, то и N имело бы вид 6k + 1. Значит, у N есть простой делитель q вида 6k + 5.', 'If all of them were of the form 6k + 1, N would be of the form 6k + 1 too. So N has a prime divisor q of the form 6k + 5.'), need: ['b', 'c'], by: 'lemma', ref: 'sixprod' },
  { id: 'e', text: bi('q — одно из q₁, …, qₘ, поэтому q делит 6·q₁·…·qₘ − N = 1: противоречие.', 'q is one of q₁, …, qₘ, so q divides 6·q₁·…·qₘ − N = 1: a contradiction.'), need: ['a', 'd'], by: 'def', ref: 'div' },
  { id: 'g', text: bi('Значит, простых вида 6k + 5 бесконечно много.', 'So there are infinitely many primes of the form 6k + 5.'), need: ['a', 'e'], by: 'rule', ref: 'contra' },
], [
  { id: 'x1', text: bi('N само простое и имеет вид 6k + 5.', 'N itself is prime and of the form 6k + 5.'), why: bi('N не обязано быть простым; доказательство опирается на его простой делитель.', 'N need not be prime; the proof relies on its prime divisor.') },
], { defs: [DEFS.div], lemmas: [{ id: 'sixprod', text: bi('произведение чисел вида 6k + 1 тоже имеет вид 6k + 1', 'a product of numbers of the form 6k + 1 is again of the form 6k + 1') }], rules: [RULES.contra] });

/** Every case a lesson or the exam shows, for the course test. */
export const M02_PROOFS: ProofCase[] = [
  ...[ODD_SUM, SQRT2, EVEN_SQ, SQ_PLUS, FACTOR, ...WORKSHOP, EXAM_SQRT5, EXAM_4X6Y, EXAM_CONSEC, EXAM_THREE_SUM, EXAM_4K3, EXAM_6K5].flatMap((x) => [x.blocks, x.steps]),
  FE_DIVIDE, FE_CONVERSE, FE_CASES,
];

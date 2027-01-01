// Problem generators of module 8 (lesson tasks and the problems book
// csmath.m08.problems). Each computes its reference in TypeScript and carries
// a SymPy check in Python: tests/mathcheck-gen.test.ts runs every generator on
// 1000 seeds and tests/mathcheck-sympy.shared.ts recomputes the references.
// Every generator stays inside its own lesson: a variant never needs a
// concept of a later lesson.

import { bi, pluralRu, type Bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import type { MathSpec } from '../../../../engine/mathcheck/spec';
import { arrangements, binom, binomBig, derangements, starsBars } from '../logic';

/** A number as superscript digits, as the lessons write powers: 2¹⁰. */
const sup = (n: number): string => String(n).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('');

type Mistake = { id: string; answer: string; why: Bi };

/** A number answer with the mistakes that differ from the right answer. */
function num(value: number | bigint, mistakes: Mistake[]): MathSpec {
  const v = String(value);
  return { type: 'number', value: v, exact: true, mistakes: mistakes.filter((m) => m.answer !== v) };
}

/** Outfits: a shirts, b trousers and c pairs of shoes (product rule). */
export const outfits: MathGenerator = {
  id: 'csmath.m08.outfits',
  generate(p) {
    const a = p.int(3, 9), b = p.int(2, 6), c = p.int(2, 5);
    return {
      vars: { a: String(a), b: String(b), c: String(c) },
      spec: num(a * b * c, [{ id: 'sum', answer: String(a + b + c), why: bi('Сумма считает выбор одной вещи из всех, а комплект состоит из трёх вещей сразу: к каждой рубашке подходит любая пара брюк и любая пара обуви, поэтому числа перемножаются.', 'A sum counts the choice of one item out of all of them, but an outfit is three items at once: any trousers and any shoes go with every shirt, so the numbers multiply.') }]),
      sympy: { params: { a, b, c }, ref: String(a * b * c) },
      difficulty: { steps: 1, magnitude: a + b + c },
    };
  },
  python: `
def verify(p, ref):
    return p['a'] * p['b'] * p['c'] == sp.sympify(ref)
`,
};

/** PIN codes of length L1 or L2 digits (sum rule over disjoint groups, product rule inside each). */
export const pinLengths: MathGenerator = {
  id: 'csmath.m08.pin-lengths',
  generate(p) {
    const l1 = p.int(3, 4), l2 = l1 + p.int(1, 2), base = p.one([6, 8, 10]);
    const r = base ** l1 + base ** l2;
    return {
      vars: { l1: String(l1), l2: String(l2), q: String(base) },
      spec: num(r, [{ id: 'prod', answer: String(base ** (l1 + l2)), why: bi('Код бывает одной длины или другой, а не обеих сразу. Группы не пересекаются, поэтому их размеры складываются по правилу суммы, а не перемножаются.', 'A code has one length or the other, not both at once. The groups do not overlap, so their sizes add by the sum rule instead of multiplying.') }, { id: 'one', answer: String(base ** l2), why: bi('Это только коды большей длины. Коды меньшей длины тоже разрешены, и их нужно прибавить.', 'These are only the longer codes. The shorter codes are allowed too and must be added.') }]),
      sympy: { params: { l1, l2, base }, ref: String(r) },
      difficulty: { steps: 2, magnitude: l1 },
    };
  },
  python: `
def verify(p, ref):
    return p['base']**p['l1'] + p['base']**p['l2'] == sp.sympify(ref)
`,
};

/** Medals: gold, silver and bronze among n runners (ordered choice without repetition). */
export const medals: MathGenerator = {
  id: 'csmath.m08.medals',
  generate(p) {
    const n = p.int(6, 15);
    const r = arrangements(n, 3);
    return {
      vars: { n: String(n) },
      spec: num(r, [
        { id: 'pow', answer: String(n ** 3), why: bi(`${n}³ разрешает одному бегуну взять две медали. Золото может получить любой из ${n}, серебро — любой из ${n - 1} оставшихся, бронзу — любой из ${n - 2}.`, `${n}³ lets one runner take two medals. Gold can go to any of ${n}, silver to any of the ${n - 1} remaining and bronze to any of ${n - 2}.`) },
        { id: 'comb', answer: String(binom(n, 3)), why: bi('Это число троек призёров без учёта того, кому какая медаль. Медали разные, поэтому порядок важен, и делить на 3! = 6 не нужно.', 'This is the number of trios of medallists regardless of who gets which medal. The medals differ, so order matters and there is no division by 3! = 6.') },
      ]),
      sympy: { params: { n }, ref: String(r) },
      difficulty: { steps: 1, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.ff(p['n'], 3) == sp.sympify(ref)
`,
};

/** A committee of k out of n people (combination). */
export const committee: MathGenerator = {
  id: 'csmath.m08.committee',
  generate(p) {
    const n = p.int(8, 16), k = p.int(2, 4);
    const r = binom(n, k);
    return {
      vars: { n: String(n), k: String(k) },
      spec: num(r, [{ id: 'ordered', answer: String(arrangements(n, k)), why: bi(`Это число рассадок по ${k} пронумерованным креслам. В комитете кресел нет: каждый комитет посчитан ${k}! раз, и число нужно разделить на ${k}!.`, `This is the number of seatings on ${k} numbered chairs. A committee has no chairs: every committee is counted ${k}! times, and the number must be divided by ${k}!.`) }]),
      sympy: { params: { n, k }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.binomial(p['n'], p['k']) == sp.sympify(ref)
`,
};

/** The coefficient of x^k in (x + c)^n. */
export const coefficient: MathGenerator = {
  id: 'csmath.m08.coefficient',
  generate(p) {
    const n = p.int(5, 8), k = p.int(2, n - 2), c = p.int(2, 3);
    const r = binom(n, k) * c ** (n - k);
    return {
      vars: { n: String(n), k: String(k), c: String(c), nUp: sup(n), kUp: sup(k) },
      spec: num(r, [
        { id: 'nopow', answer: String(binom(n, k)), why: bi(`C(${n}, ${k}) — число способов выбрать x из ${k} скобок. В остальных ${n - k} скобках берётся ${c}, и каждое такое слагаемое равно ${c}${sup(n - k)}·x${sup(k)}.`, `C(${n}, ${k}) is the number of ways to take x from ${k} brackets. In the other ${n - k} brackets the ${c} is taken, and each such term is ${c}${sup(n - k)}·x${sup(k)}.`) },
        { id: 'wrongpow', answer: String(binom(n, k) * c ** k), why: bi(`Степень ${c} — это число скобок, из которых взято ${c}, а не x: ${n} − ${k} = ${n - k}.`, `The power of ${c} is the number of brackets the ${c} is taken from, not x: ${n} − ${k} = ${n - k}.`) },
      ]),
      sympy: { params: { n, k, c }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    x = sp.Symbol('x')
    return sp.expand((x + p['c'])**p['n']).coeff(x, p['k']) == sp.sympify(ref)
`,
};

/** Grid paths: a steps right and b steps up. */
export const gridPaths: MathGenerator = {
  id: 'csmath.m08.grid-paths',
  generate(p) {
    const a = p.int(3, 7), b = p.int(2, 6);
    const r = binom(a + b, a);
    return {
      vars: { a: String(a), b: String(b) },
      spec: num(r, [{ id: 'prod', answer: String(a * b), why: bi(`Путь — это последовательность шагов длины ${a + b}, где нужно выбрать, какие ${a} из них идут вправо. Таких выборов C(${a + b}, ${a}).`, `A path is a sequence of ${a + b} steps in which we choose which ${a} of them go right. There are C(${a + b}, ${a}) such choices.`) }, { id: 'pow', answer: String(2 ** (a + b)), why: bi(`2${sup(a + b)} считает все последовательности шагов длины ${a + b}, а нужны только те, где шагов вправо ровно ${a}.`, `2${sup(a + b)} counts all sequences of ${a + b} steps, but only those with exactly ${a} steps right are needed.`) }]),
      sympy: { params: { a, b }, ref: String(r) },
      difficulty: { steps: 2, magnitude: a + b },
    };
  },
  python: `
def verify(p, ref):
    return sp.binomial(p['a'] + p['b'], p['a']) == sp.sympify(ref)
`,
};

/** n identical candies to k children (stars and bars, empty allowed). */
export const candies: MathGenerator = {
  id: 'csmath.m08.candies',
  generate(p) {
    const n = p.int(5, 12), k = p.int(3, 4);
    const r = starsBars(n, k);
    return {
      vars: { n: String(n), k: String(k) },
      spec: num(r, [
        { id: 'pow', answer: String(k ** n), why: bi(`${k}${sup(n)} считает конфеты разными: так получается, если важно, какая именно конфета досталась ребёнку. Конфеты одинаковые, поэтому важны только количества.`, `${k}${sup(n)} treats the candies as different, as if it mattered which candy a child gets. The candies are identical, so only the counts matter.`) },
        { id: 'nk1', answer: String(binom(n + k - 1, k)), why: bi(`Перегородок на одну меньше, чем детей: ${k - 1}. В ряду ${n + k - 1} мест, и выбирать нужно места для ${k - 1} перегородок.`, `There is one bar fewer than children: ${k - 1}. The row has ${n + k - 1} places, and the places for the ${k - 1} bars are chosen.`) },
      ]),
      sympy: { params: { n, k }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.binomial(p['n'] + p['k'] - 1, p['k'] - 1) == sp.sympify(ref)
`,
};

/** The same with at least m candies per child. */
export const candiesAtLeast: MathGenerator = {
  id: 'csmath.m08.candies-at-least',
  generate(p) {
    const k = p.int(3, 4), m = p.int(1, 2), n = k * m + p.int(3, 8);
    const r = starsBars(n - k * m, k);
    return {
      vars: { n: String(n), k: String(k), m: String(m) },
      spec: num(r, [{ id: 'nolow', answer: String(starsBars(n, k)), why: bi(`Так считают, когда ребёнок может остаться без конфет. Раздайте сначала каждому по ${m}: останется ${n - k * m} конфет, и их раскладывают без ограничений.`, `That is the count when a child may get nothing. First give each child ${m}: ${n - k * m} candies remain, and they are distributed without limits.`) }]),
      sympy: { params: { n, k, m }, ref: String(r) },
      difficulty: { steps: 3, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.binomial(p['n'] - p['k'] * p['m'] + p['k'] - 1, p['k'] - 1) == sp.sympify(ref)
`,
};

/** Pigeonhole: how many objects guarantee r in one of n boxes. */
export const pigeonGuarantee: MathGenerator = {
  id: 'csmath.m08.pigeon-guarantee',
  generate(p) {
    const n = p.one([7, 10, 12, 26, 31]), r = p.int(2, 4);
    const ans = (r - 1) * n + 1;
    const box = { 7: ['дней недели', 'days of the week'], 10: ['последних цифр', 'last digits'], 12: ['месяцев', 'months'], 26: ['букв латинского алфавита', 'letters of the Latin alphabet'], 31: ['чисел месяца', 'days of the month'] }[n] as [string, string];
    return {
      vars: { n: String(n), r: String(r), boxRu: box[0], boxEn: box[1] },
      spec: num(ans, [{ id: 'rn', answer: String(r * n), why: bi(`При ${(r - 1) * n} предметах ещё можно положить в каждый из ${n} ящиков ровно по ${r - 1}. Следующий, ${ans}-й предмет, уже даёт ${r} в одном ящике.`, `With ${(r - 1) * n} objects each of the ${n} boxes can still hold exactly ${r - 1}. The next, ${ans}th object already gives ${r} in one box.`) }, { id: 'rn1', answer: String((r - 1) * n), why: bi(`При ${(r - 1) * n} предметах можно положить в каждый ящик ровно по ${r - 1}, и ни в одном не будет ${r}. Нужен ещё один.`, `With ${(r - 1) * n} objects every box can hold exactly ${r - 1}, and none holds ${r}. One more is needed.`) }]),
      sympy: { params: { n, r }, ref: String(ans) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return (p['r'] - 1) * p['n'] + 1 == sp.sympify(ref)
`,
};

/** Numbers from 1 to N divisible by a or by b (two sets). */
export const unionTwo: MathGenerator = {
  id: 'csmath.m08.union-two',
  generate(p) {
    const [a, b] = p.one([[2, 3], [2, 5], [3, 5], [3, 7], [4, 5], [5, 7]] as const);
    const N = p.int(100, 999);
    const fa = Math.floor(N / a), fb = Math.floor(N / b), fab = Math.floor(N / (a * b));
    const r = fa + fb - fab;
    return {
      vars: { a: String(a), b: String(b), N: String(N) },
      spec: num(r, [{ id: 'nosub', answer: String(fa + fb), why: bi(`Числа, которые делятся и на ${a}, и на ${b}, то есть на ${a * b}, посчитаны дважды. Их ${fab}, и их нужно вычесть один раз.`, `The numbers divisible by both ${a} and ${b}, that is by ${a * b}, are counted twice. There are ${fab} of them, and they must be subtracted once.`) }]),
      sympy: { params: { a, b, N }, ref: String(r) },
      difficulty: { steps: 3, magnitude: N },
    };
  },
  python: `
def verify(p, ref):
    N, a, b = p['N'], p['a'], p['b']
    s = sum(1 for x in range(1, N + 1) if x % a == 0 or x % b == 0)
    return s == sp.sympify(ref)
`,
};

/** Strings of length L over q symbols that contain a given symbol at least once (complement). */
export const atLeastOnce: MathGenerator = {
  id: 'csmath.m08.at-least-once',
  generate(p) {
    const q = p.int(4, 10), L = p.int(3, 6);
    const r = q ** L - (q - 1) ** L;
    return {
      vars: { q: String(q), L: String(L) },
      spec: num(r, [{ id: 'fix', answer: String(L * q ** (L - 1)), why: bi(`Если поставить символ на одно из ${L} мест, а остальные места заполнить любыми, строки с двумя такими символами посчитаются несколько раз. Проще вычесть из всех строк те, где символа нет: ${q}${sup(L)} − ${q - 1}${sup(L)}.`, `If the symbol is put in one of the ${L} places and the rest filled arbitrarily, strings with two such symbols are counted several times. It is simpler to subtract the strings without the symbol from all strings: ${q}${sup(L)} − ${q - 1}${sup(L)}.`) }]),
      sympy: { params: { q, L }, ref: String(r) },
      difficulty: { steps: 2, magnitude: L },
    };
  },
  python: `
def verify(p, ref):
    return p['q']**p['L'] - (p['q'] - 1)**p['L'] == sp.sympify(ref)
`,
};

/** Derangements: n letters in n envelopes, none in its own. */
export const derange: MathGenerator = {
  id: 'csmath.m08.derange',
  generate(p) {
    const n = p.int(4, 10);
    const r = derangements(n);
    let f = 1; for (let i = 2; i <= n; i++) f *= i;
    return {
      vars: { n: String(n) },
      spec: num(r, [{ id: 'minus', answer: String(f - n), why: bi(`Из ${n}! вычтены только перестановки, где ровно одно письмо на месте, — и то неверно: перестановку, где на месте два письма, вычли дважды. Формула включений и исключений возвращает такие перестановки обратно.`, `Only the permutations with one letter in place were subtracted from ${n}!, and even that is wrong: a permutation with two letters in place was subtracted twice. Inclusion–exclusion adds such permutations back.`) }]),
      sympy: { params: { n }, ref: String(r) },
      difficulty: { steps: 3, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.subfactorial(p['n']) == sp.sympify(ref)
`,
};

/** Subsets of an n-element set (every element is in or out). */
export const subsets: MathGenerator = {
  id: 'csmath.m08.subsets',
  generate(p) {
    const n = p.int(5, 12);
    const r = 2 ** n;
    return {
      vars: { n: String(n) },
      spec: num(r, [{ id: 'n2', answer: String(n * n), why: bi(`Для каждого из ${n} элементов есть два варианта, взять его или нет, и эти выборы перемножаются: 2${sup(n)}.`, `Each of the ${n} elements has two options, in or out, and the choices multiply: 2${sup(n)}.`) }, { id: 'fact', answer: String(binomBig(n, Math.floor(n / 2))), why: bi('Это подмножества только одного размера. Нужно сложить подмножества всех размеров, от пустого до всего множества.', 'These are subsets of one size only. Subsets of every size, from the empty one to the whole set, must be added up.') }]),
      sympy: { params: { n }, ref: String(r) },
      difficulty: { steps: 1, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return 2**p['n'] == sp.sympify(ref)
`,
};


/** Handshakes among n people: C(n, 2). */
export const handshakes: MathGenerator = {
  id: 'csmath.m08.handshakes',
  generate(p) {
    const n = p.int(6, 30);
    const r = binom(n, 2);
    return {
      vars: { n: String(n) },
      spec: num(r, [{ id: 'twice', answer: String(n * (n - 1)), why: bi('Каждое рукопожатие посчитано дважды: «Аня жмёт руку Борису» и «Борис жмёт руку Ане» — одно и то же. Разделите на 2.', 'Every handshake is counted twice: “Anna shakes Boris’s hand” and “Boris shakes Anna’s hand” are the same. Divide by 2.') }]),
      sympy: { params: { n }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.binomial(p['n'], 2) == sp.sympify(ref)
`,
};

/** Diagonals of a convex n-gon: C(n, 2) − n. */
export const diagonals: MathGenerator = {
  id: 'csmath.m08.diagonals',
  generate(p) {
    const n = p.int(6, 20);
    const r = binom(n, 2) - n;
    return {
      vars: { n: String(n) },
      spec: num(r, [{ id: 'sides', answer: String(binom(n, 2)), why: bi(`C(${n}, 2) считает все отрезки между вершинами, в том числе ${n} сторон. Стороны нужно вычесть.`, `C(${n}, 2) counts every segment between vertices, the ${n} sides included. The sides must be subtracted.`) }]),
      sympy: { params: { n }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    n = p['n']
    return n * (n - 3) // 2 == sp.sympify(ref)
`,
};

/** A committee of k out of n with a chair among its members. */
export const committeeChair: MathGenerator = {
  id: 'csmath.m08.committee-chair',
  generate(p) {
    const n = p.int(7, 14), k = p.int(3, 4);
    const r = binom(n, k) * k;
    return {
      vars: { n: String(n), k: String(k) },
      spec: num(r, [{ id: 'nochair', answer: String(binom(n, k)), why: bi(`Это число комитетов без председателя. В каждом комитете председателем может стать любой из ${k} членов, поэтому число умножается на ${k}.`, `This is the number of committees without a chair. Any of the ${k} members of a committee can be its chair, so the number is multiplied by ${k}.`) }, { id: 'ord', answer: String(arrangements(n, k)), why: bi('Так считают, когда у всех членов комитета разные должности. Здесь должность одна — председатель, остальные равны.', 'That is the count when every member has a different post. Here there is one post, the chair, and the others are equal.') }]),
      sympy: { params: { n, k }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.binomial(p['n'], p['k']) * p['k'] == sp.sympify(ref)
`,
};

/** Subsets of size k of an n-set that contain a given element: C(n − 1, k − 1). */
export const subsetsWith: MathGenerator = {
  id: 'csmath.m08.subsets-with',
  generate(p) {
    const n = p.int(7, 15), k = p.int(2, 5);
    const r = binom(n - 1, k - 1);
    return {
      vars: { n: String(n), k: String(k) },
      spec: num(r, [{ id: 'all', answer: String(binom(n, k)), why: bi('Это все подмножества размера k. Если элемент уже взят, остаётся выбрать k − 1 элементов из n − 1 остальных.', 'These are all subsets of size k. If the element is already taken, k − 1 elements remain to be chosen out of the other n − 1.') }]),
      sympy: { params: { n, k }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.binomial(p['n'] - 1, p['k'] - 1) == sp.sympify(ref)
`,
};

/** Binary strings of length n with exactly k ones. */
export const onesExactly: MathGenerator = {
  id: 'csmath.m08.ones-exactly',
  generate(p) {
    const n = p.int(6, 14), k = p.int(2, 5);
    const r = binom(n, k);
    return {
      vars: { n: String(n), k: String(k) },
      spec: num(r, [{ id: 'all', answer: String(2 ** n), why: bi(`2${sup(n)} — все строки длины ${n}. Нужны только те, где единицы стоят ровно на ${k} местах: выбрать эти места можно C(${n}, ${k}) способами.`, `2${sup(n)} is all strings of length ${n}. Only those with ones in exactly ${k} places are needed: these places can be chosen in C(${n}, ${k}) ways.`) }]),
      sympy: { params: { n, k }, ref: String(r) },
      difficulty: { steps: 1, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.binomial(p['n'], p['k']) == sp.sympify(ref)
`,
};

/** Round table: n people around a table, rotations equal: (n − 1)!. */
export const roundTable: MathGenerator = {
  id: 'csmath.m08.round-table',
  generate(p) {
    const n = p.int(4, 9);
    let f = 1; for (let i = 2; i < n; i++) f *= i;
    return {
      vars: { n: String(n) },
      spec: num(f, [{ id: 'line', answer: String(f * n), why: bi(`${n}! считает рассадки в ряд. За круглым столом поворот всех на одно место ничего не меняет, и каждая рассадка встречается ${n} ${pluralRu(n, ['раз', 'раза', 'раз'])}: разделите на ${n}.`, `${n}! counts seatings in a row. At a round table turning everyone one place does not change anything, and each seating appears ${n} times: divide by ${n}.`) }]),
      sympy: { params: { n }, ref: String(f) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.factorial(p['n'] - 1) == sp.sympify(ref)
`,
};

/** Numbers written with the digits of a multiset (repeated digits). */
export const digitWords: MathGenerator = {
  id: 'csmath.m08.digit-words',
  generate(p) {
    const reps = p.one([[2, 2, 1], [3, 2, 1], [2, 2, 2], [3, 1, 1], [4, 2, 1], [3, 3, 1], [2, 1, 1, 1]] as const);
    const digits = reps.flatMap((k, i) => Array.from({ length: k }, () => String(i + 1)));
    const f = (k: number) => { let r = 1; for (let i = 2; i <= k; i++) r *= i; return r; };
    const n = digits.length;
    const r = f(n) / (reps as readonly number[]).reduce((a: number, k: number) => a * f(k), 1);
    return {
      vars: { digits: digits.join(', '), n: String(n) },
      spec: num(r, [{ id: 'all', answer: String(f(n)), why: bi(`${n}! считает одинаковые цифры разными. Перестановка одинаковых цифр между собой даёт то же число, поэтому нужно разделить на факториал числа повторов каждой цифры.`, `${n}! treats equal digits as different. Permuting equal digits among themselves gives the same number, so divide by the factorial of each digit’s count.`) }]),
      sympy: { params: { reps: [...reps] }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    n = sum(p['reps'])
    r = sp.factorial(n)
    for k in p['reps']:
        r = r / sp.factorial(k)
    return r == sp.sympify(ref)
`,
};

/** Positive solutions of x1 + … + xk = n. */
export const positiveSolutions: MathGenerator = {
  id: 'csmath.m08.positive-solutions',
  generate(p) {
    const k = p.int(3, 4), n = k + p.int(3, 9);
    const r = binom(n - 1, k - 1);
    return {
      vars: { n: String(n), k: String(k), eq: ['x₁', 'x₂', 'x₃', 'x₄'].slice(0, k).join(' + ') },
      spec: num(r, [{ id: 'nonneg', answer: String(starsBars(n, k)), why: bi('Так считают решения, где переменная может быть нулём. Здесь каждая не меньше 1: положите в каждую по единице, останется n − k, и их раскладывают без ограничений.', 'That counts solutions where a variable may be zero. Here each is at least 1: put a one into each, n − k remain, and they are distributed without limits.') }]),
      sympy: { params: { n, k }, ref: String(r) },
      difficulty: { steps: 3, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.binomial(p['n'] - 1, p['k'] - 1) == sp.sympify(ref)
`,
};

/** A box of n pastries chosen from k kinds (multisets). */
export const pastries: MathGenerator = {
  id: 'csmath.m08.pastries',
  generate(p) {
    const n = p.int(4, 10), k = p.int(3, 6);
    const r = starsBars(n, k);
    return {
      vars: { n: String(n), k: String(k) },
      spec: num(r, [{ id: 'comb', answer: String(binom(k, Math.min(n, k))), why: bi('Пирожки одного вида можно брать несколько раз, поэтому это не выбор разных предметов. Это раскладка n одинаковых мест в коробке по k видам: шары и перегородки.', 'Pastries of one kind can be taken several times, so this is not a choice of different objects. It is putting n identical places of the box into k kinds: stars and bars.') }, { id: 'pow', answer: String(k ** n), why: bi('Порядок пирожков в коробке не важен, а kⁿ считает упорядоченные последовательности.', 'The order of pastries in the box does not matter, while kⁿ counts ordered sequences.') }]),
      sympy: { params: { n, k }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.binomial(p['n'] + p['k'] - 1, p['k'] - 1) == sp.sympify(ref)
`,
};

/** Numbers from 1 to N divisible by none of a, b, c (three sets, complement). */
export const noneOfThree: MathGenerator = {
  id: 'csmath.m08.none-of-three',
  generate(p) {
    const [a, b, c] = p.one([[2, 3, 5], [2, 3, 7], [2, 5, 7], [3, 5, 7]] as const);
    const N = p.int(100, 600);
    const f = (d: number) => Math.floor(N / d);
    const union = f(a) + f(b) + f(c) - f(a * b) - f(a * c) - f(b * c) + f(a * b * c);
    const r = N - union;
    return {
      vars: { a: String(a), b: String(b), c: String(c), N: String(N) },
      spec: num(r, [{ id: 'union', answer: String(union), why: bi('Это числа, которые делятся хотя бы на одно из трёх. Спрашивают об остальных: вычтите это число из N.', 'These are the numbers divisible by at least one of the three. The question is about the rest: subtract this number from N.') }, { id: 'notriple', answer: String(r - f(a * b * c)), why: bi('Числа, делящиеся на все три числа сразу, вычтены трижды и прибавлены трижды; их нужно ещё раз вычесть из объединения, то есть прибавить тройное пересечение к объединению.', 'The numbers divisible by all three were subtracted three times and added three times; the triple intersection must be added to the union once more.') }]),
      sympy: { params: { a, b, c, N }, ref: String(r) },
      difficulty: { steps: 4, magnitude: N },
    };
  },
  python: `
def verify(p, ref):
    N, a, b, c = p['N'], p['a'], p['b'], p['c']
    s = sum(1 for x in range(1, N + 1) if x % a and x % b and x % c)
    return s == sp.sympify(ref)
`,
};

/** Permutations of n with exactly one fixed point: n·D(n − 1). */
export const oneFixed: MathGenerator = {
  id: 'csmath.m08.one-fixed',
  generate(p) {
    const n = p.int(4, 10);
    const r = n * derangements(n - 1);
    return {
      vars: { n: String(n) },
      spec: num(r, [{ id: 'd', answer: String(derangements(n)), why: bi('Это перестановки, где на месте нет ни одного письма. Здесь на месте ровно одно: выберите его n способами, а остальные n − 1 писем разложите так, чтобы ни одно не попало на своё место.', 'These are the permutations with no letter in place. Here exactly one is in place: choose it in n ways, and put the other n − 1 letters so that none lands in its own place.') }]),
      sympy: { params: { n }, ref: String(r) },
      difficulty: { steps: 3, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return p['n'] * sp.subfactorial(p['n'] - 1) == sp.sympify(ref)
`,
};

/** The sum of row n of Pascal's triangle: 2^n. */
export const rowSum: MathGenerator = {
  id: 'csmath.m08.row-sum',
  generate(p) {
    const n = p.int(5, 14);
    const r = 2 ** n;
    return {
      vars: { n: String(n) },
      spec: num(r, [{ id: 'n1', answer: String(n + 1), why: bi(`Чисел в ряду ${n + 1}, но спрашивают об их сумме. Сумма считает все подмножества множества из ${n} элементов: 2${sup(n)}.`, `The row has ${n + 1} numbers, but the question is about their sum. The sum counts all subsets of a set of ${n} elements: 2${sup(n)}.`) }]),
      sympy: { params: { n }, ref: String(r) },
      difficulty: { steps: 1, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sum(sp.binomial(p['n'], k) for k in range(p['n'] + 1)) == sp.sympify(ref)
`,
};

/** Socks: k colours, how many to take blindly to get a pair of one colour. */
export const socks: MathGenerator = {
  id: 'csmath.m08.socks',
  generate(p) {
    const k = p.int(3, 12);
    return {
      vars: { k: String(k) },
      spec: num(k + 1, [{ id: 'k', answer: String(k), why: bi(`${k} носков могут оказаться все разных цветов. Только ${k + 1}-й носок обязательно совпадёт по цвету с одним из взятых.`, `${k} socks may all be of different colours. Only the ${k + 1}th sock must match one of those taken.`) }, { id: '2k', answer: String(2 * k), why: bi('Столько нужно, чтобы взять пару каждого цвета, а спрашивают об одной паре.', 'That many are needed for a pair of every colour, but the question is about one pair.') }]),
      sympy: { params: { k }, ref: String(k + 1) },
      difficulty: { steps: 1, magnitude: k },
    };
  },
  python: `
def verify(p, ref):
    return p['k'] + 1 == sp.sympify(ref)
`,
};

/** Codes of L digits with all digits different. */
export const distinctDigits: MathGenerator = {
  id: 'csmath.m08.distinct-digits',
  generate(p) {
    const L = p.int(2, 8);
    const r = arrangements(10, L);
    return {
      vars: { L: String(L) },
      spec: num(r, [{ id: 'pow', answer: String(10 ** L), why: bi(`10${sup(L)} разрешает повторять цифры. Без повторов первая цифра — любая из 10, вторая — любая из 9 оставшихся и так далее.`, `10${sup(L)} allows repeated digits. Without repeats the first digit is any of 10, the second any of the 9 remaining, and so on.`) }]),
      sympy: { params: { L }, ref: String(r) },
      difficulty: { steps: 1, magnitude: L },
    };
  },
  python: `
def verify(p, ref):
    return sp.ff(10, p['L']) == sp.sympify(ref)
`,
};

export const generators: MathGenerator[] = [outfits, pinLengths, medals, committee, coefficient, gridPaths, candies, candiesAtLeast, pigeonGuarantee, unionTwo, atLeastOnce, derange, subsets, handshakes, diagonals, committeeChair, subsetsWith, onesExactly, roundTable, digitWords, positiveSolutions, pastries, noneOfThree, oneFixed, rowSum, socks, distinctDigits];

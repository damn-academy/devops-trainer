// Problem generators of module 3 «Множества, отношения и функции». Each
// computes its reference in TypeScript and carries an independent Python
// check (tests/mathcheck-sympy.shared.ts runs it on 1000 seeds); the tests in
// tests/mathcheck-gen.test.ts check that the reference passes, the known
// mistakes fail and the variants stay equally hard. The first eleven feed the
// problems book, the rest feed only the module exam, so exam tasks never
// repeat a lesson task.

import { term, texTerm, type MathGenerator } from '../../../../engine/mathcheck/gen';
import type { Pick } from '../../../../engine/mathcheck/rng';
import { diagGuest, diagRoom, fnKind, relProps, type Pair } from '../logic';

// ── helpers ──

/** A random subset of lo..hi with the given size, sorted. */
function subset(p: Pick, lo: number, hi: number, size: number): number[] {
  const all = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(p.rng() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, size).sort((a, b) => a - b);
}

const tex = (xs: number[]) => (xs.length ? `\\{${xs.join(', ')}\\}` : '\\varnothing');
const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));
const setAns = (xs: number[]) => `{${xs.join(', ')}}`;

type SetOp = (A: Set<number>, B: Set<number>, C: Set<number>, U: Set<number>) => Set<number>;
const uni = (a: Set<number>, b: Set<number>) => new Set([...a, ...b]);
const inter = (a: Set<number>, b: Set<number>) => new Set([...a].filter((x) => b.has(x)));
const diff = (a: Set<number>, b: Set<number>) => new Set([...a].filter((x) => !b.has(x)));
const sorted = (s: Set<number>) => [...s].sort((a, b) => a - b);

const SET_PY = `
def ops(t, A, B, C, U):
    A, B, C, U = set(A), set(B), set(C), set(U)
    return [
        (A | B) - C, (A & B) | C, A - (B | C), (A - B) & C, A & (B | C),
        U - (A & B), U - (A | B), (U - A) | B, U - (A - B),
        (U - (A | B)) & C, (A - C) | (B & C), (U - A) & (B - C), (U - (A & C)) & B,
    ][t]
def verify(p, ref):
    return ops(p['t'], p['A'], p['B'], p['C'], p['U']) == {int(sp.sympify(x)) for x in ref}
`;

// ── 1. two operations on three sets ──

const TWO: { tex: string; f: SetOp; wrong?: { f: SetOp; why: [string, string] } }[] = [
  { tex: '(A \\cup B) \\setminus C', f: (A, B, C) => diff(uni(A, B), C), wrong: { f: (A, B, C) => uni(A, diff(B, C)), why: ['Скобки задают порядок: сначала объединение A ∪ B, и только потом из него убирается C. Ваш ответ — это A ∪ (B \\ C): из A ничего не убрано.', 'The brackets set the order: first the union A ∪ B, and only then C is removed from it. Your answer is A ∪ (B \\ C): nothing was removed from A.'] } },
  { tex: '(A \\cap B) \\cup C', f: (A, B, C) => uni(inter(A, B), C), wrong: { f: (A, B, C) => inter(A, uni(B, C)), why: ['Ваш ответ — это A ∩ (B ∪ C), то есть скобки стоят не там. В задаче сначала берётся пересечение A ∩ B, а к нему добавляется всё множество C.', 'This is A ∩ (B ∪ C): the brackets are in the wrong place. The task takes the intersection A ∩ B first and then adds the whole set C.'] } },
  { tex: 'A \\setminus (B \\cup C)', f: (A, B, C) => diff(A, uni(B, C)), wrong: { f: (A, B, C) => uni(diff(A, B), C), why: ['Из A нужно убрать всё, что лежит в B или в C. Ваш ответ — это (A \\ B) ∪ C: множество C добавлено, а не убрано.', 'Everything in B or in C must be removed from A. Your answer is (A \\ B) ∪ C: the set C was added, not removed.'] } },
  { tex: '(A \\setminus B) \\cap C', f: (A, B, C) => inter(diff(A, B), C), wrong: { f: (A, B) => diff(A, B), why: ['Вы нашли только A \\ B. Осталось пересечь его с C, то есть оставить из него те элементы, которые лежат в C.', 'This is only A \\ B. It still has to be intersected with C, keeping only the elements that lie in C.'] } },
  { tex: 'A \\cap (B \\cup C)', f: (A, B, C) => inter(A, uni(B, C)), wrong: { f: (A, B, C) => uni(inter(A, B), C), why: ['Ваш ответ — это (A ∩ B) ∪ C: в ответ попали элементы C, которых нет в A. Пересечение с A оставляет только элементы A.', 'This is (A ∩ B) ∪ C: elements of C that are not in A got into the answer. Intersecting with A keeps only elements of A.'] } },
];

export const setOps: MathGenerator = {
  id: 'csmath.m03.set-ops',
  generate(p) {
    for (;;) {
      const t = p.int(0, TWO.length - 1);
      const A = subset(p, 1, 12, p.int(4, 6)), B = subset(p, 1, 12, p.int(4, 6)), C = subset(p, 1, 12, p.int(3, 5));
      const S = (xs: number[]) => new Set(xs);
      const ref = sorted(TWO[t].f(S(A), S(B), S(C), S([])));
      if (ref.length < 2 || ref.length > 7) continue;
      const w = TWO[t].wrong ? sorted(TWO[t].wrong!.f(S(A), S(B), S(C), S([]))) : null;
      const mistakes = w && !sameSet(w, ref) ? [{ id: 'order', answer: setAns(w), why: { ru: TWO[t].wrong!.why[0], en: TWO[t].wrong!.why[1] } }] : [];
      return {
        vars: { A: `$A = ${tex(A)}$`, B: `$B = ${tex(B)}$`, C: `$C = ${tex(C)}$`, expr: `$${TWO[t].tex}$` },
        spec: { type: 'set', value: ref.map(String), mistakes, hints: [{ ru: 'Сначала вычислите то, что стоит в скобках, и запишите промежуточное множество отдельно.', en: 'First compute what is in the brackets and write the intermediate set down separately.' }] },
        sympy: { params: { t, A, B, C, U: [] }, ref: ref.map(String) },
        difficulty: { steps: 2, magnitude: 12 },
      };
    }
  },
  python: SET_PY,
};

// ── 2. complement in a universe of ten ──

const COMP: { tex: string; f: SetOp; wrong: { f: SetOp; why: [string, string] } }[] = [
  { tex: "(A \\cap B)'", f: (A, B, _C, U) => diff(U, inter(A, B)), wrong: { f: (A, B, _C, U) => inter(diff(U, A), diff(U, B)), why: ['Дополнение пересечения — это объединение дополнений: (A ∩ B)′ = A′ ∪ B′. Вы взяли пересечение дополнений и потеряли элементы, которые лежат только в одном из множеств.', 'The complement of an intersection is the union of the complements: (A ∩ B)′ = A′ ∪ B′. You took the intersection of the complements and lost the elements that lie in only one of the sets.'] } },
  { tex: "(A \\cup B)'", f: (A, B, _C, U) => diff(U, uni(A, B)), wrong: { f: (A, B, _C, U) => uni(diff(U, A), diff(U, B)), why: ['Дополнение объединения — это пересечение дополнений: (A ∪ B)′ = A′ ∩ B′. Вы взяли объединение дополнений, и в ответ попали элементы, которые лежат в одном из множеств.', 'The complement of a union is the intersection of the complements: (A ∪ B)′ = A′ ∩ B′. You took the union of the complements, and elements that lie in one of the sets got into the answer.'] } },
  { tex: "A' \\cup B", f: (A, B, _C, U) => uni(diff(U, A), B), wrong: { f: (A, B, _C, U) => diff(U, uni(A, B)), why: ['Штрих стоит только над A, поэтому дополнение берётся от A, а потом к нему добавляется B. Вы взяли дополнение всего объединения.', 'The prime is over A alone, so the complement is taken of A and then B is added. You took the complement of the whole union.'] } },
  { tex: "(A \\setminus B)'", f: (A, B, _C, U) => diff(U, diff(A, B)), wrong: { f: (A, B) => diff(B, A), why: ['Дополнение A \\ B — это всё, что лежит вне A или внутри B, то есть A′ ∪ B, а множество B \\ A составляет только его часть.', 'The complement of A \\ B is everything outside A or inside B, that is A′ ∪ B. The set B \\ A is only part of it.'] } },
];

export const complement: MathGenerator = {
  id: 'csmath.m03.complement',
  generate(p) {
    for (;;) {
      const k = p.int(0, COMP.length - 1);
      const t = 5 + k;
      const U = Array.from({ length: 10 }, (_, i) => i + 1);
      const A = subset(p, 1, 10, p.int(3, 5)), B = subset(p, 1, 10, p.int(3, 5));
      const S = (xs: number[]) => new Set(xs);
      const ref = sorted(COMP[k].f(S(A), S(B), S([]), S(U)));
      const w = sorted(COMP[k].wrong.f(S(A), S(B), S([]), S(U)));
      if (ref.length < 2 || ref.length > 8 || sameSet(w, ref)) continue;
      return {
        vars: { A: `$A = ${tex(A)}$`, B: `$B = ${tex(B)}$`, expr: `$${COMP[k].tex}$` },
        spec: { type: 'set', value: ref.map(String), mistakes: [{ id: 'demorgan', answer: setAns(w), why: { ru: COMP[k].wrong.why[0], en: COMP[k].wrong.why[1] } }] },
        sympy: { params: { t, A, B, C: [], U }, ref: ref.map(String) },
        difficulty: { steps: 2, magnitude: 10 },
      };
    }
  },
  python: SET_PY,
};

// ── 3. the number of subsets of a set written with repeats ──

export const powerSetSize: MathGenerator = {
  id: 'csmath.m03.power-set-size',
  generate(p) {
    const n = p.int(3, 6);
    const elems = subset(p, 1, 20, n);
    const rep = subset(p, 0, n - 1, p.int(1, 2)).map((i) => elems[i]);
    const listed = [...elems, ...rep].sort((a, b) => a - b);
    const ref = String(2 ** n);
    const mistakes = [
      { id: 'repeats', answer: String(2 ** listed.length), why: { ru: 'Повторы в записи множества не добавляют элементов: {2, 2} — то же множество, что {2}. Сначала сосчитайте различные элементы.', en: 'Repeats in the way a set is written add no elements: {2, 2} is the same set as {2}. Count the distinct elements first.' } },
      { id: 'twice', answer: String(2 * n), why: { ru: 'Каждый элемент либо входит в подмножество, либо нет, и эти выборы для разных элементов перемножаются, а не складываются: подмножеств 2 · 2 · … · 2, то есть 2ⁿ.', en: 'Each element is either in a subset or not, and these choices for different elements multiply rather than add: there are 2 · 2 · … · 2 = 2ⁿ subsets.' } },
    ].filter((m) => m.answer !== ref);
    return {
      vars: { A: `$A = \\{${listed.join(', ')}\\}$` },
      spec: { type: 'number', value: ref, exact: true, mistakes },
      sympy: { params: { listed }, ref },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.Integer(ref) == 2 ** len(set(p['listed']))
`,
  spread: 3,
};

// ── 4. pairs of a Cartesian product with a condition ──

const COND: { ru: string; en: string; tex: string; f: (x: number, y: number) => boolean }[] = [
  { ru: 'у которых $a < b$', en: 'with $a < b$', tex: 'a < b', f: (x, y) => x < y },
  { ru: 'у которых сумма $a + b$ чётна', en: 'whose sum $a + b$ is even', tex: 'a + b \\text{ even}', f: (x, y) => (x + y) % 2 === 0 },
  { ru: 'у которых $a$ делит $b$', en: 'where $a$ divides $b$', tex: 'a \\mid b', f: (x, y) => y % x === 0 },
  { ru: 'у которых $a = b$', en: 'with $a = b$', tex: 'a = b', f: (x, y) => x === y },
];

export const pairsCount: MathGenerator = {
  id: 'csmath.m03.pairs-count',
  generate(p) {
    for (;;) {
      const c = p.int(0, COND.length - 1);
      const A = subset(p, 1, 9, p.int(3, 4)), B = subset(p, 1, 9, p.int(3, 4));
      let k = 0;
      for (const x of A) for (const y of B) if (COND[c].f(x, y)) k++;
      const total = A.length * B.length;
      if (k < 1 || k === total) continue;
      return {
        vars: { A: `$A = ${tex(A)}$`, B: `$B = ${tex(B)}$`, cond: COND[c].ru, condEn: COND[c].en },
        spec: { type: 'number', value: String(k), exact: true, mistakes: [{ id: 'all', answer: String(total), why: { ru: 'Ваш ответ — число всех пар в A × B, а условие отбирает только часть из них: проверьте каждую пару.', en: 'This is the number of all pairs in A × B. The condition keeps only some of them: check each pair.' } }] },
        sympy: { params: { c, A, B }, ref: String(k) },
        difficulty: { steps: 2, magnitude: total },
      };
    }
  },
  python: `
def verify(p, ref):
    conds = [lambda x, y: x < y, lambda x, y: (x + y) % 2 == 0, lambda x, y: y % x == 0, lambda x, y: x == y]
    f = conds[p['c']]
    return sp.Integer(ref) == sum(1 for x in p['A'] for y in p['B'] if f(x, y))
`,
  spread: 2,
};

// ── 5. properties of a relation given by pairs ──

/** Random pairs on {0, …, n − 1}. */
function randomPairs(p: Pick, n: number, k: number): Pair[] {
  const all: Pair[] = [];
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) all.push([a, b]);
  const idx = subset(p, 0, all.length - 1, k);
  return idx.map((i) => all[i]);
}

const pairsTex = (ps: Pair[]) => `\\{${ps.map(([a, b]) => `(${a + 1}, ${b + 1})`).join(', ')}\\}`;
const bit = (b: boolean) => (b ? '1' : '0');

const REL_PY = `
def props(n, pairs):
    P = {(a, b) for a, b in pairs}
    r = all((a, a) in P for a in range(n))
    s = all((b, a) in P for a, b in P)
    an = all(not ((b, a) in P and a != b) for a, b in P)
    t = all((a, d) in P for a, b in P for c, d in P if b == c)
    return r, s, an, t
`;

export const relProps3: MathGenerator = {
  id: 'csmath.m03.rel-props',
  generate(p) {
    for (;;) {
      const n = 4;
      // Start from a structured relation and add noise, so all eight answers occur.
      const pairs = randomPairs(p, n, p.int(5, 9));
      if (p.rng() < 0.5) for (let a = 0; a < n; a++) if (!pairs.some(([x, y]) => x === a && y === a)) pairs.push([a, a]);
      const pr = relProps(n, pairs);
      const ref = [bit(pr.reflexive), bit(pr.symmetric), bit(pr.transitive)];
      const flat = pairs.flatMap(([a, b]) => [a, b]);
      const sortedPairs = [...pairs].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
      const allOnes = ref.join() === '1,1,1';
      return {
        vars: { R: `$R = ${pairsTex(sortedPairs)}$` },
        spec: {
          type: 'tuple',
          value: ref,
          mistakes: allOnes ? [] : [{ id: 'all', answer: '(1, 1, 1)', why: { ru: 'Свойство выполнено, только если оно верно для всех пар сразу. Найдите пару или тройку, которая его нарушает.', en: 'A property holds only if it is true for all pairs at once. Find the pair or triple that breaks it.' } }],
          hints: [{ ru: 'Для транзитивности перебирайте пары (a, b) и (b, c), у которых вторая координата первой пары совпадает с первой координатой второй.', en: 'For transitivity, go through pairs (a, b) and (b, c) where the second coordinate of the first pair equals the first coordinate of the second.' }],
        },
        sympy: { params: { n, flat }, ref },
        difficulty: { steps: 3, magnitude: pairs.length },
      };
    }
  },
  python: `${REL_PY}
def verify(p, ref):
    f = p['flat']
    r, s, an, t = props(p['n'], [(f[i], f[i + 1]) for i in range(0, len(f), 2)])
    return [int(x) for x in ref] == [int(r), int(s), int(t)]
`,
  spread: 3,
};

// ── 6. a class of «same remainder» ──

export const eqClass: MathGenerator = {
  id: 'csmath.m03.eq-class',
  generate(p) {
    const k = p.int(3, 5);
    const N = p.int(13, 20);
    const x = p.int(1, N);
    const ref = Array.from({ length: N }, (_, i) => i + 1).filter((y) => y % k === x % k);
    const noSelf = ref.filter((y) => y !== x);
    return {
      vars: { k: String(k), N: String(N), x: String(x) },
      spec: { type: 'set', value: ref.map(String), mistakes: noSelf.length ? [{ id: 'self', answer: setAns(noSelf), why: { ru: 'Отношение рефлексивно: число даёт тот же остаток, что и оно само, поэтому x лежит в своём классе.', en: 'The relation is reflexive: a number leaves the same remainder as itself, so x lies in its own class.' } }] : [] },
      sympy: { params: { k, N, x }, ref: ref.map(String) },
      difficulty: { steps: 2, magnitude: N },
    };
  },
  python: `
def verify(p, ref):
    k, N, x = p['k'], p['N'], p['x']
    return {int(r) for r in ref} == {y for y in range(1, N + 1) if y % k == x % k}
`,
  spread: 2,
};

// ── 7. the kind of a function given by a table ──

export const fnKindGen: MathGenerator = {
  id: 'csmath.m03.fn-kind',
  generate(p) {
    const m = p.int(3, 5);
    const f = Array.from({ length: 4 }, () => p.int(0, m - 1));
    // Nudge a third of the variants to a bijection, which pure chance rarely gives.
    if (m === 4 && p.rng() < 0.5) {
      const perm = subset(p, 0, 3, 4);
      for (let i = 0; i < 4; i++) f[i] = perm[(i + 1) % 4];
    }
    const k = fnKind(m, f.map((y) => [y]));
    const ref = [bit(k.injective), bit(k.surjective)];
    const swapped = [ref[1], ref[0]];
    return {
      vars: { table: f.map((y, i) => `$f(${i + 1}) = ${y + 1}$`).join(', '), m: String(m) },
      spec: { type: 'tuple', value: ref, mistakes: swapped.join() !== ref.join() ? [{ id: 'swap', answer: `(${swapped.join(', ')})`, why: { ru: 'Цифры в ответе переставлены: первая цифра отвечает за инъекцию (разные входы дают разные выходы), а вторая отвечает за сюръекцию (каждый элемент B получен).', en: 'The answer is swapped: the first digit is for injection (different inputs, different outputs), the second for surjection (every element of B is hit).' } }] : [] },
      sympy: { params: { m, f }, ref },
      difficulty: { steps: 2, magnitude: m },
    };
  },
  python: `
def verify(p, ref):
    m, f = p['m'], p['f']
    inj = len(set(f)) == len(f)
    surj = set(f) == set(range(m))
    return [int(x) for x in ref] == [int(inj), int(surj)]
`,
  spread: 2,
};

// ── 8. the inverse of a linear function ──

export const inverseLinear: MathGenerator = {
  id: 'csmath.m03.inverse-linear',
  generate(p) {
    const a = p.intNot(-6, 6, [-1, 0, 1]);
    const b = p.intNot(-9, 9, [0]);
    const ref = `(x${term(-b, '')})/${a < 0 ? `(${a})` : a}`;
    return {
      vars: { f: `$f(x) = ${texTerm(a, 'x', true)}${texTerm(b, '')}$` },
      spec: {
        type: 'expr',
        value: ref,
        vars: { x: { min: -10, max: 10 } },
        mistakes: [
          { id: 'order', answer: `x/${a < 0 ? `(${a})` : a}${term(-b, '')}`, why: { ru: 'Обратная функция отменяет действия f в обратном порядке: f сначала умножает на a, потом прибавляет b, значит, f⁻¹ сначала вычитает b, потом делит на a.', en: 'The inverse undoes the steps of f in reverse order: f first multiplies by a, then adds b, so f⁻¹ first subtracts b, then divides by a.' } },
          { id: 'reciprocal', answer: `1/(${a}*x${term(b, '')})`, why: { ru: 'Запись f⁻¹ здесь означает обратную функцию, а не дробь 1/f(x). Проверьте: f⁻¹(f(x)) должно давать x.', en: 'The notation f⁻¹ here means the inverse function, not the fraction 1/f(x). Check: f⁻¹(f(x)) must give x.' } },
        ],
      },
      sympy: { params: { a, b }, ref },
      difficulty: { steps: 2, magnitude: Math.max(Math.abs(a), Math.abs(b)) },
    };
  },
  python: `
def verify(p, ref):
    x = sp.Symbol('x')
    g = sp.sympify(ref, locals={'x': x})
    return sp.simplify(p['a'] * g + p['b'] - x) == 0
`,
  spread: 5,
};

// ── 9. a composition g ∘ f ──

export const composeGen: MathGenerator = {
  id: 'csmath.m03.compose',
  generate(p) {
    const a = p.intNot(-5, 5, [0, 1]);
    const b = p.intNot(-6, 6, [0]);
    const c = p.intNot(-6, 6, [0]);
    const ref = `(${a}*x${term(b, '')})^2${term(c, '')}`;
    return {
      vars: { f: `$f(x) = ${texTerm(a, 'x', true)}${texTerm(b, '')}$`, g: `$g(x) = x^2${texTerm(c, '')}$` },
      spec: {
        type: 'expr',
        value: ref,
        vars: { x: { min: -5, max: 5 } },
        mistakes: [{ id: 'order', answer: `${a}*(x^2${term(c, '')})${term(b, '')}`, why: { ru: 'Это f(g(x)), то есть f ∘ g. Запись g ∘ f читается справа налево: сначала применяется f, а g получает её результат.', en: 'This is f(g(x)), that is f ∘ g. The notation g ∘ f reads from right to left: f is applied first, and g gets its result.' } }],
      },
      sympy: { params: { a, b, c }, ref },
      difficulty: { steps: 2, magnitude: Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) },
    };
  },
  python: `
def verify(p, ref):
    x = sp.Symbol('x')
    return sp.simplify(sp.sympify(ref, locals={'x': x}) - ((p['a'] * x + p['b']) ** 2 + p['c'])) == 0
`,
  spread: 6,
};

// ── 10. the number of a cell in the walk along the diagonals ──

export const pairRoom: MathGenerator = {
  id: 'csmath.m03.pair-room',
  generate(p) {
    const b = p.int(2, 6);
    const s = p.int(2, 6);
    const ref = String(diagRoom(b, s));
    const d = b + s - 1;
    return {
      vars: { b: String(b), s: String(s) },
      spec: { type: 'number', value: ref, exact: true, mistakes: [{ id: 'start', answer: String((d * (d + 1)) / 2), why: { ru: 'Ваш ответ — число клеток на всех диагоналях до нужной. Осталось пройти по самой диагонали до клетки: на ней клетка (b, s) стоит на месте b + 1.', en: 'This is the number of cells on all the diagonals before the one you need. You still have to walk along that diagonal to the cell: on it, the cell (b, s) is in place b + 1.' } }].filter((m) => m.answer !== ref) },
      sympy: { params: { b, s }, ref },
      difficulty: { steps: 3, magnitude: d },
    };
  },
  python: `
def verify(p, ref):
    b, s = p['b'], p['s']
    room = 0
    for d in range(0, 20):
        for bb in range(0, d + 1):
            room += 1
            if bb == b and d - bb + 1 == s:
                return sp.Integer(ref) == room
    return False
`,
};

// ── 11. the anti-diagonal of a 6 × 6 list ──

export const diagFlip: MathGenerator = {
  id: 'csmath.m03.diag-flip',
  generate(p) {
    const n = 6;
    const rows = Array.from({ length: n }, () => Array.from({ length: n }, () => String(p.int(0, 1))).join(''));
    const ref = rows.map((r, k) => (r[k] === '1' ? '0' : '1'));
    const diag = rows.map((r, k) => r[k]);
    return {
      vars: { rows: rows.map((r, i) => `строка ${i + 1}: \`${r}…\``).join('  \n'), rowsEn: rows.map((r, i) => `row ${i + 1}: \`${r}…\``).join('  \n') },
      spec: { type: 'sequence', value: ref, mistakes: [{ id: 'diag', answer: diag.join(', '), why: { ru: 'Вы выписали саму диагональ, а её цифры нужно перевернуть: только тогда новая строка разойдётся со строкой k в разряде k.', en: 'This is the diagonal itself. Its digits must be turned over: only then does the new string differ from row k in place k.' } }] },
      sympy: { params: { rows: rows.map((r) => r.split('').map(Number)) }, ref },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    rows = p['rows']
    return [int(x) for x in ref] == [1 - rows[k][k] for k in range(len(rows))]
`,
};

// ── exam generators ──

export const examRelPairs: MathGenerator = {
  id: 'csmath.m03.exam-rel-pairs',
  generate(p) {
    const n = 5;
    const pairs = randomPairs(p, n, p.int(6, 10));
    if (p.rng() < 0.5) for (let a = 0; a < n; a++) if (!pairs.some(([x, y]) => x === a && y === a)) pairs.push([a, a]);
    if (p.rng() < 0.4) for (const [a, b] of [...pairs]) if (!pairs.some(([x, y]) => x === b && y === a)) pairs.push([b, a]);
    const pr = relProps(n, pairs);
    const ref = [bit(pr.reflexive), bit(pr.symmetric), bit(pr.antisymmetric), bit(pr.transitive)];
    const sortedPairs = [...pairs].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    return {
      vars: { R: `$R = ${pairsTex(sortedPairs)}$` },
      spec: { type: 'tuple', value: ref, mistakes: ref.join() === '1,1,1,1' ? [] : [{ id: 'all', answer: '(1, 1, 1, 1)', why: { ru: 'Хотя бы одно свойство нарушено какой-то парой.', en: 'At least one property is broken by some pair.' } }] },
      sympy: { params: { n, flat: pairs.flatMap(([a, b]) => [a, b]) }, ref },
      difficulty: { steps: 4, magnitude: pairs.length },
    };
  },
  python: `${REL_PY}
def verify(p, ref):
    f = p['flat']
    return [int(x) for x in ref] == [int(v) for v in props(p['n'], [(f[i], f[i + 1]) for i in range(0, len(f), 2)])]
`,
  spread: 5,
};

const RULES: { ru: string; en: string; f: (a: number, b: number, k: number) => boolean }[] = [
  { ru: '$a - b$ делится на {k}', en: '$a - b$ is divisible by {k}', f: (a, b, k) => (a - b) % k === 0 },
  { ru: '$a$ делит $b$', en: '$a$ divides $b$', f: (a, b) => b % a === 0 },
  { ru: '$a < b$', en: '$a < b$', f: (a, b) => a < b },
  { ru: '$|a - b| \\le {k}$', en: '$|a - b| \\le {k}$', f: (a, b, k) => Math.abs(a - b) <= k },
  { ru: '$a + b$ делится на {k}', en: '$a + b$ is divisible by {k}', f: (a, b, k) => (a + b) % k === 0 },
  { ru: '$a \\le b + {k}$', en: '$a \\le b + {k}$', f: (a, b, k) => a <= b + k },
];

export const examRelRule: MathGenerator = {
  id: 'csmath.m03.exam-rel-rule',
  generate(p) {
    const r = p.int(0, RULES.length - 1);
    const k = p.int(1, 3) + (r === 0 || r === 4 ? 1 : 0);
    const pairs: Pair[] = [];
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (RULES[r].f(a, b, k)) pairs.push([a - 1, b - 1]);
    const pr = relProps(6, pairs);
    const ref = [bit(pr.reflexive), bit(pr.symmetric), bit(pr.antisymmetric), bit(pr.transitive)];
    const fill = (s: string) => s.replace('{k}', String(k));
    return {
      vars: { rule: fill(RULES[r].ru), ruleEn: fill(RULES[r].en) },
      spec: { type: 'tuple', value: ref, mistakes: ref.join() === '1,1,1,1' ? [] : [{ id: 'all', answer: '(1, 1, 1, 1)', why: { ru: 'Хотя бы одно свойство нарушено какой-то парой чисел от 1 до 6.', en: 'At least one property is broken by some pair of numbers from 1 to 6.' } }] },
      sympy: { params: { r, k }, ref },
      difficulty: { steps: 4, magnitude: k + 2 },
    };
  },
  python: `${REL_PY}
def verify(p, ref):
    r, k = p['r'], p['k']
    rules = [lambda a, b: (a - b) % k == 0, lambda a, b: b % a == 0, lambda a, b: a < b,
             lambda a, b: abs(a - b) <= k, lambda a, b: (a + b) % k == 0, lambda a, b: a <= b + k]
    pairs = [(a - 1, b - 1) for a in range(1, 7) for b in range(1, 7) if rules[r](a, b)]
    return [int(x) for x in ref] == [int(v) for v in props(6, pairs)]
`,
  spread: 3,
};

const THREE: { tex: string; f: SetOp }[] = [
  { tex: "(A \\cup B)' \\cap C", f: (A, B, C, U) => inter(diff(U, uni(A, B)), C) },
  { tex: '(A \\setminus C) \\cup (B \\cap C)', f: (A, B, C) => uni(diff(A, C), inter(B, C)) },
  { tex: "A' \\cap (B \\setminus C)", f: (A, B, C, U) => inter(diff(U, A), diff(B, C)) },
  { tex: "(A \\cap C)' \\cap B", f: (A, B, C, U) => inter(diff(U, inter(A, C)), B) },
];

export const examSetThree: MathGenerator = {
  id: 'csmath.m03.exam-set-three',
  generate(p) {
    for (;;) {
      const k = p.int(0, THREE.length - 1);
      const U = Array.from({ length: 12 }, (_, i) => i + 1);
      const A = subset(p, 1, 12, p.int(4, 6)), B = subset(p, 1, 12, p.int(4, 6)), C = subset(p, 1, 12, p.int(4, 6));
      const S = (xs: number[]) => new Set(xs);
      const ref = sorted(THREE[k].f(S(A), S(B), S(C), S(U)));
      if (ref.length < 2 || ref.length > 7) continue;
      return {
        vars: { A: `$A = ${tex(A)}$`, B: `$B = ${tex(B)}$`, C: `$C = ${tex(C)}$`, expr: `$${THREE[k].tex}$` },
        spec: { type: 'set', value: ref.map(String) },
        sympy: { params: { t: 9 + k, A, B, C, U }, ref: ref.map(String) },
        difficulty: { steps: 3, magnitude: 12 },
      };
    }
  },
  python: SET_PY,
};

export const examCard: MathGenerator = {
  id: 'csmath.m03.exam-card',
  generate(p) {
    const a = p.int(2, 4), b = p.int(2, 4);
    const A = subset(p, 1, 9, a);
    const B = subset(p, 1, 9, b).map((x) => String.fromCharCode(96 + x));
    const ref = String(2 ** a * b);
    const mistakes = [
      { id: 'sum', answer: String(2 ** a + b), why: { ru: 'Число пар декартова произведения равно произведению чисел элементов, а не их сумме.', en: 'The number of pairs of a Cartesian product is the product of the numbers of elements, not their sum.' } },
      { id: 'noPower', answer: String(a * b), why: { ru: 'Ваш ответ — число элементов A × B, а первым множителем здесь служит множество подмножеств A, в котором 2ⁿ элементов, где n = |A|.', en: 'This is the number of elements of A × B. The first factor here is the power set of A, which has 2ⁿ elements, where n = |A|.' } },
      { id: 'allPower', answer: String(2 ** (a * b)), why: { ru: 'Ваш ответ — число подмножеств A × B, а в задаче множество подмножеств берётся только от A.', en: 'This is the number of subsets of A × B. In the task the power set is taken of A alone.' } },
    ].filter((m, i, arr) => m.answer !== ref && arr.findIndex((x) => x.answer === m.answer) === i);
    return {
      vars: { A: `$A = ${tex(A)}$`, B: `$B = \\{${B.join(', ')}\\}$` },
      spec: { type: 'number', value: ref, exact: true, mistakes },
      sympy: { params: { a, b }, ref },
      difficulty: { steps: 2, magnitude: a + b },
    };
  },
  python: `
def verify(p, ref):
    return sp.Integer(ref) == 2 ** p['a'] * p['b']
`,
  spread: 2,
};

export const examPairBack: MathGenerator = {
  id: 'csmath.m03.exam-pair-back',
  generate(p) {
    const room = p.int(11, 45);
    const g = diagGuest(room);
    const ref = [String(g.bus), String(g.seat)];
    const d = g.bus + g.seat - 1;
    return {
      vars: { n: String(room) },
      spec: { type: 'tuple', value: ref, mistakes: g.bus !== g.seat ? [{ id: 'swap', answer: `(${g.seat}, ${g.bus})`, why: { ru: 'Координаты перепутаны: на каждой диагонали обход идёт от клетки с автобусом 0 к клеткам с большим номером автобуса.', en: 'The coordinates are swapped: along each diagonal the walk goes from the cell with bus 0 towards larger bus numbers.' } }] : [] },
      sympy: { params: { room }, ref },
      difficulty: { steps: 3, magnitude: d },
    };
  },
  python: `
def verify(p, ref):
    n = 0
    for d in range(0, 30):
        for b in range(0, d + 1):
            n += 1
            if n == p['room']:
                return [int(x) for x in ref] == [b, d - b + 1]
    return False
`,
  spread: 3,
};

export const examDiag: MathGenerator = {
  id: 'csmath.m03.exam-diag',
  generate(p) {
    const n = 8;
    const rows = Array.from({ length: n }, () => Array.from({ length: n }, () => String(p.int(0, 1))).join(''));
    const ref = rows.map((r, k) => (r[k] === '1' ? '0' : '1'));
    return {
      vars: { rows: rows.map((r, i) => `строка ${i + 1}: \`${r}…\``).join('  \n'), rowsEn: rows.map((r, i) => `row ${i + 1}: \`${r}…\``).join('  \n') },
      spec: { type: 'sequence', value: ref, mistakes: [{ id: 'diag', answer: rows.map((r, k) => r[k]).join(', '), why: { ru: 'Вы выписали диагональ, не перевернув её цифры.', en: 'This is the diagonal without turning it over.' } }] },
      sympy: { params: { rows: rows.map((r) => r.split('').map(Number)) }, ref },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    rows = p['rows']
    return [int(x) for x in ref] == [1 - rows[k][k] for k in range(len(rows))]
`,
};

export const examShortlex: MathGenerator = {
  id: 'csmath.m03.exam-shortlex',
  generate(p) {
    const len = p.int(2, 5);
    const bits = Array.from({ length: len }, () => p.int(0, 1));
    const w = bits.map((b) => (b ? 'b' : 'a')).join('');
    const val = bits.reduce((s, b) => s * 2 + b, 0);
    const ref = String(2 ** len + val);
    return {
      vars: { w: `\`${w}\`` },
      spec: { type: 'number', value: ref, exact: true, mistakes: [{ id: 'within', answer: String(val + 1), why: { ru: 'Ваш ответ — номер строки среди строк той же длины, а перед ними в нумерации стоят все более короткие строки, включая пустую.', en: 'This is the string’s number among strings of the same length. All shorter strings, the empty one included, come before them in the numbering.' } }] },
      sympy: { params: { bits }, ref },
      difficulty: { steps: 3, magnitude: len },
    };
  },
  python: `
def verify(p, ref):
    from itertools import product
    target = ''.join('b' if x else 'a' for x in p['bits'])
    n = 0
    for L in range(0, len(target) + 1):
        for w in product('ab', repeat=L):
            n += 1
            if ''.join(w) == target:
                return sp.Integer(ref) == n
    return False
`,
  spread: 3,
};

/** Generators of the problems book. */
export const BOOK = { setOps, complement, powerSetSize, pairsCount, relProps3, eqClass, fnKindGen, inverseLinear, composeGen, pairRoom, diagFlip };
/** Generators of the exam only. */
export const EXAM_GEN = { examRelPairs, examRelRule, examSetThree, examCard, examPairBack, examDiag, examShortlex };

export const generators: MathGenerator[] = [...Object.values(BOOK), ...Object.values(EXAM_GEN)];

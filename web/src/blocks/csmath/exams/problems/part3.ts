// Generators of the part 3 exam (csmath.exam.part3). Each task joins skills
// of two or three modules of part 3: closed walks in a complete graph found
// through a recurrence (recurrences and graphs), the ways to split players
// into pairs (counting and matchings), the comparisons of merge sort on all
// edges of a complete graph before Kruskal's algorithm (counting, divide and
// conquer, spanning trees), the cables of a cube network (counting and the
// handshake lemma) and, beyond the lessons, the spanning trees of a complete
// graph counted through the Prüfer code.

import { bi, pluralRu } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import { mergeWorst } from '../../m09/logic';

const steps = (k: number) => `${k} ${pluralRu(k, ['шаг', 'шага', 'шагов'])}`;
const bits = (k: number) => `${k} ${pluralRu(k, ['бит', 'бита', 'битов'])}`;

/** Closed walks of length k from one vertex of the complete graph on m vertices (critical). */
export function closedWalks(m: number, k: number): number {
  // a(k) = (m − 1)^(k − 1) − a(k − 1): a walk that returns at step k was anywhere but A at step k − 1.
  // a(0) = 1: the empty walk stays at A.
  let a = 1;
  for (let i = 1; i <= k; i++) a = (m - 1) ** (i - 1) - a;
  return a;
}

export const walks: MathGenerator = {
  id: 'csmath.exam.part3.walks',
  generate(p) {
    const m = p.one([3, 4, 5]), k = p.int(6, 12);
    const r = closedWalks(m, k);
    return {
      vars: { m: String(m), k: String(k), kRu: steps(k), kEn: `${k} steps` },
      spec: {
        type: 'number', value: String(r), exact: true,
        mistakes: [{ id: 'all', answer: String((m - 1) ** k), why: bi('Это все маршруты такой длины из A, а нужны только те, что заканчиваются в A.', 'These are all walks of this length from A, and only those that end at A are needed.') }],
      },
      sympy: { params: { m, k }, ref: String(r) },
      difficulty: { steps: 4, magnitude: 5 },
    };
  },
  python: `
def verify(p, ref):
    m, k = p['m'], p['k']
    A = sp.ones(m, m) - sp.eye(m)
    return (A ** k)[0, 0] == int(ref)
`,
};

/** (2n − 1)·(2n − 3)·…·1: the ways to split 2n players into pairs (critical). */
export function pairings(players: number): number {
  let r = 1;
  for (let x = players - 1; x > 1; x -= 2) r *= x;
  return r;
}

export const pairs: MathGenerator = {
  id: 'csmath.exam.part3.pairs',
  generate(p) {
    const N = 2 * p.int(3, 10);
    const r = pairings(N);
    let ordered = 1;
    for (let x = 2; x <= N; x++) ordered *= x;
    ordered /= 2 ** (N / 2);
    return {
      vars: { N: String(N) },
      spec: {
        type: 'number', value: String(r), exact: true,
        mistakes: [{ id: 'order', answer: String(ordered), why: bi('Здесь пары посчитаны в определённом порядке: первая пара, вторая и так далее. Порядок пар не важен, поэтому ответ нужно ещё разделить на число их перестановок.', 'Here the pairs are counted in a fixed order: the first pair, the second and so on. The order of the pairs does not matter, so the answer must still be divided by the number of their orders.') }],
      },
      sympy: { params: { N }, ref: String(r) },
      difficulty: { steps: 3, magnitude: 5 },
    };
  },
  python: `
def verify(p, ref):
    N = p['N']
    return sp.factorial(N) / (2 ** (N // 2) * sp.factorial(N // 2)) == int(ref)
`,
};

/** Worst-case comparisons of merge sort on all C(n, 2) edges of a complete graph. */
export const kruskalSort: MathGenerator = {
  id: 'csmath.exam.part3.kruskal-sort',
  generate(p) {
    const n = p.int(8, 40);
    const E = (n * (n - 1)) / 2;
    const r = mergeWorst(E);
    return {
      vars: { n: String(n) },
      spec: {
        type: 'number', value: String(r), exact: true,
        mistakes: [{ id: 'vertices', answer: String(mergeWorst(n)), why: bi('Сортируют рёбра, а не вершины: в полном графе их C(n, 2).', 'The edges are sorted, not the vertices: a complete graph has C(n, 2) of them.') }],
      },
      sympy: { params: { n }, ref: String(r) },
      difficulty: { steps: 4, magnitude: 4 },
    };
  },
  python: `
def verify(p, ref):
    from functools import lru_cache
    @lru_cache(None)
    def W(x):
        return 0 if x <= 1 else W(x // 2) + W(x - x // 2) + x - 1
    return W(sp.binomial(p['n'], 2)) == int(ref)
`,
};

/** Edges of the k-dimensional cube: 2^k vertices of degree k, so k·2^(k − 1) edges. */
export const cube: MathGenerator = {
  id: 'csmath.exam.part3.cube',
  generate(p) {
    const k = p.int(4, 12);
    const r = k * 2 ** (k - 1);
    return {
      vars: { N: String(2 ** k), kRu: bits(k), kEn: `${k} bits` },
      spec: {
        type: 'number', value: String(r), exact: true,
        mistakes: [{ id: 'twice', answer: String(k * 2 ** k), why: bi('Сумма степеней считает каждый кабель дважды, с обоих концов, поэтому её нужно разделить на 2.', 'The sum of the degrees counts every cable twice, from both ends, so it must be divided by 2.') }],
      },
      sympy: { params: { k }, ref: String(r) },
      difficulty: { steps: 3, magnitude: 4 },
    };
  },
  python: `
def verify(p, ref):
    k = p['k']
    return sum(1 for u in range(2 ** k) for i in range(k) if u < u ^ (1 << i)) == int(ref)
`,
};

/** Beyond the lessons: spanning trees of the complete graph on n numbered vertices, n to the power n − 2. */
export const cayley: MathGenerator = {
  id: 'csmath.exam.part3.cayley',
  generate(p) {
    const n = p.int(4, 10);
    const r = n ** (n - 2);
    return {
      vars: { n: String(n), n2: String(n - 2) },
      spec: {
        type: 'number', value: String(r), exact: true,
        mistakes: [{ id: 'paths', answer: String(factorial(n) / 2), why: bi('Это число путей через все вершины, а остовное дерево не обязано быть путём: у него могут быть развилки.', 'This is the number of paths through all vertices, and a spanning tree need not be a path: it may branch.') }],
      },
      sympy: { params: { n }, ref: String(r) },
      difficulty: { steps: 3, magnitude: 5 },
    };
  },
  python: `
def verify(p, ref):
    n = p['n']
    L = sp.Matrix(n, n, lambda i, j: n - 1 if i == j else -1)
    return L[1:, 1:].det() == int(ref)
`,
};

function factorial(n: number): number {
  let r = 1;
  for (let x = 2; x <= n; x++) r *= x;
  return r;
}

export const generators: MathGenerator[] = [walks, pairs, kruskalSort, cube, cayley];

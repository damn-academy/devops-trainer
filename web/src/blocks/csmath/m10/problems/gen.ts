// Problem generators of module 10 (lesson tasks and the problems book
// csmath.m10.problems). Each computes its reference in TypeScript and
// carries an independent check in Python: tests/mathcheck-gen.test.ts runs
// every generator on 1000 seeds and tests/mathcheck-sympy.shared.ts recomputes
// the references. Every generator stays inside its own lesson: a variant
// never needs a concept of a later lesson.

import { bi, pluralRu, type Bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import type { Pick } from '../../../../engine/mathcheck/rng';
import type { MathSpec } from '../../../../engine/mathcheck/spec';
import { kahnLayers, kruskal, type Edge } from '../logic';

type Mistake = { id: string; answer: string; why: Bi };

/** A number answer with the mistakes that differ from the right answer. */
function num(value: number, mistakes: Mistake[]): MathSpec {
  const v = String(value);
  return { type: 'number', value: v, exact: true, mistakes: mistakes.filter((m) => m.answer !== v) };
}

const L = (i: number) => String.fromCharCode(65 + i);

/** A random simple graph on n vertices with m edges. */
export function randomGraph(p: Pick, n: number, m: number): Edge[] {
  const all: Edge[] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) all.push([i, j]);
  for (let k = all.length - 1; k > 0; k--) { const r = p.int(0, k); [all[k], all[r]] = [all[r], all[k]]; }
  return all.slice(0, m).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** Edges from a list of degrees (lesson 10.1): half the sum. */
export const edgesFromDegrees: MathGenerator = {
  id: 'csmath.m10.edges-from-degrees',
  generate(p) {
    const n = p.int(6, 8), m = p.int(n, n + 4);
    const g = randomGraph(p, n, m);
    const d = Array(n).fill(0);
    for (const [u, v] of g) { d[u]++; d[v]++; }
    const sum = d.reduce((a, b) => a + b, 0);
    return {
      vars: { n: String(n), degs: d.join(', ') },
      spec: num(m, [{ id: 'sum', answer: String(sum), why: bi(`${sum} — сумма степеней. Каждое ребро учтено в ней дважды, у обоих концов, поэтому рёбер ${sum} / 2 = ${m}.`, `${sum} is the sum of degrees. Every edge is counted in it twice, at both ends, so there are ${sum} / 2 = ${m} edges.`) }]),
      sympy: { params: { degs: d }, ref: String(m) },
      difficulty: { steps: 2, magnitude: m },
    };
  },
  python: `
def verify(p, ref):
    return sum(p['degs']) == 2 * sp.sympify(ref)
`,
};

/** Handshakes at a meeting where everyone shook hands with exactly d others (lesson 10.1). */
export const regularEdges: MathGenerator = {
  id: 'csmath.m10.regular-edges',
  generate(p) {
    let n = p.int(7, 15), d = p.int(3, 6);
    if ((n * d) % 2) n += 1;
    return {
      vars: { n: String(n), d: String(d) },
      spec: num((n * d) / 2, [{ id: 'twice', answer: String(n * d), why: bi(`${n}·${d} = ${n * d} считает каждое рукопожатие дважды: его считает каждый из двух участников. Рукопожатий ${n * d} / 2 = ${(n * d) / 2}.`, `${n}·${d} = ${n * d} counts every handshake twice: each of the two people counts it. There are ${n * d} / 2 = ${(n * d) / 2} handshakes.`) }]),
      sympy: { params: { n, d }, ref: String((n * d) / 2) },
      difficulty: { steps: 2, magnitude: n * d },
    };
  },
  python: `
def verify(p, ref):
    return p['n'] * p['d'] == 2 * sp.sympify(ref)
`,
};

/** The fewest components of a graph with n vertices and e edges (lesson 10.2): each edge lowers the count by at most one. */
export const fewestParts: MathGenerator = {
  id: 'csmath.m10.fewest-parts',
  generate(p) {
    const n = p.int(12, 30), e = p.int(4, n - 4);
    return {
      vars: { n: String(n), e: String(e), en: pluralRu(e, ['ребро', 'ребра', 'рёбер']) },
      spec: num(n - e, [{ id: 'one', answer: '1', why: bi(`Чтобы граф с ${n} вершинами стал связным, нужно хотя бы ${n - 1} рёбер: каждое ребро сливает не больше двух частей. С ${e} рёбрами частей останется не меньше ${n} − ${e} = ${n - e}.`, `A graph with ${n} vertices needs at least ${n - 1} edges to be connected: each edge merges at most two parts. With ${e} edges at least ${n} − ${e} = ${n - e} parts remain.`) }]),
      sympy: { params: { n, e }, ref: String(n - e) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return p['n'] - p['e'] == sp.sympify(ref)
`,
};

/** The fewest new edges that give an Euler cycle (lesson 10.3): half the number of odd vertices. */
export const eulerFix: MathGenerator = {
  id: 'csmath.m10.euler-fix',
  generate(p) {
    const n = p.int(7, 9);
    let odd = 0, d: number[] = [];
    do {
      d = Array.from({ length: n }, () => p.int(2, 7));
      odd = d.filter((x) => x % 2).length;
    } while (odd < 4 || odd % 2);
    return {
      vars: { degs: d.join(', ') },
      spec: num(odd / 2, [{ id: 'odd', answer: String(odd), why: bi(`Нечётных вершин ${odd}, но одно новое ребро исправляет сразу две: оно прибавляет по единице обоим концам. Достаточно соединять нечётные вершины парами: ${odd} / 2 = ${odd / 2}.`, `There are ${odd} odd vertices, but one new edge fixes two of them at once: it adds one to both ends. It is enough to join the odd vertices in pairs: ${odd} / 2 = ${odd / 2}.`) }]),
      sympy: { params: { degs: d }, ref: String(odd / 2) },
      difficulty: { steps: 2, magnitude: odd },
    };
  },
  python: `
def verify(p, ref):
    return sum(1 for x in p['degs'] if x % 2) == 2 * sp.sympify(ref)
`,
};

/** Edges of a forest with n vertices and k trees (lesson 10.4). */
export const forestEdges: MathGenerator = {
  id: 'csmath.m10.forest-edges',
  generate(p) {
    const n = p.int(20, 60), k = p.int(2, 6);
    return {
      vars: { n: String(n), k: String(k), kn: pluralRu(k, ['дерева', 'деревьев', 'деревьев']) },
      spec: num(n - k, [{ id: 'one', answer: String(n - 1), why: bi(`${n - 1} — число рёбер одного дерева с ${n} вершинами. Здесь деревьев ${k}, и у дерева с nᵢ вершинами nᵢ − 1 ребро; сумма даёт ${n} − ${k} = ${n - k}.`, `${n - 1} is the number of edges of one tree with ${n} vertices. Here there are ${k} trees, and a tree with nᵢ vertices has nᵢ − 1 edges; the sum gives ${n} − ${k} = ${n - k}.`) }]),
      sympy: { params: { n, k }, ref: String(n - k) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return p['n'] - p['k'] == sp.sympify(ref)
`,
};

/** The weight of a minimum spanning tree of a small weighted graph (lesson 10.4). */
export function mstVariant(p: Pick, n: number, m: number): { edges: Edge[]; w: number[]; total: number; naive: number } {
  for (;;) {
    const edges = randomGraph(p, n, m);
    const w = edges.map(() => p.int(2, 9));
    const r = kruskal(n, edges, w);
    if (r.taken.length !== n - 1) continue;
    const naive = [...w].sort((a, b) => a - b).slice(0, n - 1).reduce((a, b) => a + b, 0);
    if (naive === r.total) continue;
    return { edges, w, total: r.total, naive };
  }
}

export const mstWeight: MathGenerator = {
  id: 'csmath.m10.mst-weight',
  generate(p) {
    const v = mstVariant(p, 5, 7);
    const list = v.edges.map(([a, b], i) => `${L(a)}–${L(b)}: ${v.w[i]}`).join(', ');
    return {
      vars: { list },
      spec: num(v.total, [{ id: 'naive', answer: String(v.naive), why: bi('Четыре самых дешёвых ребра замыкают цикл и не соединяют все вершины. Алгоритм Краскала пропускает ребро, если его концы уже соединены.', 'The four cheapest edges close a cycle and do not join all vertices. Kruskal’s algorithm skips an edge whose ends are already joined.') }]),
      sympy: { params: { edges: v.edges, w: v.w }, ref: String(v.total) },
      difficulty: { steps: 4, magnitude: v.total },
    };
  },
  python: `
import itertools
def verify(p, ref):
    E, w = p['edges'], p['w']
    best = None
    for pick in itertools.combinations(range(len(E)), 4):
        par = list(range(5))
        def f(x):
            while par[x] != x:
                x = par[x]
            return x
        ok = True
        for i in pick:
            a, b = f(E[i][0]), f(E[i][1])
            if a == b:
                ok = False
                break
            par[a] = b
        if ok:
            s = sum(w[i] for i in pick)
            best = s if best is None else min(best, s)
    return best == sp.sympify(ref)
`,
};

/** The chromatic number of a wheel: a cycle of n vertices and a centre joined to all (lesson 10.5). */
export const wheelColors: MathGenerator = {
  id: 'csmath.m10.wheel-colors',
  generate(p) {
    const n = p.int(4, 11);
    const r = n % 2 ? 4 : 3;
    return {
      vars: { n: String(n) },
      spec: num(r, [{ id: 'cycle', answer: String(r - 1), why: bi(`${r - 1} цвета хватает самому циклу, но центр соединён со всеми вершинами цикла, поэтому ему нужен свой, ещё один цвет.`, `${r - 1} colours suffice for the cycle itself, but the centre is joined to every vertex of the cycle, so it needs one more colour of its own.`) }]),
      sympy: { params: { n }, ref: String(r) },
      difficulty: { steps: 2, magnitude: 1 },
    };
  },
  python: `
def verify(p, ref):
    return sp.sympify(ref) == (4 if p['n'] % 2 else 3)
`,
};

/** Edges of a complete bipartite graph K_{a,b} (lesson 10.5). */
export const bipartiteEdges: MathGenerator = {
  id: 'csmath.m10.bipartite-edges',
  generate(p) {
    const a = p.int(4, 12), b = p.int(4, 12);
    return {
      vars: { a: String(a), b: String(b) },
      spec: num(a * b, [{ id: 'all', answer: String(((a + b) * (a + b - 1)) / 2), why: bi('Так считают пары любых двух вершин. Внутри одной доли рёбер нет, поэтому рёбер столько, сколько пар «вершина слева, вершина справа»: a·b.', 'This counts pairs of any two vertices. There are no edges inside a side, so there are as many edges as pairs “left vertex, right vertex”: a·b.') }]),
      sympy: { params: { a, b }, ref: String(a * b) },
      difficulty: { steps: 1, magnitude: a * b },
    };
  },
  python: `
def verify(p, ref):
    return p['a'] * p['b'] == sp.sympify(ref)
`,
};

/** Hall's condition: the largest matching when k applicants want only the same s jobs (lesson 10.6). */
export const hallBound: MathGenerator = {
  id: 'csmath.m10.hall-bound',
  generate(p) {
    const n = p.int(6, 12), k = p.int(3, n - 2), s = p.int(1, k - 1);
    return {
      vars: { n: String(n), k: String(k), s: String(s), sn: pluralRu(s, ['вакансию', 'вакансии', 'вакансий']), kn: pluralRu(k, ['кандидат', 'кандидата', 'кандидатов']) },
      spec: num(n - k + s, [{ id: 'n', answer: String(n), why: bi(`Условие Холла нарушено: ${k} кандидатов претендуют всего на ${s} мест, и ${k - s} из них останутся без работы. Остальные ${n - k} кандидатов годятся куда угодно, поэтому работу получат ${n - k} + ${s} = ${n - k + s}.`, `Hall’s condition fails: ${k} applicants want only ${s} places, and ${k - s} of them stay without a job. The other ${n - k} applicants fit anywhere, so ${n - k} + ${s} = ${n - k + s} get a job.`) }]),
      sympy: { params: { n, k, s }, ref: String(n - k + s) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return p['n'] - p['k'] + p['s'] == sp.sympify(ref)
`,
};

/** The most edges of a planar graph: 3V − 6, or 2V − 4 without triangles (lesson 10.7). */
export const planarMax: MathGenerator = {
  id: 'csmath.m10.planar-max',
  generate(p) {
    const V = p.int(8, 40);
    const tri = p.one([true, false]);
    const r = tri ? 3 * V - 6 : 2 * V - 4;
    return {
      vars: { V: String(V), cond: tri ? '' : ' без треугольников', condEn: tri ? '' : ' without triangles' },
      spec: num(r, tri
        ? [{ id: 'two', answer: String(2 * V - 4), why: bi('2V − 4 — граница для графов без треугольников. Здесь треугольники разрешены, и грани могут быть треугольными: E ≤ 3V − 6.', '2V − 4 is the bound for graphs without triangles. Here triangles are allowed, and the faces may be triangles: E ≤ 3V − 6.') }]
        : [{ id: 'three', answer: String(3 * V - 6), why: bi('3V − 6 верно для любого планарного графа, но без треугольников каждая грань окружена хотя бы четырьмя рёбрами, и граница сильнее: E ≤ 2V − 4.', '3V − 6 holds for every planar graph, but without triangles each face is bounded by at least four edges, and the bound is stronger: E ≤ 2V − 4.') }]),
      sympy: { params: { V, tri: tri ? 1 : 0 }, ref: String(r) },
      difficulty: { steps: 2, magnitude: V },
    };
  },
  python: `
def verify(p, ref):
    return sp.sympify(ref) == (3 * p['V'] - 6 if p['tri'] else 2 * p['V'] - 4)
`,
};

/** Faces of a connected planar drawing from Euler's formula (lesson 10.7). */
export const faces: MathGenerator = {
  id: 'csmath.m10.faces',
  generate(p) {
    const V = p.int(6, 20), E = p.int(V, 3 * V - 6);
    return {
      vars: { V: String(V), E: String(E) },
      spec: num(E - V + 2, [{ id: 'outer', answer: String(E - V + 1), why: bi('Внешняя бесконечная область — тоже грань. С ней F = 2 − V + E.', 'The outer unbounded region is a face too. With it F = 2 − V + E.') }]),
      sympy: { params: { V, E }, ref: String(E - V + 2) },
      difficulty: { steps: 1, magnitude: E },
    };
  },
  python: `
def verify(p, ref):
    return p['V'] - p['E'] + sp.sympify(ref) == 2
`,
};

/** A random DAG on n named tasks, with a hidden order and the edges listed in random order. */
export function dagVariant(p: Pick, n: number, m: number): { nodes: string[]; edges: [string, string][]; idx: Edge[]; order: number[] } {
  for (;;) {
    const perm = Array.from({ length: n }, (_, i) => i);
    for (let k = n - 1; k > 0; k--) { const r = p.int(0, k); [perm[k], perm[r]] = [perm[r], perm[k]]; }
    const pairs: Edge[] = [];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) pairs.push([perm[a], perm[b]]);
    for (let k = pairs.length - 1; k > 0; k--) { const r = p.int(0, k); [pairs[k], pairs[r]] = [pairs[r], pairs[k]]; }
    const idx = pairs.slice(0, m);
    const k = kahnLayers(n, idx);
    if (k.layers.length < 3) continue;
    const nodes = Array.from({ length: n }, (_, i) => L(i));
    return { nodes, edges: idx.map(([a, b]) => [L(a), L(b)]), idx, order: k.layers.flat() };
  }
}

export const topoSmall: MathGenerator = {
  id: 'csmath.m10.topo-small',
  generate(p) {
    const v = dagVariant(p, 6, 8);
    const list = v.edges.map(([a, b]) => `${a} → ${b}`).join(', ');
    const alpha = v.nodes.join(', ');
    const spec: MathSpec = { type: 'topo-order', nodes: v.nodes, edges: v.edges };
    if (!isOrder(v.idx, v.nodes.map((_, i) => i))) spec.mistakes = [{ id: 'abc', answer: alpha, why: bi('Алфавитный порядок не связан с рёбрами: какое-то ребро в нём идёт назад.', 'Alphabetical order has nothing to do with the edges: some edge goes backwards in it.') }];
    return {
      vars: { list },
      spec,
      sympy: { params: { edges: v.idx }, ref: v.order.map(L).join(', ') },
      difficulty: { steps: 6, magnitude: 6 },
    };
  },
  python: `
def verify(p, ref):
    seq = [s.strip() for s in ref.split(',')]
    pos = {c: i for i, c in enumerate(seq)}
    return len(seq) == 6 and len(pos) == 6 and all(pos[chr(65 + a)] < pos[chr(65 + b)] for a, b in p['edges'])
`,
};

function isOrder(edges: Edge[], order: number[]): boolean {
  const at = new Map(order.map((v, k) => [v, k]));
  return edges.every(([a, b]) => at.get(a)! < at.get(b)!);
}

/** Walks of length 2 from u to v read off the adjacency matrix (lesson 10.9). */
export const walks2: MathGenerator = {
  id: 'csmath.m10.walks2',
  generate(p) {
    for (;;) {
      const g = randomGraph(p, 5, p.int(6, 8));
      const a = Array.from({ length: 5 }, () => Array(5).fill(0));
      for (const [x, y] of g) { a[x][y] = 1; a[y][x] = 1; }
      const u = p.int(0, 4), v = p.intNot(0, 4, [u]);
      const r = a[u].reduce((s, x, k) => s + x * a[k][v], 0);
      if (r < 1) continue;
      const rows = a.map((row, i) => `${L(i)}: ${row.join(' ')}`).join('; ');
      return {
        vars: { rows, u: L(u), v: L(v) },
        spec: num(r, [{ id: 'edge', answer: String(a[u][v]), why: bi('Это клетка самой матрицы: она говорит, есть ли ребро, то есть маршрут из одного шага. Маршрутов из двух шагов столько, сколько общих соседей у двух вершин.', 'This is the cell of the matrix itself: it says whether there is an edge, a walk of one step. There are as many walks of two steps as the two vertices have common neighbours.') }]),
        sympy: { params: { a, u, v }, ref: String(r) },
        difficulty: { steps: 2, magnitude: 5 },
      };
    }
  },
  python: `
def verify(p, ref):
    A = sp.Matrix(p['a'])
    return (A * A)[p['u'], p['v']] == sp.sympify(ref)
`,
};

export const generators: MathGenerator[] = [edgesFromDegrees, regularEdges, fewestParts, eulerFix, forestEdges, mstWeight, wheelColors, bipartiteEdges, hallBound, planarMax, faces, topoSmall, walks2];

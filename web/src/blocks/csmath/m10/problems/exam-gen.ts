// Exam generators of module 10: a topological order of a bigger task graph,
// checked by its edges (critical), the weight of a minimum spanning tree of
// six villages, and the fewest new edges that make a graph with given
// degrees walkable in one closed round. Each has an independent Python
// check, as the lesson generators do.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import type { MathSpec } from '../../../../engine/mathcheck/spec';
import { dagVariant, mstVariant } from './gen';

const L = (i: number) => String.fromCharCode(65 + i);

export const examTopo: MathGenerator = {
  id: 'csmath.m10.exam-topo',
  generate(p) {
    const v = dagVariant(p, 8, 12);
    const spec: MathSpec = { type: 'topo-order', nodes: v.nodes, edges: v.edges };
    return {
      vars: { list: v.edges.map(([a, b]) => `${a} → ${b}`).join(', ') },
      spec,
      sympy: { params: { edges: v.idx }, ref: v.order.map(L).join(', ') },
      difficulty: { steps: 8, magnitude: 8 },
    };
  },
  python: `
def verify(p, ref):
    seq = [s.strip() for s in ref.split(',')]
    pos = {c: i for i, c in enumerate(seq)}
    return len(seq) == 8 and len(pos) == 8 and all(pos[chr(65 + a)] < pos[chr(65 + b)] for a, b in p['edges'])
`,
};

export const examMst: MathGenerator = {
  id: 'csmath.m10.exam-mst',
  generate(p) {
    const v = mstVariant(p, 6, 9);
    return {
      vars: { list: v.edges.map(([a, b], i) => `${L(a)}–${L(b)}: ${v.w[i]}`).join(', ') },
      spec: { type: 'number', value: String(v.total), exact: true, mistakes: [{ id: 'naive', answer: String(v.naive), why: bi('Пять самых дешёвых рёбер замыкают цикл и оставляют какую-то деревню без связи. Ребро, концы которого уже соединены, нужно пропускать.', 'The five cheapest edges close a cycle and leave some village unconnected. An edge whose ends are already joined must be skipped.') }] },
      sympy: { params: { edges: v.edges, w: v.w }, ref: String(v.total) },
      difficulty: { steps: 5, magnitude: v.total },
    };
  },
  python: `
import itertools
def verify(p, ref):
    E, w = p['edges'], p['w']
    best = None
    for pick in itertools.combinations(range(len(E)), 5):
        par = list(range(6))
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

export const examEuler: MathGenerator = {
  id: 'csmath.m10.exam-euler',
  generate(p) {
    const n = p.int(10, 12);
    let d: number[] = [], odd = 0;
    do {
      d = Array.from({ length: n }, () => p.int(2, 9));
      odd = d.filter((x) => x % 2).length;
    } while (odd < 4 || odd > 8 || odd % 2);
    return {
      vars: { degs: d.join(', ') },
      spec: { type: 'number', value: String(odd / 2), exact: true, mistakes: [{ id: 'odd', answer: String(odd), why: bi('Одно новое ребро делает чётными сразу две нечётные вершины, поэтому рёбер нужно вдвое меньше, чем нечётных вершин.', 'One new edge makes two odd vertices even at once, so half as many edges as odd vertices are needed.') }] },
      sympy: { params: { degs: d }, ref: String(odd / 2) },
      difficulty: { steps: 2, magnitude: odd },
    };
  },
  python: `
def verify(p, ref):
    return sum(1 for x in p['degs'] if x % 2) == 2 * sp.sympify(ref)
`,
};

export const generators: MathGenerator[] = [examTopo, examMst, examEuler];

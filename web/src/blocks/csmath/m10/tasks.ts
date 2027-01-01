// Code tasks of module 10: the lab «Графы в коде» (csmath.m10.lab-graphs) in
// a beginner and an experienced version. The learner keeps a graph as
// adjacency lists and writes `is_bipartite`, which splits the vertices into
// two sides by a breadth-first search, and `topo_order`, Kahn's algorithm,
// which returns an order of the vertices or None when the graph has a cycle.
// The check runs both on fixed and on hidden random graphs; an order is
// checked by the edges, not compared with one reference order.

import { bi } from '../../../core/i18n';
import type { TestSpec } from '../../../engine/code/types';
import type { CsTask } from '../shared';

const BIP_REF = 'def is_bipartite(n, edges):\n    adj = [[] for _ in range(n)]\n    for a, b in edges:\n        adj[a].append(b)\n        adj[b].append(a)\n    side = [-1] * n\n    for s in range(n):\n        if side[s] != -1:\n            continue\n        side[s] = 0\n        queue = [s]\n        while queue:\n            u = queue.pop(0)\n            for v in adj[u]:\n                if side[v] == -1:\n                    side[v] = 1 - side[u]\n                    queue.append(v)\n                elif side[v] == side[u]:\n                    return False\n    return True\n';
const TOPO_REF = 'def topo_order(n, edges):\n    indeg = [0] * n\n    out = [[] for _ in range(n)]\n    for a, b in edges:\n        out[a].append(b)\n        indeg[b] += 1\n    queue = [v for v in range(n) if indeg[v] == 0]\n    order = []\n    while queue:\n        u = queue.pop(0)\n        order.append(u)\n        for v in out[u]:\n            indeg[v] -= 1\n            if indeg[v] == 0:\n                queue.append(v)\n    return order if len(order) == n else None\n';

/** Random undirected graphs: n up to 9, each pair joined with probability 0.3. */
const GRAPH_GEN = 'def gen(rng, i):\n    n = rng.randint(1, 9)\n    edges = [[a, b] for a in range(n) for b in range(a + 1, n) if rng.random() < 0.3]\n    return [n, edges]\n';
/** Random directed graphs: half of them acyclic by construction, the rest with random arrows that often close a cycle. */
const DIGRAPH_GEN = 'def gen(rng, i):\n    n = rng.randint(1, 9)\n    perm = list(range(n))\n    rng.shuffle(perm)\n    if i % 2 == 0:\n        edges = [[perm[a], perm[b]] for a in range(n) for b in range(a + 1, n) if rng.random() < 0.35]\n    else:\n        edges = [[a, b] for a in range(n) for b in range(n) if a != b and rng.random() < 0.15]\n    return [n, edges]\n';
/** An order passes if every vertex appears once and every edge points forward; None is right only for a graph with a cycle. */
const TOPO_CHECK = "def check(args, got, expect):\n    n, edges = args\n    if expect is None:\n        return True if got is None else 'the graph has a cycle, so the answer is None, got ' + repr(got)\n    if not isinstance(got, list):\n        return 'expected a list of vertices, got ' + repr(got)\n    if sorted(got) != list(range(n)):\n        return 'every vertex 0..n-1 must appear once, got ' + repr(got)\n    pos = {v: k for k, v in enumerate(got)}\n    for a, b in edges:\n        if pos[a] > pos[b]:\n            return 'the edge ' + str(a) + ' -> ' + str(b) + ' points backwards in ' + repr(got)\n    return True\n";

const LAB_TESTS: TestSpec[] = [
  {
    kind: 'values', id: 'bipartite-examples', fn: 'is_bipartite', cases: [
      { args: [4, [[0, 1], [1, 2], [2, 3], [3, 0]]], expect: true },
      { args: [3, [[0, 1], [1, 2], [2, 0]]], expect: false },
      { args: [5, [[0, 1], [2, 3], [3, 4], [4, 2]]], expect: false },
      { args: [6, [[0, 3], [1, 4], [2, 5]]], expect: true, hidden: true },
    ],
  },
  { kind: 'property', id: 'bipartite-random', fn: 'is_bipartite', ref: BIP_REF, gen: GRAPH_GEN, count: 150, shrink: false, edge: [[1, []], [5, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]], [6, [[3, 4], [4, 5], [5, 3]]]] },
  {
    kind: 'values', id: 'topo-examples', fn: 'topo_order', compare: { checker: TOPO_CHECK }, cases: [
      { args: [3, [[0, 1], [1, 2]]], expect: [0, 1, 2] },
      { args: [4, [[3, 0], [0, 1], [3, 2], [2, 1]]], expect: [3, 0, 2, 1] },
      { args: [3, [[0, 1], [1, 2], [2, 0]]], expect: null },
      { args: [5, []], expect: [0, 1, 2, 3, 4], hidden: true },
    ],
  },
  { kind: 'property', id: 'topo-random', fn: 'topo_order', ref: TOPO_REF, gen: DIGRAPH_GEN, count: 150, shrink: false, compare: { checker: TOPO_CHECK }, edge: [[1, []], [4, [[1, 0], [2, 1], [3, 2]]], [4, [[0, 1], [1, 2], [2, 3], [3, 1]]]] },
];

const LAB_PROMPT = bi(
  'Граф с вершинами 0, 1, …, n − 1 задан списком рёбер. Напишите две функции. `is_bipartite(n, edges)` получает неориентированный граф и возвращает True, если его вершины можно разделить на две доли так, чтобы каждое ребро шло между долями, и False иначе. `topo_order(n, edges)` получает ориентированный граф, где ребро [a, b] — стрелка из a в b, и возвращает список вершин в топологическом порядке, а если в графе есть цикл, возвращает None. Сначала соберите из рёбер списки смежности: для каждой вершины — список её соседей. Проверка запускает функции на примерах и на скрытых случайных графах; порядок проверяется по рёбрам, поэтому годится любой правильный.',
  'A graph with vertices 0, 1, …, n − 1 is given as a list of edges. Write two functions. `is_bipartite(n, edges)` takes an undirected graph and returns True if its vertices can be split into two sides so that every edge goes between the sides, and False otherwise. `topo_order(n, edges)` takes a directed graph, where the edge [a, b] is an arrow from a to b, and returns the list of vertices in a topological order, or None if the graph has a cycle. First build adjacency lists from the edges: for every vertex, the list of its neighbours. The check runs the functions on examples and on hidden random graphs; an order is checked by the edges, so any correct one will do.',
);

const BIP_DEQUE = 'from collections import deque\n\n\ndef is_bipartite(n, edges):\n    adj = [[] for _ in range(n)]\n    for a, b in edges:\n        adj[a].append(b)\n        adj[b].append(a)\n    side = [None] * n\n    for start in range(n):\n        if side[start] is not None:\n            continue\n        side[start] = 0\n        queue = deque([start])\n        while queue:\n            u = queue.popleft()\n            for v in adj[u]:\n                if side[v] is None:\n                    side[v] = 1 - side[u]\n                    queue.append(v)\n                elif side[v] == side[u]:\n                    return False\n    return True\n';
const TOPO_DEQUE = 'def topo_order(n, edges):\n    out = [[] for _ in range(n)]\n    indeg = [0] * n\n    for a, b in edges:\n        out[a].append(b)\n        indeg[b] += 1\n    ready = deque(v for v in range(n) if indeg[v] == 0)\n    order = []\n    while ready:\n        u = ready.popleft()\n        order.append(u)\n        for v in out[u]:\n            indeg[v] -= 1\n            if indeg[v] == 0:\n                ready.append(v)\n    if len(order) < n:\n        return None\n    return order\n';

const LAB_PASS = [
  `${BIP_DEQUE}\n\n${TOPO_DEQUE}`,
  // A depth-first colouring and a depth-first topological sort with three colours of state.
  'import sys\nsys.setrecursionlimit(10000)\n\n\ndef is_bipartite(n, edges):\n    adj = [[] for _ in range(n)]\n    for a, b in edges:\n        adj[a].append(b)\n        adj[b].append(a)\n    color = {}\n    def go(u, c):\n        color[u] = c\n        for v in adj[u]:\n            if v not in color:\n                if not go(v, 1 - c):\n                    return False\n            elif color[v] == c:\n                return False\n        return True\n    return all(go(s, 0) for s in range(n) if s not in color)\n\n\ndef topo_order(n, edges):\n    out = [[] for _ in range(n)]\n    for a, b in edges:\n        out[a].append(b)\n    state = [0] * n\n    order = []\n    def visit(u):\n        state[u] = 1\n        for v in out[u]:\n            if state[v] == 1:\n                return False\n            if state[v] == 0 and not visit(v):\n                return False\n        state[u] = 2\n        order.append(u)\n        return True\n    for s in range(n):\n        if state[s] == 0 and not visit(s):\n            return None\n    return order[::-1]\n',
];

const LAB_FAIL = [
  // Checks only the component of vertex 0.
  LAB_PASS[0].replace('    for start in range(n):\n        if side[start] is not None:\n            continue\n        side[start] = 0\n        queue = deque([start])', '    for start in range(min(n, 1)):\n        side[start] = 0\n        queue = deque([start])'),
  // «No triangle, so bipartite»: wrong on a cycle of five.
  `from collections import deque\n\n\ndef is_bipartite(n, edges):\n    s = set(map(tuple, edges)) | set((b, a) for a, b in edges)\n    for a in range(n):\n        for b in range(n):\n            for c in range(n):\n                if (a, b) in s and (b, c) in s and (c, a) in s:\n                    return False\n    return True\n\n\n${TOPO_DEQUE}`,
  // Returns the vertices by number, ignoring the arrows.
  `${BIP_DEQUE}\n\ndef topo_order(n, edges):\n    return list(range(n))\n`,
  // Returns the partial order instead of None when a cycle stops the sort.
  LAB_PASS[0].replace('    if len(order) < n:\n        return None\n    return order\n', '    return order\n'),
];

export const LAB_GRAPHS_BEGINNER: CsTask = {
  id: 'csmath.m10.lab-graphs-b',
  title: bi('Графы в коде', 'Graphs in code'),
  prompt: LAB_PROMPT,
  starter: {
    ru: 'from collections import deque\n\n\ndef is_bipartite(n, edges):\n    adj = [[] for _ in range(n)]\n    for a, b in edges:\n        adj[a].append(b)\n        adj[b].append(a)\n    side = [None] * n  # 0 или 1 — доля вершины\n    for start in range(n):\n        if side[start] is not None:\n            continue\n        side[start] = 0\n        queue = deque([start])\n        while queue:\n            u = queue.popleft()\n            for v in adj[u]:\n                # сосед без доли получает противоположную долю;\n                # сосед из той же доли значит, что граф не двудольный\n                ...\n    return True\n\n\ndef topo_order(n, edges):\n    out = [[] for _ in range(n)]\n    indeg = [0] * n  # сколько стрелок входит в вершину\n    for a, b in edges:\n        out[a].append(b)\n        indeg[b] += 1\n    ready = deque(v for v in range(n) if indeg[v] == 0)\n    order = []\n    while ready:\n        u = ready.popleft()\n        order.append(u)\n        # сотрите стрелки из u; вершина, в которую больше ничего не входит, готова\n        ...\n    # если в порядок попали не все вершины, в графе есть цикл\n    ...\n',
    en: 'from collections import deque\n\n\ndef is_bipartite(n, edges):\n    adj = [[] for _ in range(n)]\n    for a, b in edges:\n        adj[a].append(b)\n        adj[b].append(a)\n    side = [None] * n  # 0 or 1, the side of a vertex\n    for start in range(n):\n        if side[start] is not None:\n            continue\n        side[start] = 0\n        queue = deque([start])\n        while queue:\n            u = queue.popleft()\n            for v in adj[u]:\n                # a neighbour without a side gets the opposite side;\n                # a neighbour on the same side means the graph is not bipartite\n                ...\n    return True\n\n\ndef topo_order(n, edges):\n    out = [[] for _ in range(n)]\n    indeg = [0] * n  # how many arrows enter a vertex\n    for a, b in edges:\n        out[a].append(b)\n        indeg[b] += 1\n    ready = deque(v for v in range(n) if indeg[v] == 0)\n    order = []\n    while ready:\n        u = ready.popleft()\n        order.append(u)\n        # erase the arrows from u; a vertex nothing enters any more is ready\n        ...\n    # if not every vertex got into the order, the graph has a cycle\n    ...\n',
  },
  tests: LAB_TESTS,
  pass: LAB_PASS,
  fail: LAB_FAIL,
};

export const LAB_GRAPHS_EXPERIENCED: CsTask = {
  ...LAB_GRAPHS_BEGINNER,
  id: 'csmath.m10.lab-graphs-x',
  starter: 'def is_bipartite(n, edges):\n    pass\n\n\ndef topo_order(n, edges):\n    pass\n',
};

export const M10_TASKS: CsTask[] = [LAB_GRAPHS_BEGINNER, LAB_GRAPHS_EXPERIENCED];

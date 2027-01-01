// Code tasks of module 12 «Графы и поиск»: the editors of lessons 12.1–12.5,
// the tram lab, the module exam and the placement check. A graph is a
// dictionary of adjacency lists, as lesson 12.1 introduces: a vertex maps to
// the list of its neighbours, or, in a weighted graph, to a list of
// [neighbour, minutes] pairs. Path answers are judged by a checker, because
// several shortest paths may exist: the path must exist in the graph, run
// from start to goal and be as short as the reference's.

import { bi } from '../../../core/i18n';
import type { Section } from '../../../core/types';
import { editorProps, type CsTask } from '../shared';
import type { GraphSearchProps } from './models/graphsearch';

/** An editor with the graph search panel under it. */
export function searched(id: string, t: CsTask, props: GraphSearchProps, step: Section['step'] = 'practice'): Section {
  return { id, kind: 'widget', step, widget: 'code', props: { ...editorProps(t), panels: ['csintro.graph'], panelProps: props } };
}

// ── generators and references (Python) ──

/** A random undirected graph on 2–10 vertices named A, B, …; edges in alphabetical order of neighbours. */
const GEN_GRAPH = `
def _graph(rng, lo=2, hi=10, p=0.3):
    n = rng.randint(lo, hi)
    names = [chr(65 + k) for k in range(n)]
    g = {v: [] for v in names}
    for a in range(n):
        for b in range(a + 1, n):
            if rng.random() < p:
                g[names[a]].append(names[b])
                g[names[b]].append(names[a])
    return g, names
`;

const GEN_WGRAPH = `
def _wgraph(rng, lo=2, hi=10, p=0.35):
    n = rng.randint(lo, hi)
    names = [chr(65 + k) for k in range(n)]
    g = {v: [] for v in names}
    for a in range(n):
        for b in range(a + 1, n):
            if rng.random() < p:
                w = rng.randint(1, 9)
                g[names[a]].append([names[b], w])
                g[names[b]].append([names[a], w])
    return g, names
`;

const BFS_REF = 'from collections import deque\n\n\ndef bfs_path(graph, start, goal):\n    prev = {start: None}\n    q = deque([start])\n    while q:\n        v = q.popleft()\n        if v == goal:\n            path = []\n            while v is not None:\n                path.append(v)\n                v = prev[v]\n            return path[::-1]\n        for u in graph[v]:\n            if u not in prev:\n                prev[u] = v\n                q.append(u)\n    return None\n';

const PATH_CHECK = 'def check(args, got, expected):\n    g, s, t = args[0], args[1], args[2]\n    if expected is None:\n        return got is None\n    if not isinstance(got, list) or not got or got[0] != s or got[-1] != t:\n        return False\n    for a, b in zip(got, got[1:]):\n        if b not in [x[0] if isinstance(x, list) else x for x in g[a]]:\n            return False\n    return len(got) == len(expected)\n';

const STOPS = '\n\ntram = {\n    "Station": ["Market", "Post"],\n    "Market": ["Station", "Theatre", "Hall"],\n    "Post": ["Station", "Hall", "Bridge"],\n    "Theatre": ["Market", "Park"],\n    "Hall": ["Market", "Post", "Park", "Museum"],\n    "Bridge": ["Post", "Museum"],\n    "Park": ["Theatre", "Hall"],\n    "Museum": ["Hall", "Bridge"],\n}\n';

// ── 12.1 ──

const ADJ_REF = 'def adjacency(edges):\n    graph = {}\n    for a, b in edges:\n        graph.setdefault(a, []).append(b)\n        graph.setdefault(b, []).append(a)\n    return graph\n';

export const ADJACENCY: CsTask = {
  id: 'csintro-m12-adjacency',
  title: bi('Список смежности из списка перегонов', 'An adjacency list from a list of stretches'),
  prompt: bi(
    'Трамвайная служба хранит сеть как список перегонов: каждый перегон задан парой названий остановок, и по нему можно ехать в обе стороны. Напишите функцию `adjacency(edges)`, которая строит список смежности: словарь, где каждой остановке соответствует список её соседей в том порядке, в каком перегоны встречаются в `edges`. Остановка, у которой нет перегонов, в словарь не попадает.',
    'The tram service keeps the network as a list of stretches: each stretch is a pair of stop names, and it can be travelled both ways. Write a function `adjacency(edges)` that builds an adjacency list: a dictionary in which every stop maps to the list of its neighbours, in the order the stretches occur in `edges`. A stop with no stretches does not get into the dictionary.'),
  starter: {
    ru: 'def adjacency(edges):\n    graph = {}\n    for a, b in edges:\n        # a встретилась впервые:\n        # заведите ей список\n        if a not in graph:\n            graph[a] = []\n        graph[a].append(b)\n        # обратно: добавьте a\n        # в соседи b\n        ...\n    return graph\n\n\nprint(adjacency([\n    ["Station", "Market"],\n    ["Market", "Park"],\n    ["Station", "Post"],\n]))\n',
    en: 'def adjacency(edges):\n    graph = {}\n    for a, b in edges:\n        # a is new: an empty\n        # list of neighbours\n        if a not in graph:\n            graph[a] = []\n        graph[a].append(b)\n        # back: add a to the\n        # neighbours of b\n        ...\n    return graph\n\n\nprint(adjacency([\n    ["Station", "Market"],\n    ["Market", "Park"],\n    ["Station", "Post"],\n]))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'adjacency', cases: [{ args: [[['Station', 'Market'], ['Market', 'Park'], ['Station', 'Post']]], expect: { Station: ['Market', 'Post'], Market: ['Station', 'Park'], Park: ['Market'], Post: ['Station'] } }, { args: [[]], expect: {} }] },
    { kind: 'property', id: 'random', fn: 'adjacency', ref: ADJ_REF, gen: 'def gen(rng, i):\n    names = "ABCDEFG"\n    out = []\n    for _ in range(rng.randint(0, 10)):\n        a, b = rng.sample(names, 2)\n        out.append([a, b])\n    return [out]\n', count: 80 },
  ],
  pass: [ADJ_REF, 'def adjacency(edges):\n    graph = {}\n    for a, b in edges:\n        if a not in graph:\n            graph[a] = []\n        if b not in graph:\n            graph[b] = []\n        graph[a].append(b)\n        graph[b].append(a)\n    return graph\n'],
  fail: [
    'def adjacency(edges):\n    graph = {}\n    for a, b in edges:\n        graph.setdefault(a, []).append(b)\n    return graph\n',
    'def adjacency(edges):\n    graph = {}\n    for a, b in edges:\n        graph[a] = [b]\n        graph[b] = [a]\n    return graph\n',
  ],
};

const EULER_REF = 'def euler_walk_possible(edges):\n    degree = {}\n    for a, b in edges:\n        degree[a] = degree.get(a, 0) + 1\n        degree[b] = degree.get(b, 0) + 1\n    odd = 0\n    for v in degree:\n        if degree[v] % 2 == 1:\n            odd += 1\n    return odd == 0 or odd == 2\n';

const DEGREES_REF = 'def degrees(edges):\n    degree = {}\n    for a, b in edges:\n        degree[a] = degree.get(a, 0) + 1\n        degree[b] = degree.get(b, 0) + 1\n    return degree\n';
const KOENIGSBERG = '\n\nkoenigsberg = [\n    ["A", "B"], ["A", "B"], ["A", "C"],\n    ["A", "C"], ["A", "D"], ["B", "D"],\n    ["C", "D"],\n]\n';

/** The step before Euler's rule: counting degrees, one line to add. */
export const DEGREES: CsTask = {
  id: 'csintro-m12-degrees',
  title: bi('Сколько мостов у каждой части', 'How many bridges each part has'),
  prompt: bi(
    'Функция `degrees(edges)` получает список мостов, где каждый мост задан парой частей города, и возвращает словарь: сколько мостов касается каждой части. Мост касается обеих частей своей пары. Строка для первой части `a` уже написана: `degree.get(a, 0)` берёт уже насчитанное число или 0, если часть встретилась впервые. Допишите такую же строку для второй части `b`.',
    'The function `degrees(edges)` gets a list of bridges, each given as a pair of parts of the city, and returns a dictionary: how many bridges touch each part. A bridge touches both parts of its pair. The line for the first part `a` is already written: `degree.get(a, 0)` takes the number counted so far, or 0 if the part is met for the first time. Add the same line for the second part `b`.'),
  starter: {
    ru: `def degrees(edges):\n    degree = {}\n    for a, b in edges:\n        degree[a] = degree.get(a, 0) + 1\n        # прибавьте этот мост и ко второй части пары, b\n        ...\n    return degree\n${KOENIGSBERG}print(degrees(koenigsberg))\n`,
    en: `def degrees(edges):\n    degree = {}\n    for a, b in edges:\n        degree[a] = degree.get(a, 0) + 1\n        # add this bridge to the second part of the pair, b, as well\n        ...\n    return degree\n${KOENIGSBERG}print(degrees(koenigsberg))\n`,
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'degrees', cases: [{ args: [[['A', 'B'], ['A', 'B'], ['A', 'C'], ['A', 'C'], ['A', 'D'], ['B', 'D'], ['C', 'D']]], expect: { A: 5, B: 3, C: 3, D: 3 } }, { args: [[]], expect: {} }] },
    { kind: 'property', id: 'random', fn: 'degrees', ref: DEGREES_REF, gen: 'def gen(rng, i):\n    out = []\n    for _ in range(rng.randint(0, 9)):\n        a, b = rng.sample("ABCDE", 2)\n        out.append([a, b])\n    return [out]\n', count: 40 },
  ],
  pass: [`${DEGREES_REF}${KOENIGSBERG}print(degrees(koenigsberg))\n`],
  fail: [
    'def degrees(edges):\n    degree = {}\n    for a, b in edges:\n        degree[a] = degree.get(a, 0) + 1\n    return degree\n',
    'def degrees(edges):\n    degree = {}\n    for a, b in edges:\n        degree[a] = 1\n        degree[b] = 1\n    return degree\n',
  ],
};

export const EULER: CsTask = {
  id: 'csintro-m12-euler',
  title: bi('Можно ли обойти все мосты', 'Can every bridge be crossed'),
  prompt: bi(
    'Функция `euler_walk_possible(edges)` получает список мостов связного города: каждый мост задан парой названий частей города, а между двумя частями может быть несколько мостов. Верните `True`, если можно пройти по всем мостам, побывав на каждом ровно один раз, и `False` в остальных случаях. Воспользуйтесь правилом Эйлера: посчитайте, сколько мостов касается каждой части города, и проверьте, у скольких частей это число нечётное.',
    'The function `euler_walk_possible(edges)` gets the list of bridges of a connected city: each bridge is a pair of names of parts of the city, and there may be several bridges between two parts. Return `True` if one can walk over all the bridges, crossing each exactly once, and `False` otherwise. Use Euler’s rule: count how many bridges touch each part of the city and check how many parts have an odd number.'),
  starter: {
    ru: 'def euler_walk_possible(edges):\n    # 1. степени частей города, как в функции degrees\n    degree = {}\n    for a, b in edges:\n        degree[a] = degree.get(a, 0) + 1\n        degree[b] = degree.get(b, 0) + 1\n    # 2. посчитайте, у скольких частей степень нечётная:\n    #    for d in degree.values(): если d % 2 == 1, odd += 1\n    odd = 0\n    ...\n    # 3. верните True, если таких частей нет или их ровно две\n    return ...\n\n\nkoenigsberg = [\n    ["A", "B"], ["A", "B"], ["A", "C"],\n    ["A", "C"], ["A", "D"], ["B", "D"],\n    ["C", "D"],\n]\nprint(euler_walk_possible(koenigsberg))\n',
    en: 'def euler_walk_possible(edges):\n    # 1. the degrees of the parts of the city, as in the function degrees\n    degree = {}\n    for a, b in edges:\n        degree[a] = degree.get(a, 0) + 1\n        degree[b] = degree.get(b, 0) + 1\n    # 2. count how many parts have an odd degree:\n    #    for d in degree.values(): if d % 2 == 1, odd += 1\n    odd = 0\n    ...\n    # 3. return True if there are no such parts or exactly two\n    return ...\n\n\nkoenigsberg = [\n    ["A", "B"], ["A", "B"], ["A", "C"],\n    ["A", "C"], ["A", "D"], ["B", "D"],\n    ["C", "D"],\n]\nprint(euler_walk_possible(koenigsberg))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'euler_walk_possible', cases: [{ args: [[['A', 'B'], ['A', 'B'], ['A', 'C'], ['A', 'C'], ['A', 'D'], ['B', 'D'], ['C', 'D']]], expect: false }, { args: [[['A', 'B'], ['B', 'C']]], expect: true }, { args: [[['A', 'B'], ['B', 'C'], ['C', 'A']]], expect: true }] },
    { kind: 'property', id: 'random', fn: 'euler_walk_possible', ref: EULER_REF, gen: 'def gen(rng, i):\n    names = "ABCDE"\n    out = []\n    path = [rng.choice(names)]\n    for _ in range(rng.randint(1, 9)):\n        nxt = rng.choice([x for x in names if x != path[-1]])\n        out.append([path[-1], nxt])\n        path.append(nxt)\n    for _ in range(rng.randint(0, 3)):\n        a, b = rng.sample(path, 2) if len(set(path)) > 1 else (path[0], path[0])\n        if a != b:\n            out.append([a, b])\n    return [out]\n', count: 100 },
  ],
  pass: [EULER_REF],
  fail: [
    EULER_REF.replace('return odd == 0 or odd == 2', 'return odd == 0'),
    EULER_REF.replace('return odd == 0 or odd == 2', 'return odd <= 2 and len(edges) % 2 == 0'),
  ],
};

// ── 12.2 ──

export const BFS: CsTask = {
  id: 'csintro-m12-bfs',
  title: bi('Маршрут с наименьшим числом перегонов', 'The route with the fewest stretches'),
  prompt: bi(
    'Напишите функцию `bfs_path(graph, start, goal)`: она возвращает список остановок от `start` до `goal` с наименьшим числом перегонов или `None`, если до цели не доехать. Граф задан списком смежности. Идите волной из стартовой вершины с очередью `deque`, а для каждой новой вершины запоминайте, откуда в неё пришли: по этим записям путь восстанавливается от цели к старту. Если таких путей несколько, годится любой.',
    'Write a function `bfs_path(graph, start, goal)`: it returns the list of stops from `start` to `goal` with the fewest stretches, or `None` if the goal cannot be reached. The graph is an adjacency list. Go in a wave from the start vertex with a `deque` queue, and for every new vertex remember where you came to it from: these records give the path back from the goal to the start. If there are several such paths, any of them will do.'),
  starter: {
    ru: 'from collections import deque\n\n\ndef bfs_path(graph, start, goal):\n    prev = {start: None}\n    q = deque([start])\n    while q:\n        v = q.popleft()\n        # 1. если v — цель, пройдите по prev от цели к старту, соберите путь и верните его перевёрнутым\n        # 2. иначе каждого соседа u, которого ещё нет в prev, запишите в prev[u] = v и поставьте в очередь\n        ...\n    return None\n' + STOPS + '\nprint(bfs_path(tram, "Station", "Museum"))\n',
    en: 'from collections import deque\n\n\ndef bfs_path(graph, start, goal):\n    prev = {start: None}\n    q = deque([start])\n    while q:\n        v = q.popleft()\n        # 1. if v is the goal, walk prev from the goal back to the start, collect the path and return it reversed\n        # 2. otherwise record every neighbour u not yet in prev as prev[u] = v and put it into the queue\n        ...\n    return None\n' + STOPS + '\nprint(bfs_path(tram, "Station", "Museum"))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'bfs_path', compare: { checker: PATH_CHECK }, cases: [{ args: [{ A: ['B', 'C'], B: ['A', 'D'], C: ['A', 'D'], D: ['B', 'C', 'E'], E: ['D'] }, 'A', 'E'], expect: ['A', 'B', 'D', 'E'] }, { args: [{ A: ['B', 'E'], B: ['A', 'D'], C: ['E', 'D'], D: ['B', 'C'], E: ['A', 'C'] }, 'A', 'D'], expect: ['A', 'B', 'D'] }, { args: [{ A: ['B'], B: ['A'], C: [] }, 'A', 'C'], expect: null }, { args: [{ A: [] }, 'A', 'A'], expect: ['A'] }] },
    { kind: 'property', id: 'random', fn: 'bfs_path', ref: BFS_REF, gen: `${GEN_GRAPH}\ndef gen(rng, i):\n    g, names = _graph(rng)\n    return [g, names[0], rng.choice(names)]\n`, count: 80, compare: { checker: PATH_CHECK } },
  ],
  pass: [BFS_REF + STOPS + '\nprint(bfs_path(tram, "Station", "Museum"))\n'],
  fail: [
    BFS_REF.replace('v = q.popleft()', 'v = q.pop()'),
    BFS_REF.replace('            return path[::-1]', '            return path'),
    'def bfs_path(graph, start, goal):\n    path = [start]\n    while path[-1] != goal:\n        nxt = [u for u in graph[path[-1]] if u not in path]\n        if not nxt:\n            return None\n        path.append(nxt[0])\n    return path\n',
  ],
};

// ── 12.3 ──

const REACH_REF = 'def reachable(graph, start):\n    seen = {start}\n    stack = [start]\n    while stack:\n        v = stack.pop()\n        for u in graph[v]:\n            if u not in seen:\n                seen.add(u)\n                stack.append(u)\n    return sorted(seen)\n';

export const REACH: CsTask = {
  id: 'csintro-m12-reach',
  title: bi('Куда можно доехать', 'Where one can get to'),
  prompt: bi(
    'Напишите функцию `reachable(graph, start)`, которая возвращает упорядоченный по алфавиту список всех остановок, до которых можно доехать от `start`, включая её саму. Обойдите граф поиском в глубину, взяв для стека обычный список или воспользовавшись рекурсией, как вам удобнее. Посещённые вершины храните во множестве, чтобы не ходить по кругу.',
    'Write a function `reachable(graph, start)` that returns the alphabetically sorted list of all stops that can be reached from `start`, including itself. Walk the graph with depth-first search: with a list as a stack or with recursion, whichever is handier. Keep the visited vertices in a set so as not to go round in circles.'),
  starter: {
    ru: 'def reachable(graph, start):\n    seen = {start}\n    stack = [start]\n    while stack:\n        # снимите вершину со стека, а каждого её соседа, которого нет в seen, добавьте в seen и положите в стек\n        ...\n    return sorted(seen)\n' + STOPS + '\nprint(reachable(tram, "Park"))\n',
    en: 'def reachable(graph, start):\n    seen = {start}\n    stack = [start]\n    while stack:\n        # pop a vertex off the stack, and add each of its neighbours that is not in seen to seen and push it onto the stack\n        ...\n    return sorted(seen)\n' + STOPS + '\nprint(reachable(tram, "Park"))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'reachable', cases: [{ args: [{ A: ['B'], B: ['A', 'C'], C: ['B'], D: ['E'], E: ['D'] }, 'A'], expect: ['A', 'B', 'C'] }, { args: [{ A: [] }, 'A'], expect: ['A'] }] },
    { kind: 'property', id: 'random', fn: 'reachable', ref: REACH_REF, gen: `${GEN_GRAPH}\ndef gen(rng, i):\n    g, names = _graph(rng, 2, 12, 0.18)\n    return [g, rng.choice(names)]\n`, count: 80 },
  ],
  pass: [REACH_REF + STOPS + '\nprint(reachable(tram, "Park"))\n', 'def reachable(graph, start):\n    seen = set()\n\n    def visit(v):\n        seen.add(v)\n        for u in graph[v]:\n            if u not in seen:\n                visit(u)\n\n    visit(start)\n    return sorted(seen)\n'],
  fail: [
    'def reachable(graph, start):\n    return sorted([start] + list(graph[start]))\n',
    REACH_REF.replace('    return sorted(seen)', '    return sorted(seen - {start})'),
  ],
};

// ── 12.4 ──

const DIJKSTRA_REF = 'import heapq\n\n\ndef dijkstra(graph, start):\n    dist = {start: 0}\n    heap = [(0, start)]\n    done = set()\n    while heap:\n        d, v = heapq.heappop(heap)\n        if v in done:\n            continue\n        done.add(v)\n        for u, w in graph[v]:\n            nd = d + w\n            if u not in dist or nd < dist[u]:\n                dist[u] = nd\n                heapq.heappush(heap, (nd, u))\n    return dist\n';
const WTRAM = '\n\ntram = {\n    "Station": [["Market", 4], ["Post", 3]],\n    "Market": [["Station", 4], ["Theatre", 3], ["Hall", 4]],\n    "Post": [["Station", 3], ["Hall", 3], ["Bridge", 4]],\n    "Theatre": [["Market", 3], ["Park", 4]],\n    "Hall": [["Market", 4], ["Post", 3], ["Park", 3], ["Museum", 4]],\n    "Bridge": [["Post", 4], ["Museum", 3]],\n    "Park": [["Theatre", 4], ["Hall", 3]],\n    "Museum": [["Hall", 4], ["Bridge", 3]],\n}\n';

export const DIJKSTRA: CsTask = {
  id: 'csintro-m12-dijkstra',
  title: bi('Время в пути до каждой остановки', 'Travel time to every stop'),
  prompt: bi(
    'Граф взвешенный, и каждой остановке в нём соответствует список пар `[сосед, минуты]`. Напишите функцию `dijkstra(graph, start)`, которая возвращает словарь кратчайших времён от `start` до каждой остановки, куда можно доехать. Храните фронт поиска в куче модуля `heapq` парами `(расстояние, вершина)`: `heappop` будет отдавать ближайшую вершину. Если вершину уже окончательно обработали, её старую запись в куче пропускайте.',
    'The graph is weighted: each stop maps to a list of pairs `[neighbour, minutes]`. Write a function `dijkstra(graph, start)` that returns a dictionary of the shortest times from `start` to every stop that can be reached. Keep the frontier in a heap of the module `heapq` as pairs `(distance, vertex)`: `heappop` will give out the nearest vertex. If a vertex has already been processed for good, skip its old entry in the heap.'),
  starter: {
    ru: 'import heapq\n\n\ndef dijkstra(graph, start):\n    dist = {start: 0}\n    heap = [(0, start)]\n    done = set()\n    while heap:\n        d, v = heapq.heappop(heap)\n        # 1. если v уже в done, пропустите её; иначе добавьте v в done\n        # 2. для каждой пары [u, w] из graph[v]: если d + w меньше dist[u] или u ещё нет в dist, обновите dist[u] и положите (d + w, u) в кучу\n        ...\n    return dist\n' + WTRAM + '\nprint(dijkstra(tram, "Station"))\n',
    en: 'import heapq\n\n\ndef dijkstra(graph, start):\n    dist = {start: 0}\n    heap = [(0, start)]\n    done = set()\n    while heap:\n        d, v = heapq.heappop(heap)\n        # 1. if v is already in done, skip it; otherwise add v to done\n        # 2. for every pair [u, w] in graph[v]: if d + w is less than dist[u] or u is not in dist yet, update dist[u] and push (d + w, u) onto the heap\n        ...\n    return dist\n' + WTRAM + '\nprint(dijkstra(tram, "Station"))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'dijkstra', cases: [{ args: [{ A: [['B', 1], ['C', 4]], B: [['A', 1], ['C', 2]], C: [['A', 4], ['B', 2]] }, 'A'], expect: { A: 0, B: 1, C: 3 } }, { args: [{ A: [], B: [] }, 'A'], expect: { A: 0 } }] },
    { kind: 'property', id: 'random', fn: 'dijkstra', ref: DIJKSTRA_REF, gen: `${GEN_WGRAPH}\ndef gen(rng, i):\n    g, names = _wgraph(rng)\n    return [g, rng.choice(names)]\n`, count: 80 },
  ],
  pass: [DIJKSTRA_REF + WTRAM + '\nprint(dijkstra(tram, "Station"))\n'],
  fail: [
    'from collections import deque\n\n\ndef dijkstra(graph, start):\n    dist = {start: 0}\n    q = deque([start])\n    while q:\n        v = q.popleft()\n        for u, w in graph[v]:\n            if u not in dist:\n                dist[u] = dist[v] + w\n                q.append(u)\n    return dist\n',
    DIJKSTRA_REF.replace('if u not in dist or nd < dist[u]:', 'if u not in dist:'),
  ],
};

// ── 12.5 ──

const GRID_GEN = 'def gen(rng, i):\n    w, h = rng.randint(3, 9), rng.randint(3, 7)\n    rows = ["".join("#" if rng.random() < 0.25 else "." for _ in range(w)) for _ in range(h)]\n    cells = [(r, c) for r in range(h) for c in range(w) if rows[r][c] == "."]\n    if len(cells) < 2:\n        rows = ["." * w for _ in range(h)]\n        cells = [(r, c) for r in range(h) for c in range(w)]\n    a, b = rng.sample(cells, 2)\n    return [rows, list(a), list(b)]\n';
const GRID_BFS_REF = 'from collections import deque\n\n\ndef grid_steps(rows, start, goal):\n    start, goal = tuple(start), tuple(goal)\n    dist = {start: 0}\n    q = deque([start])\n    while q:\n        r, c = q.popleft()\n        if (r, c) == goal:\n            return dist[(r, c)]\n        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):\n            if 0 <= nr < len(rows) and 0 <= nc < len(rows[0]) and rows[nr][nc] != "#" and (nr, nc) not in dist:\n                dist[(nr, nc)] = dist[(r, c)] + 1\n                q.append((nr, nc))\n    return -1\n';
const ASTAR_REF = 'import heapq\n\n\ndef astar(rows, start, goal):\n    start, goal = tuple(start), tuple(goal)\n\n    def h(cell):\n        return abs(cell[0] - goal[0]) + abs(cell[1] - goal[1])\n\n    g = {start: 0}\n    heap = [(h(start), start)]\n    done = set()\n    while heap:\n        f, cell = heapq.heappop(heap)\n        if cell in done:\n            continue\n        if cell == goal:\n            return g[cell]\n        done.add(cell)\n        r, c = cell\n        for nb in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):\n            nr, nc = nb\n            if 0 <= nr < len(rows) and 0 <= nc < len(rows[0]) and rows[nr][nc] != "#":\n                ng = g[cell] + 1\n                if nb not in g or ng < g[nb]:\n                    g[nb] = ng\n                    heapq.heappush(heap, (ng + h(nb), nb))\n    return -1\n';
const WAREHOUSE = '\n\nwarehouse = [\n    "..........",\n    ".##.##.##.",\n    ".##.##.##.",\n    "..........",\n    ".##.##.##.",\n    "..........",\n]\n';

export const ASTAR: CsTask = {
  id: 'csintro-m12-astar',
  title: bi('A* на складе', 'A* in the warehouse'),
  prompt: bi(
    'План склада задан списком строк, в которых точка обозначает проход, а решётка обозначает стеллаж. Сборщик ходит вверх, вниз, влево и вправо, и каждый шаг стоит 1. Напишите функцию `astar(rows, start, goal)`, которая возвращает число шагов кратчайшего пути от клетки `start` до клетки `goal` (клетка задаётся парой `[строка, столбец]`) или −1, если пути нет. Возьмите алгоритм Дейкстры и кладите в кучу не расстояние, а сумму пройденного и манхэттенского расстояния до цели, |Δстрока| + |Δстолбец|.',
    'The warehouse plan is a list of strings: a dot is an aisle, a hash is a rack. A picker walks up, down, left and right, and every step costs 1. Write a function `astar(rows, start, goal)` that returns the number of steps of the shortest path from the cell `start` to the cell `goal` (a cell is a pair `[row, column]`), or −1 if there is no path. Take Dijkstra’s algorithm and put into the heap not the distance but the sum of the distance travelled and the Manhattan distance to the goal, |Δrow| + |Δcolumn|.'),
  starter: 'import heapq\n\n\ndef astar(rows, start, goal):\n    start, goal = tuple(start), tuple(goal)\n\n    def h(cell):\n        ...\n\n    g = {start: 0}\n    heap = [(h(start), start)]\n    done = set()\n    while heap:\n        f, cell = heapq.heappop(heap)\n        ...\n    return -1\n' + WAREHOUSE + '\nprint(astar(warehouse, [0, 0], [5, 9]))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'astar', cases: [{ args: [['..........', '.##.##.##.', '.##.##.##.', '..........', '.##.##.##.', '..........'], [0, 0], [5, 9]], expect: 14 }, { args: [['.#.', '.#.', '.#.'], [0, 0], [0, 2]], expect: -1 }] },
    { kind: 'property', id: 'random', fn: 'astar', ref: GRID_BFS_REF.replace('grid_steps', 'astar'), gen: GRID_GEN, count: 80 },
    { kind: 'structure', id: 'heap', rules: [{ rule: { call: 'heapq.heappush' }, say: bi('A* выбирает следующую клетку по наименьшей сумме, поэтому фронт поиска нужно хранить в куче и класть в неё вызовом `heapq.heappush`.', 'A* picks the next cell by the smallest sum, so the frontier has to be kept in a heap, with cells put in by calls of `heapq.heappush`.') }] },
  ],
  pass: [ASTAR_REF + WAREHOUSE + '\nprint(astar(warehouse, [0, 0], [5, 9]))\n'],
  fail: [
    ASTAR_REF.replace('return abs(cell[0] - goal[0]) + abs(cell[1] - goal[1])', 'return 0').replace('if nb not in g or ng < g[nb]:', 'if nb not in g:').replace('(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)', '(r + 1, c), (r, c + 1)'),
    ASTAR_REF.replace('rows[nr][nc] != "#"', 'True'),
  ],
};

// ── lab 12.L ──

export const LAB_BFS: CsTask = {
  ...BFS,
  id: 'csintro-m12-lab-bfs',
  title: bi('Меньше всего пересадок', 'The fewest transfers'),
  prompt: bi(
    'Пассажиру нужен маршрут с наименьшим числом перегонов. Напишите `bfs_path(graph, start, goal)`, как в уроке 12.2: функция возвращает список остановок от `start` до `goal` с наименьшим числом перегонов или `None`, если пути нет. Проверка запустит её на примере и на 40 случайных графах и засчитает любой путь с наименьшим числом перегонов.',
    'A passenger needs the route with the fewest stretches. Write `bfs_path(graph, start, goal)` as in lesson 12.2: the function returns the list of stops from `start` to `goal` with the fewest stretches, or `None` if there is no path. The check runs it on an example and on 40 random graphs and counts any path with the fewest stretches.'),
  starter: 'from collections import deque\n\n\ndef bfs_path(graph, start, goal):\n    ...\n' + STOPS + '\nprint(bfs_path(tram, "Station", "Museum"))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'bfs_path', compare: { checker: PATH_CHECK }, cases: [{ args: [{ A: ['B', 'E'], B: ['A', 'D'], C: ['E', 'D'], D: ['B', 'C'], E: ['A', 'C'] }, 'A', 'D'], expect: ['A', 'B', 'D'] }] },
    { kind: 'property', id: 'graphs', fn: 'bfs_path', ref: BFS_REF, gen: `${GEN_GRAPH}\ndef gen(rng, i):\n    g, names = _graph(rng, 6, 14, 0.3)\n    return [g, names[0], names[-1]]\n`, count: 40, compare: { checker: PATH_CHECK } },
  ],
  goals: [{ id: 'bfs', label: bi('Цель 1: поиск в ширину находит путь с наименьшим числом перегонов на 40 случайных графах', 'Goal 1: breadth-first search finds the path with the fewest stretches on 40 random graphs'), check: { when: 'code.tasks[id=csintro-m12-lab-bfs].tests[id=graphs].pass = true && code.tasks[id=csintro-m12-lab-bfs].tests[id=example].pass = true' } }],
};

export const LAB_DIJKSTRA: CsTask = {
  ...DIJKSTRA,
  id: 'csintro-m12-lab-dijkstra',
  title: bi('Быстрее всего', 'The fastest'),
  prompt: bi(
    'Теперь пассажиру важно время, а не число пересадок. Напишите `dijkstra(graph, start)`: по взвешенному графу из пар `[сосед, минуты]` функция возвращает словарь кратчайших времён от `start` до каждой достижимой остановки. Проверка сравнит ответ с эталоном на 20 случайных взвешенных графах.',
    'Now the passenger cares about time, not the number of transfers. Write `dijkstra(graph, start)`: given a weighted graph of pairs `[neighbour, minutes]`, the function returns a dictionary of the shortest times from `start` to every reachable stop. The check compares the answer with a reference on 20 random weighted graphs.'),
  starter: 'import heapq\n\n\ndef dijkstra(graph, start):\n    ...\n' + WTRAM + '\nprint(dijkstra(tram, "Station"))\n',
  tests: [
    { kind: 'property', id: 'graphs', fn: 'dijkstra', ref: DIJKSTRA_REF, gen: `${GEN_WGRAPH}\ndef gen(rng, i):\n    g, names = _wgraph(rng, 5, 14, 0.3)\n    return [g, names[0]]\n`, count: 20 },
  ],
  goals: [{ id: 'dijkstra', label: bi('Цель 2: алгоритм Дейкстры даёт те же кратчайшие времена, что эталон, на 20 случайных взвешенных графах', 'Goal 2: Dijkstra’s algorithm gives the same shortest times as the reference on 20 random weighted graphs'), check: { when: 'code.tasks[id=csintro-m12-lab-dijkstra].tests[id=graphs].pass = true' } }],
};

const SPLIT_REF = 'def splits(graph, a, b):\n    seen = {a}\n    stack = [a]\n    while stack:\n        v = stack.pop()\n        for u in graph[v]:\n            if (v == a and u == b) or (v == b and u == a):\n                continue\n            if u not in seen:\n                seen.add(u)\n                stack.append(u)\n    return b not in seen\n';

export const LAB_SPLIT: CsTask = {
  id: 'csintro-m12-lab-split',
  title: bi('Распадётся ли сеть', 'Will the network split'),
  prompt: bi(
    'На ремонт закрывают перегон между остановками `a` и `b`. Напишите функцию `splits(graph, a, b)`: она возвращает `True`, если после закрытия из `a` уже нельзя доехать до `b`, то есть сеть распалась на части, и `False`, если объезд есть. Граф не меняйте, а во время обхода не ходите по закрытому перегону.',
    'The stretch between stops `a` and `b` is closed for repairs. Write a function `splits(graph, a, b)`: it returns `True` if once the stretch is closed `b` can no longer be reached from `a`, that is, the network has split into parts, and `False` if there is a detour. Do not change the graph; during the walk, do not travel along the closed stretch.'),
  starter: 'def splits(graph, a, b):\n    ...\n' + STOPS + '\nprint(splits(tram, "Theatre", "Park"), splits(tram, "Hall", "Museum"))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'splits', cases: [{ args: [{ A: ['B'], B: ['A', 'C'], C: ['B'] }, 'A', 'B'], expect: true }, { args: [{ A: ['B', 'C'], B: ['A', 'C'], C: ['A', 'B'] }, 'A', 'B'], expect: false }] },
    { kind: 'property', id: 'graphs', fn: 'splits', ref: SPLIT_REF, gen: `${GEN_GRAPH}\ndef gen(rng, i):\n    g, names = _graph(rng, 3, 12, 0.25)\n    edges = [(v, u) for v in g for u in g[v] if v < u]\n    if not edges:\n        g["A"].append("B")\n        g["B"].append("A")\n        edges = [("A", "B")]\n    a, b = rng.choice(edges)\n    return [g, a, b]\n`, count: 60 },
  ],
  goals: [{ id: 'split', label: bi('Цель 3: программа верно отвечает, распадётся ли сеть, если закрыть перегон', 'Goal 3: the program answers correctly whether the network splits if a stretch is closed'), check: { when: 'code.tasks[id=csintro-m12-lab-split].tests[id=graphs].pass = true && code.tasks[id=csintro-m12-lab-split].tests[id=example].pass = true' } }],
  pass: [SPLIT_REF + STOPS + '\nprint(splits(tram, "Theatre", "Park"), splits(tram, "Hall", "Museum"))\n'],
  fail: [
    'def splits(graph, a, b):\n    return len(graph[a]) == 1\n',
    SPLIT_REF.replace('            if (v == a and u == b) or (v == b and u == a):\n                continue\n', ''),
  ],
};

export const LAB_PICKER: CsTask = {
  id: 'csintro-m12-lab-picker',
  title: bi('Путь сборщика по складу', 'The picker’s path through the warehouse'),
  prompt: bi(
    'План склада трамвайного депо задан списком строк, в которых точка обозначает проход, а решётка обозначает стеллаж. Напишите функцию `grid_steps(rows, start, goal)`, которая возвращает число шагов кратчайшего пути сборщика от клетки `start` до клетки `goal` (шаги вверх, вниз, влево и вправо) или −1, если пути нет. Подойдёт и поиск в ширину, и A*.',
    'The plan of the tram depot’s warehouse is a list of strings: a dot is an aisle, a hash is a rack. Write `grid_steps(rows, start, goal)` that returns the number of steps of the picker’s shortest path from the cell `start` to the cell `goal` (steps up, down, left and right), or −1 if there is no path. Both breadth-first search and A* will do.'),
  starter: 'def grid_steps(rows, start, goal):\n    ...\n' + WAREHOUSE + '\nprint(grid_steps(warehouse, [0, 0], [5, 9]))\n',
  tests: [
    { kind: 'property', id: 'grids', fn: 'grid_steps', ref: GRID_BFS_REF, gen: GRID_GEN, count: 60 },
  ],
  goals: [{ id: 'picker', label: bi('Цель 4: программа находит кратчайший путь сборщика на случайных планах склада', 'Goal 4: the program finds the picker’s shortest path on random warehouse plans'), check: { when: 'code.tasks[id=csintro-m12-lab-picker].tests[id=grids].pass = true' } }],
  pass: [GRID_BFS_REF + WAREHOUSE + '\nprint(grid_steps(warehouse, [0, 0], [5, 9]))\n', ASTAR_REF.replace('def astar', 'def grid_steps')],
  fail: [
    'def grid_steps(rows, start, goal):\n    return abs(start[0] - goal[0]) + abs(start[1] - goal[1])\n',
    GRID_BFS_REF.replace('q.popleft()', 'q.pop()'),
  ],
};

// ── exam ──

const SP_REF = 'import heapq\n\n\ndef travel_time(graph, start, goal):\n    dist = {start: 0}\n    heap = [(0, start)]\n    done = set()\n    while heap:\n        d, v = heapq.heappop(heap)\n        if v == goal:\n            return d\n        if v in done:\n            continue\n        done.add(v)\n        for u, w in graph[v]:\n            if u not in dist or d + w < dist[u]:\n                dist[u] = d + w\n                heapq.heappush(heap, (d + w, u))\n    return -1\n';

export const EXAM_SP_A: CsTask = {
  id: 'csintro.exam.m12.sp-a',
  title: bi('Время в пути между двумя остановками', 'Travel time between two stops'),
  prompt: bi(
    'Сеть пригородных автобусов задана взвешенным графом: каждой остановке соответствует список пар `[сосед, минуты]`. Напишите функцию `travel_time(graph, start, goal)`, которая возвращает наименьшее время в пути от `start` до `goal` или −1, если доехать нельзя.',
    'A network of suburban buses is given as a weighted graph: each stop maps to a list of pairs `[neighbour, minutes]`. Write a function `travel_time(graph, start, goal)` that returns the shortest travel time from `start` to `goal`, or −1 if it cannot be reached.'),
  starter: 'def travel_time(graph, start, goal):\n    ...\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'travel_time', cases: [{ args: [{ A: [['B', 7], ['C', 2]], B: [['A', 7], ['C', 3]], C: [['A', 2], ['B', 3]] }, 'A', 'B'], expect: 5 }, { args: [{ A: [], B: [] }, 'A', 'B'], expect: -1 }] },
    { kind: 'property', id: 'random', fn: 'travel_time', ref: SP_REF, gen: `${GEN_WGRAPH}\ndef gen(rng, i):\n    g, names = _wgraph(rng, 3, 14, 0.3)\n    return [g, names[0], rng.choice(names)]\n`, count: 100 },
  ],
  pass: [SP_REF],
  fail: [SP_REF.replace('if u not in dist or d + w < dist[u]:', 'if u not in dist:'), 'def travel_time(graph, start, goal):\n    for u, w in graph[start]:\n        if u == goal:\n            return w\n    return -1\n'],
};

const HOPS_REF = 'from collections import deque\n\n\ndef hops(graph, start, goal):\n    dist = {start: 0}\n    q = deque([start])\n    while q:\n        v = q.popleft()\n        if v == goal:\n            return dist[v]\n        for u in graph[v]:\n            if u not in dist:\n                dist[u] = dist[v] + 1\n                q.append(u)\n    return -1\n';

export const EXAM_SP_B: CsTask = {
  id: 'csintro.exam.m12.sp-b',
  title: bi('Сколько рукопожатий', 'How many handshakes'),
  prompt: bi(
    'В сети знакомств каждому человеку соответствует список его знакомых. Напишите функцию `hops(graph, start, goal)`, которая возвращает наименьшее число шагов «знакомый знакомого» от `start` до `goal` (0, если это один человек) или −1, если связи нет.',
    'In a network of acquaintances each person maps to the list of people they know. Write a function `hops(graph, start, goal)` that returns the smallest number of “friend of a friend” steps from `start` to `goal` (0 if it is the same person), or −1 if there is no connection.'),
  starter: 'def hops(graph, start, goal):\n    ...\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'hops', cases: [{ args: [{ A: ['B'], B: ['A', 'C'], C: ['B'] }, 'A', 'C'], expect: 2 }, { args: [{ A: [] }, 'A', 'A'], expect: 0 }] },
    { kind: 'property', id: 'random', fn: 'hops', ref: HOPS_REF, gen: `${GEN_GRAPH}\ndef gen(rng, i):\n    g, names = _graph(rng, 3, 14, 0.2)\n    return [g, names[0], rng.choice(names)]\n`, count: 100 },
  ],
  pass: [HOPS_REF],
  fail: [HOPS_REF.replace('q.popleft()', 'q.pop()'), 'def hops(graph, start, goal):\n    return 0 if start == goal else 1 if goal in graph[start] else -1\n'],
};

const TASKQ_REF = 'import heapq\n\n\ndef run_order(jobs):\n    heap = []\n    for count, (name, priority) in enumerate(jobs):\n        heapq.heappush(heap, (priority, count, name))\n    return [heapq.heappop(heap)[2] for _ in range(len(heap))]\n';

export const EXAM_HEAP_A: CsTask = {
  id: 'csintro.exam.m12.heap-a',
  title: bi('Задания по приоритету', 'Jobs by priority'),
  prompt: bi(
    'Диспетчер депо получает задания парами `[название, приоритет]`; задание с меньшим приоритетом выполняется раньше, а задания с равным приоритетом выполняются в порядке поступления. Напишите функцию `run_order(jobs)`, которая возвращает названия в порядке выполнения, и постройте её на модуле `heapq`. В курсе не говорилось, как с `heapq` сохранить порядок поступления при равных приоритетах: найдите в документации модуля раздел о реализации очереди с приоритетом.',
    'The depot dispatcher gets jobs as pairs `[name, priority]`; a smaller priority runs earlier, and jobs with equal priority run in the order they arrived. Write a function `run_order(jobs)` that returns the names in the order of execution, and build it on the module `heapq`. The course has not said how to keep the order of arrival for equal priorities with `heapq`: find the section on implementing a priority queue in the module’s documentation.'),
  starter: 'import heapq\n\n\ndef run_order(jobs):\n    ...\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'run_order', cases: [{ args: [[['wash', 2], ['zap', 1], ['oil', 2], ['brake', 1]]], expect: ['zap', 'brake', 'wash', 'oil'] }] },
    { kind: 'property', id: 'random', fn: 'run_order', ref: TASKQ_REF, gen: 'def gen(rng, i):\n    names = ["wash", "oil", "zap", "brake", "paint", "door", "seat", "lamp"]\n    rng.shuffle(names)\n    return [[[n, rng.randint(1, 3)] for n in names[:rng.randint(0, 8)]]]\n', count: 80 },
    { kind: 'structure', id: 'heapq', rules: [{ rule: { call: 'heapq.heappush' }, say: bi('В этом задании нужно разобраться с кучей по документации, поэтому задания нужно класть в кучу вызовом `heapq.heappush`.', 'The task is to work out the heap from the documentation, so the jobs have to be put into a heap with calls of `heapq.heappush`.') }] },
  ],
  pass: [TASKQ_REF],
  fail: ['import heapq\n\n\ndef run_order(jobs):\n    heap = []\n    for name, priority in jobs:\n        heapq.heappush(heap, (priority, name))\n    return [heapq.heappop(heap)[1] for _ in range(len(heap))]\n'],
};

const TOPK_REF = 'import heapq\n\n\ndef next_trams(arrivals, k):\n    heap = []\n    for count, (line, minute) in enumerate(arrivals):\n        heapq.heappush(heap, (minute, count, line))\n    return [heapq.heappop(heap)[2] for _ in range(min(k, len(heap)))]\n';

export const EXAM_HEAP_B: CsTask = {
  id: 'csintro.exam.m12.heap-b',
  title: bi('Ближайшие трамваи', 'The next trams'),
  prompt: bi(
    'Табло остановки получает прибытия парами `[маршрут, минута]`. Напишите функцию `next_trams(arrivals, k)`, которая возвращает маршруты `k` ближайших трамваев по возрастанию минуты, а при равной минуте в порядке исходного списка, и постройте её на модуле `heapq`. В курсе не говорилось, как с `heapq` сохранить порядок поступления при равных приоритетах: найдите в документации модуля раздел о реализации очереди с приоритетом.',
    'A stop’s display gets arrivals as pairs `[line, minute]`. Write a function `next_trams(arrivals, k)` that returns the lines of the `k` nearest trams in ascending order of minute, and with an equal minute in the order of the list, and build it on the module `heapq`. The course has not said how to keep the order of arrival for equal priorities with `heapq`: find the section on implementing a priority queue in the module’s documentation.'),
  starter: 'import heapq\n\n\ndef next_trams(arrivals, k):\n    ...\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'next_trams', cases: [{ args: [[['7', 4], ['2', 1], ['5', 4], ['9', 6]], 3], expect: ['2', '7', '5'] }] },
    { kind: 'property', id: 'random', fn: 'next_trams', ref: TOPK_REF, gen: 'def gen(rng, i):\n    lines = [str(n) for n in range(1, 13)]\n    rng.shuffle(lines)\n    return [[[x, rng.randint(1, 5)] for x in lines[:rng.randint(0, 10)]], rng.randint(1, 6)]\n', count: 80 },
    { kind: 'structure', id: 'heapq', rules: [{ rule: { call: 'heapq.heappush' }, say: bi('В этом задании нужно разобраться с кучей по документации, поэтому прибытия нужно класть в кучу вызовом `heapq.heappush`.', 'The task is to work out the heap from the documentation, so the arrivals have to be put into a heap with calls of `heapq.heappush`.') }] },
  ],
  pass: [TOPK_REF],
  fail: ['import heapq\n\n\ndef next_trams(arrivals, k):\n    heap = []\n    for line, minute in arrivals:\n        heapq.heappush(heap, (minute, line))\n    return [heapq.heappop(heap)[1] for _ in range(min(k, len(heap)))]\n'],
};

// ── placement ──

export const PLACE_BFS: CsTask = {
  ...BFS,
  id: 'csintro-m12-place-bfs',
  starter: 'def bfs_path(graph, start, goal):\n    ...\n',
  pass: [BFS_REF],
};

export const EXAM_TASKS: CsTask[] = [EXAM_SP_A, EXAM_SP_B, EXAM_HEAP_A, EXAM_HEAP_B];

export const M12_TASK_LIST: CsTask[] = [ADJACENCY, DEGREES, EULER, BFS, REACH, DIJKSTRA, ASTAR, LAB_BFS, LAB_DIJKSTRA, LAB_SPLIT, LAB_PICKER, ...EXAM_TASKS, PLACE_BFS];

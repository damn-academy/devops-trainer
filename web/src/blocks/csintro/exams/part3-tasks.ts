// Code tasks of the part 3 exam (csintro.exam.part3): a graph algorithm in
// a new situation (critical), a sort written to a specification, a data
// structure put to work, and the module graphlib from the documentation
// (beyond). Each task runs hidden random cases against its reference, so a
// solution fitted to the example fails; the course test runs the reference
// and the wrong solutions on real Python.

import { bi } from '../../../core/i18n';
import type { CsTask } from '../shared';

const GEN_GRAPH = `
def _graph(rng, lo=1, hi=12, p=0.2):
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
def _wgraph(rng, lo=2, hi=12, p=0.3):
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

// ── graph (critical) ──

const GROUPS_REF = 'def groups(graph):\n    seen = set()\n    count = 0\n    for s in graph:\n        if s in seen:\n            continue\n        count += 1\n        seen.add(s)\n        stack = [s]\n        while stack:\n            v = stack.pop()\n            for u in graph[v]:\n                if u not in seen:\n                    seen.add(u)\n                    stack.append(u)\n    return count\n';

export const P3_GROUPS: CsTask = {
  id: 'csintro.exam.part3.groups',
  title: bi('Сколько кусков осталось от сети', 'How many pieces are left of the network'),
  prompt: bi(
    'После урагана часть линий электропередачи оборвана. Уцелевшая сеть задана списком смежности: каждой подстанции соответствует список подстанций, с которыми она соединена уцелевшей линией, и линия работает в обе стороны. Напишите функцию `groups(graph)`, которая возвращает, на сколько отдельных кусков распалась сеть: внутри куска от любой подстанции можно дойти до любой другой, а между кусками пути нет. Подстанция без уцелевших линий — тоже отдельный кусок, а у пустой сети кусков нет.',
    'After a storm some power lines are down. The surviving network is given as an adjacency list: each substation maps to the list of substations it is joined to by a surviving line, and a line works both ways. Write a function `groups(graph)` that returns how many separate pieces the network has fallen into: inside a piece you can get from any substation to any other, and there is no path between pieces. A substation with no surviving lines is a piece of its own, and an empty network has no pieces.'),
  starter: 'def groups(graph):\n    ...\n\n\nprint(groups({"A": ["B"], "B": ["A"], "C": []}))   # 2\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'groups', cases: [
      { args: [{ A: ['B'], B: ['A'], C: [] }], expect: 2 },
      { args: [{}], expect: 0 },
      { args: [{ A: ['B', 'C'], B: ['A'], C: ['A'], D: ['E'], E: ['D'], F: [] }], expect: 3 },
    ] },
    { kind: 'property', id: 'random', fn: 'groups', ref: GROUPS_REF, gen: `${GEN_GRAPH}\ndef gen(rng, i):\n    g, names = _graph(rng)\n    return [g]\n`, count: 100 },
  ],
  pass: [
    GROUPS_REF,
    'def groups(graph):\n    seen = set()\n\n    def visit(v):\n        seen.add(v)\n        for u in graph[v]:\n            if u not in seen:\n                visit(u)\n\n    count = 0\n    for v in graph:\n        if v not in seen:\n            visit(v)\n            count += 1\n    return count\n',
  ],
  fail: [
    // Counts only the substations without lines, plus one for everything else.
    'def groups(graph):\n    lonely = sum(1 for v in graph if not graph[v])\n    return lonely + (1 if len(graph) > lonely else 0)\n',
    // Forgets to mark the start of a piece as seen, so a piece is counted once per member that starts a walk.
    'def groups(graph):\n    seen = set()\n    count = 0\n    for s in graph:\n        if s in seen:\n            continue\n        count += 1\n        for u in graph[s]:\n            seen.add(u)\n    return count\n',
  ],
};

const WITHIN_REF = 'import heapq\n\n\ndef reachable_within(graph, start, limit):\n    dist = {start: 0}\n    heap = [(0, start)]\n    done = set()\n    while heap:\n        d, v = heapq.heappop(heap)\n        if v in done:\n            continue\n        done.add(v)\n        for u, w in graph[v]:\n            if d + w <= limit and (u not in dist or d + w < dist[u]):\n                dist[u] = d + w\n                heapq.heappush(heap, (d + w, u))\n    return sorted(dist)\n';

export const P3_WITHIN: CsTask = {
  id: 'csintro.exam.part3.within',
  title: bi('Куда успеет скорая', 'Where the ambulance gets in time'),
  prompt: bi(
    'Дороги района заданы взвешенным графом: каждому посёлку соответствует список пар `[сосед, минуты]`, и по дороге можно ехать в обе стороны. Напишите функцию `reachable_within(graph, start, limit)`, которая возвращает список посёлков, куда скорая от станции в посёлке `start` доедет не больше чем за `limit` минут самым быстрым путём. Сам посёлок `start` входит в список. Порядок посёлков в списке может быть любым.',
    'The roads of a district are given as a weighted graph: each village maps to a list of pairs `[neighbour, minutes]`, and a road can be travelled both ways. Write a function `reachable_within(graph, start, limit)` that returns the list of villages an ambulance from the station in village `start` reaches in at most `limit` minutes along the fastest path. The village `start` itself is in the list. The villages may be listed in any order.'),
  starter: 'def reachable_within(graph, start, limit):\n    ...\n\n\nroads = {"A": [["B", 4], ["C", 1]], "B": [["A", 4], ["C", 2]], "C": [["A", 1], ["B", 2]]}\nprint(reachable_within(roads, "A", 3))   # A, B and C: B takes 3 minutes through C\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'reachable_within', compare: 'unordered', cases: [
      { args: [{ A: [['B', 4], ['C', 1]], B: [['A', 4], ['C', 2]], C: [['A', 1], ['B', 2]] }, 'A', 3], expect: ['A', 'B', 'C'] },
      { args: [{ A: [['B', 5]], B: [['A', 5]] }, 'A', 4], expect: ['A'] },
      { args: [{ A: [['C', 3], ['B', 1]], B: [['A', 1], ['C', 1]], C: [['A', 3], ['B', 1], ['D', 2]], D: [['C', 2]] }, 'A', 4], expect: ['A', 'B', 'C', 'D'] },
    ] },
    { kind: 'property', id: 'random', fn: 'reachable_within', ref: WITHIN_REF, compare: 'unordered', gen: `${GEN_WGRAPH}\ndef gen(rng, i):\n    g, names = _wgraph(rng)\n    return [g, rng.choice(names), rng.randint(0, 15)]\n`, count: 100 },
  ],
  pass: [
    WITHIN_REF,
    'def reachable_within(graph, start, limit):\n    dist = {start: 0}\n    todo = {start}\n    while todo:\n        v = min(todo, key=lambda x: dist[x])\n        todo.remove(v)\n        for u, w in graph[v]:\n            if dist[v] + w <= limit and (u not in dist or dist[v] + w < dist[u]):\n                dist[u] = dist[v] + w\n                todo.add(u)\n    return list(dist)\n',
  ],
  fail: [
    // Keeps the first time found, not the smallest one.
    WITHIN_REF.replace('(u not in dist or d + w < dist[u])', 'u not in dist'),
    // Looks only at the neighbours of the station.
    'def reachable_within(graph, start, limit):\n    return [start] + [u for u, w in graph[start] if w <= limit]\n',
  ],
};

// ── sort ──

const MERGE_REF = 'def merge(a, b):\n    out = []\n    i = j = 0\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            out.append(a[i])\n            i += 1\n        else:\n            out.append(b[j])\n            j += 1\n    return out + a[i:] + b[j:]\n';
const NO_SORT = [
  { rule: { call: 'sorted' }, must: false, say: bi('Встроенная функция `sorted` здесь не годится: слияние нужно написать самому.', 'The built-in `sorted` will not do here: the merge has to be written by hand.') },
  { rule: { call: '.sort' }, must: false, say: bi('Метод `sort` здесь не годится: упорядочить нужно своим кодом.', 'The method `sort` will not do here: the ordering has to be your own code.') },
] as const;

export const P3_MERGE: CsTask = {
  id: 'csintro.exam.part3.merge',
  title: bi('Две очереди на кассу', 'Two checkout queues'),
  prompt: bi(
    'Два терминала записывают время прихода покупателей, и каждый список уже упорядочен по возрастанию. Напишите функцию `merge(a, b)`, которая возвращает один упорядоченный по возрастанию список из всех чисел обоих списков, включая повторы. Встроенные `sorted` и `sort` не используйте: оба списка уже упорядочены, и слить их можно за один проход.',
    'Two terminals record the arrival times of customers, and each list is already in ascending order. Write a function `merge(a, b)` that returns one list in ascending order with all the numbers of both lists, repeats included. Do not use the built-in `sorted` and `sort`: both lists are already in order, and they can be merged in one pass.'),
  starter: 'def merge(a, b):\n    ...\n\n\nprint(merge([1, 4, 9], [2, 4, 10, 11]))   # [1, 2, 4, 4, 9, 10, 11]\n',
  tests: [
    { kind: 'structure', id: 'no-sort', rules: [...NO_SORT] },
    { kind: 'values', id: 'example', fn: 'merge', cases: [
      { args: [[1, 4, 9], [2, 4, 10, 11]], expect: [1, 2, 4, 4, 9, 10, 11] },
      { args: [[], [3]], expect: [3] },
      { args: [[], []], expect: [] },
    ] },
    { kind: 'property', id: 'random', fn: 'merge', ref: MERGE_REF, gen: 'def gen(rng, i):\n    a = [rng.randint(0, 30) for _ in range(rng.randint(0, 9))]\n    b = [rng.randint(0, 30) for _ in range(rng.randint(0, 9))]\n    a.sort()\n    b.sort()\n    return [a, b]\n', count: 100 },
  ],
  pass: [
    MERGE_REF,
    'def merge(a, b):\n    out = []\n    a, b = list(a), list(b)\n    while a and b:\n        out.append(a.pop(0) if a[0] <= b[0] else b.pop(0))\n    return out + a + b\n',
  ],
  fail: [
    'def merge(a, b):\n    return a + b\n',
    // Drops the tail of the longer list.
    MERGE_REF.replace('return out + a[i:] + b[j:]', 'return out'),
    'def merge(a, b):\n    return sorted(a + b)\n',
  ],
};

const WEIGHT_REF = 'def by_weight(parcels):\n    out = []\n    for p in parcels:\n        k = len(out)\n        while k > 0 and out[k - 1][1] > p[1]:\n            k -= 1\n        out.insert(k, p)\n    return [name for name, w in out]\n';

export const P3_WEIGHT: CsTask = {
  id: 'csintro.exam.part3.weight',
  title: bi('Посылки по весу', 'Parcels by weight'),
  prompt: bi(
    'Склад грузит посылки в машину от лёгких к тяжёлым. Посылки заданы списком пар `[номер, вес]` в порядке поступления. Напишите функцию `by_weight(parcels)`, которая возвращает номера посылок по возрастанию веса, а посылки одного веса оставляет в порядке поступления. Встроенные `sorted` и `sort` не используйте: сортировку нужно написать самому.',
    'A warehouse loads parcels into a van from the lightest to the heaviest. The parcels are given as a list of pairs `[number, weight]` in the order they arrived. Write a function `by_weight(parcels)` that returns the numbers of the parcels in ascending order of weight and keeps parcels of equal weight in the order they arrived. Do not use the built-in `sorted` and `sort`: the sort has to be written by hand.'),
  starter: 'def by_weight(parcels):\n    ...\n\n\nprint(by_weight([["p1", 5], ["p2", 2], ["p3", 5], ["p4", 1]]))   # ["p4", "p2", "p1", "p3"]\n',
  tests: [
    { kind: 'structure', id: 'no-sort', rules: [...NO_SORT] },
    { kind: 'values', id: 'example', fn: 'by_weight', cases: [
      { args: [[['p1', 5], ['p2', 2], ['p3', 5], ['p4', 1]]], expect: ['p4', 'p2', 'p1', 'p3'] },
      { args: [[]], expect: [] },
    ] },
    { kind: 'property', id: 'random', fn: 'by_weight', ref: WEIGHT_REF, gen: 'def gen(rng, i):\n    return [[["p" + str(k), rng.randint(1, 4)] for k in range(rng.randint(0, 9))]]\n', count: 100 },
  ],
  pass: [
    WEIGHT_REF,
    'def by_weight(parcels):\n    items = list(parcels)\n    for i in range(1, len(items)):\n        j = i\n        while j > 0 and items[j - 1][1] > items[j][1]:\n            items[j - 1], items[j] = items[j], items[j - 1]\n            j -= 1\n    return [p[0] for p in items]\n',
  ],
  fail: [
    // Selection sort with swaps: right by weight, but it mixes up parcels of equal weight.
    'def by_weight(parcels):\n    items = list(parcels)\n    for i in range(len(items)):\n        m = i\n        for j in range(i + 1, len(items)):\n            if items[j][1] < items[m][1]:\n                m = j\n        items[i], items[m] = items[m], items[i]\n    return [p[0] for p in items]\n',
    // Heaviest first.
    WEIGHT_REF.replace('out[k - 1][1] > p[1]', 'out[k - 1][1] < p[1]'),
  ],
};

// ── data structure at work ──

const TYPED_REF = 'def typed(actions):\n    pieces = []\n    for a in actions:\n        if a == "<":\n            if pieces:\n                pieces.pop()\n        else:\n            pieces.append(a)\n    return "".join(pieces)\n';

export const P3_TYPED: CsTask = {
  id: 'csintro.exam.part3.typed',
  title: bi('Отмена в редакторе', 'Undo in an editor'),
  prompt: bi(
    'Простой редактор записывает действия пользователя списком строк. Строка из букв — это вставленный в конец текста кусок, а строка `"<"` отменяет последнюю ещё не отменённую вставку; если отменять нечего, отмена ничего не делает. Напишите функцию `typed(actions)`, которая возвращает текст после всех действий.',
    'A simple editor records the user’s actions as a list of strings. A string of letters is a piece added to the end of the text, and the string `"<"` undoes the last insertion not yet undone; if there is nothing to undo, the undo does nothing. Write a function `typed(actions)` that returns the text after all the actions.'),
  starter: 'def typed(actions):\n    ...\n\n\nprint(typed(["code", "rs", "<", "r", "<", "<", "ok"]))   # ok\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'typed', cases: [
      { args: [['code', 'rs', '<', 'r']], expect: 'coder' },
      { args: [['code', 'rs', '<', 'r', '<', '<', 'ok']], expect: 'ok' },
      { args: [['<', 'a']], expect: 'a' },
      { args: [[]], expect: '' },
    ] },
    { kind: 'property', id: 'random', fn: 'typed', ref: TYPED_REF, gen: 'def gen(rng, i):\n    return [[rng.choice(["<", "<", "ab", "c", "xyz", "q"]) for _ in range(rng.randint(0, 12))]]\n', count: 100 },
  ],
  pass: [
    TYPED_REF,
    'def typed(actions):\n    done = []\n    for a in actions:\n        if a != "<":\n            done.append(a)\n        elif len(done) > 0:\n            del done[-1]\n    text = ""\n    for piece in done:\n        text += piece\n    return text\n',
  ],
  fail: [
    // Undo removes one letter, not the whole last piece.
    'def typed(actions):\n    text = ""\n    for a in actions:\n        if a == "<":\n            text = text[:-1]\n        else:\n            text += a\n    return text\n',
    // Undo removes the first piece, as a queue would.
    TYPED_REF.replace('pieces.pop()', 'pieces.pop(0)'),
  ],
};

const SINGLE_REF = 'def first_single(codes):\n    count = {}\n    for c in codes:\n        count[c] = count.get(c, 0) + 1\n    for c in codes:\n        if count[c] == 1:\n            return c\n    return None\n';

export const P3_SINGLE: CsTask = {
  id: 'csintro.exam.part3.single',
  title: bi('Первый билет без пары', 'The first ticket without a twin'),
  prompt: bi(
    'Турникет записывает коды билетов в порядке прохода. Каждый честный билет проходит дважды, на вход и на выход, поэтому код, который встретился только один раз, подозрителен. Напишите функцию `first_single(codes)`, которая возвращает первый по порядку код, встретившийся в списке только один раз, или `None`, если таких кодов нет. Список бывает длинным, поэтому пересчитывать его заново для каждого кода не нужно: хватит одного словаря.',
    'A turnstile records ticket codes in the order people pass. Every honest ticket passes twice, in and out, so a code that occurs exactly once is suspicious. Write a function `first_single(codes)` that returns the first code in the list that occurs exactly once, or `None` if there is no such code. The list can be long, so there is no need to count it again for every code: one dictionary is enough.'),
  starter: 'def first_single(codes):\n    ...\n\n\nprint(first_single([7, 3, 7, 5, 3, 9]))   # 5\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'first_single', cases: [
      { args: [[7, 3, 7, 5, 3, 9]], expect: 5 },
      { args: [[1, 1]], expect: null },
      { args: [[]], expect: null },
    ] },
    { kind: 'property', id: 'random', fn: 'first_single', ref: SINGLE_REF, gen: 'def gen(rng, i):\n    return [[rng.randint(1, 8) for _ in range(rng.randint(0, 12))]]\n', count: 100 },
  ],
  pass: [
    SINGLE_REF,
    'def first_single(codes):\n    seen = {}\n    for c in codes:\n        seen[c] = c in seen\n    for c in codes:\n        if not seen[c]:\n            return c\n    return None\n',
  ],
  fail: [
    // The last single code instead of the first one.
    SINGLE_REF.replace('    for c in codes:\n        if count[c] == 1:', '    for c in reversed(codes):\n        if count[c] == 1:'),
    // Compares each code only with its neighbour.
    'def first_single(codes):\n    for i, c in enumerate(codes):\n        if (i == 0 or codes[i - 1] != c) and (i == len(codes) - 1 or codes[i + 1] != c):\n            return c\n    return None\n',
  ],
};

// ── beyond: graphlib ──

const ORDER_CHECK = 'def check(args, got, expected):\n    deps = args[0]\n    steps = set(deps)\n    for need in deps.values():\n        steps.update(need)\n    if not isinstance(got, (list, tuple)) or sorted(map(str, got)) != sorted(steps):\n        return False\n    pos = {s: k for k, s in enumerate(got)}\n    for s, need in deps.items():\n        for n in need:\n            if pos[n] > pos[s]:\n                return False\n    return True\n';
const DAG_GEN = 'def gen(rng, i):\n    n = rng.randint(1, 8)\n    names = ["s" + str(k) for k in range(n)]\n    rng.shuffle(names)\n    deps = {}\n    for k in range(n):\n        if rng.random() < 0.8:\n            deps[names[k]] = [names[j] for j in range(k) if rng.random() < 0.35]\n    return [deps]\n';
const BUILD_REF = 'from graphlib import TopologicalSorter\n\n\ndef build_order(deps):\n    return list(TopologicalSorter(deps).static_order())\n';

export const P3_BUILD: CsTask = {
  id: 'csintro.exam.part3.build',
  title: bi('Порядок сборки', 'The build order'),
  prompt: bi(
    'Этого не было в курсе. Программа сборки хранит зависимости словарём: каждому шагу соответствует список шагов, которые нужно сделать до него. Шаг может встречаться только в списках, без своей строки в словаре. Напишите функцию `build_order(deps)`, которая возвращает список всех шагов в таком порядке, что каждый шаг стоит после всех шагов, нужных ему. Подходящих порядков бывает несколько, и засчитывается любой. Воспользуйтесь модулем стандартной библиотеки `graphlib`: его справка открыта в просмотрщике документации.',
    'This was not in the course. A build program keeps the dependencies as a dictionary: each step maps to the list of steps that must be done before it. A step may appear only in the lists, without an entry of its own in the dictionary. Write a function `build_order(deps)` that returns the list of all the steps in an order where each step comes after all the steps it needs. There may be several suitable orders, and any of them counts. Use the standard library module `graphlib`: its page is open in the documentation viewer.'),
  starter: 'def build_order(deps):\n    ...\n\n\nprint(build_order({"test": ["compile"], "compile": ["fetch"], "pack": ["compile"]}))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'build_order', compare: { checker: ORDER_CHECK }, cases: [
      { args: [{ test: ['compile'], compile: ['fetch'], pack: ['compile'] }], expect: null },
      { args: [{ a: [] }], expect: null },
      { args: [{}], expect: null },
    ] },
    { kind: 'property', id: 'random', fn: 'build_order', ref: BUILD_REF, compare: { checker: ORDER_CHECK }, gen: DAG_GEN, count: 80 },
  ],
  pass: [
    BUILD_REF,
    'def build_order(deps):\n    order = []\n    done = set()\n\n    def visit(s):\n        if s in done:\n            return\n        done.add(s)\n        for n in deps.get(s, []):\n            visit(n)\n        order.append(s)\n\n    for s in list(deps):\n        visit(s)\n    return order\n',
  ],
  fail: [
    'def build_order(deps):\n    return list(deps)\n',
    // Reversed: every step before what it needs.
    'from graphlib import TopologicalSorter\n\n\ndef build_order(deps):\n    return list(TopologicalSorter(deps).static_order())[::-1]\n',
  ],
};

const WAVES_REF = 'from graphlib import TopologicalSorter\n\n\ndef waves(deps):\n    ts = TopologicalSorter(deps)\n    ts.prepare()\n    out = []\n    while ts.is_active():\n        ready = ts.get_ready()\n        out.append(sorted(ready))\n        ts.done(*ready)\n    return out\n';

export const P3_WAVES: CsTask = {
  id: 'csintro.exam.part3.waves',
  title: bi('Волны работ', 'Waves of work'),
  prompt: bi(
    'Этого не было в курсе. Бригада ремонтирует квартиру, и зависимости работ записаны словарём: каждой работе соответствует список работ, которые нужно закончить до неё. Работа может встречаться только в списках, без своей строки в словаре. Бригада работает волнами: в первую волну идут все работы, которым ничего не нужно, а в каждую следующую — все работы, для которых закончено всё нужное. Напишите функцию `waves(deps)`, которая возвращает список волн, где каждая волна — список работ по алфавиту. Воспользуйтесь модулем стандартной библиотеки `graphlib`: его справка открыта в просмотрщике документации.',
    'This was not in the course. A crew is renovating a flat, and the dependencies of the jobs are written as a dictionary: each job maps to the list of jobs that must be finished before it. A job may appear only in the lists, without an entry of its own in the dictionary. The crew works in waves: the first wave takes every job that needs nothing, and each next wave takes every job whose needs are all finished. Write a function `waves(deps)` that returns the list of waves, each wave a list of jobs in alphabetical order. Use the standard library module `graphlib`: its page is open in the documentation viewer.'),
  starter: 'def waves(deps):\n    ...\n\n\nprint(waves({"paint": ["plaster"], "plaster": ["wiring", "pipes"], "floor": ["pipes"]}))\n# [["pipes", "wiring"], ["floor", "plaster"], ["paint"]]\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'waves', cases: [
      { args: [{ paint: ['plaster'], plaster: ['wiring', 'pipes'], floor: ['pipes'] }], expect: [['pipes', 'wiring'], ['floor', 'plaster'], ['paint']] },
      { args: [{}], expect: [] },
    ] },
    { kind: 'property', id: 'random', fn: 'waves', ref: WAVES_REF, gen: DAG_GEN, count: 80 },
  ],
  pass: [
    WAVES_REF,
    'def waves(deps):\n    need = {}\n    for s, ns in deps.items():\n        need.setdefault(s, set()).update(ns)\n        for n in ns:\n            need.setdefault(n, set())\n    done = set()\n    out = []\n    while len(done) < len(need):\n        wave = sorted(s for s in need if s not in done and need[s] <= done)\n        out.append(wave)\n        done.update(wave)\n    return out\n',
  ],
  fail: [
    // Everything in one wave.
    'def waves(deps):\n    steps = set(deps)\n    for ns in deps.values():\n        steps.update(ns)\n    return [sorted(steps)] if steps else []\n',
    // Waves without sorting inside.
    WAVES_REF.replace('out.append(sorted(ready))', 'out.append(list(ready)[::-1])'),
  ],
};

export const PART3_TASKS: CsTask[] = [P3_GROUPS, P3_WITHIN, P3_MERGE, P3_WEIGHT, P3_TYPED, P3_SINGLE, P3_BUILD, P3_WAVES];

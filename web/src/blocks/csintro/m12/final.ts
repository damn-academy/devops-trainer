// The final lesson of module 12 (csintro.m12.final): a quiz of five items on
// the whole module, and the placement items of the module (the key one is
// breadth-first search solved in an editor).

import { bi } from '../../../core/i18n';
import type { BugfindItem, Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, placeCode, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';
import { PLACE_BFS } from './tasks';

export const SEEN_BUG: BugfindItem = {
  id: 'csintro.m12.qf-bug',
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Поиск в ширину на графе с циклами раскрывает одни и те же вершины по многу раз, а если цель недостижима, не останавливается вовсе. В какой строке ошибка?', 'Breadth-first search on a graph with cycles expands the same vertices many times, and if the goal cannot be reached, it never stops at all. Which line has the bug?'),
  code: 'def hops(graph, start, goal):\n    dist = {start: 0}\n    q = deque([start])\n    while q:\n        v = q.popleft()\n        if v == goal:\n            return dist[v]\n        for u in graph[v]:\n            if u not in q:\n                dist[u] = dist[v] + 1\n                q.append(u)\n    return -1',
  bug: [9],
  why: {
    9: bi('Проверка смотрит, стоит ли сосед в очереди сейчас, а не видели ли его раньше. Вершина, которая уже ушла из очереди, попадает в неё снова. Нужно проверять `if u not in dist`: словарь расстояний помнит все увиденные вершины.', 'The check looks at whether the neighbour is in the queue now, not whether it has been seen before. A vertex that has already left the queue gets into it again. The check should be `if u not in dist`: the dictionary of distances remembers all vertices seen.'),
    5: bi('Эта строка верна: поиск в ширину берёт вершины из начала очереди.', 'This line is correct: breadth-first search takes vertices from the front of the queue.'),
    10: bi('Эта строка верна: сосед лежит на один перегон дальше текущей вершины.', 'This line is correct: the neighbour is one stretch farther than the current vertex.'),
  },
  concepts: ['csintro.bfs'],
};

export const FINAL_QUIZ: QuizItem[] = [
  predict('csintro.m12.qf-dfs', bi('Программа выполняет поиск в глубину с явным стеком. Что она напечатает?', 'The program runs depth-first search with an explicit stack. What will it print?'),
    'g = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": []}\nseen = {"A"}\nstack = ["A"]\norder = []\nwhile stack:\n    v = stack.pop()\n    order.append(v)\n    for u in g[v]:\n        if u not in seen:\n            seen.add(u)\n            stack.append(u)\nprint(" ".join(order))\n',
    {
      options: options(
        ['A C D B', bi('После A в стек кладутся B и C, и с верха первой уходит C, которая кладёт D; D уходит раньше B, потому что легла позже.', 'After A, B and C go onto the stack, and C leaves the top first and puts D on; D leaves before B because it was put on later.')],
        ['A B C D', bi('Так шёл бы поиск в ширину с очередью. Стек отдаёт последнюю положенную вершину.', 'That is how breadth-first search with a queue would go. A stack gives out the vertex put on last.')],
        ['A B D C', bi('Так обходила бы рекурсия, которая сразу уходит в первого соседа. Здесь оба соседа A сначала кладутся в стек, и с верха лежит C.', 'That is how recursion that goes straight into the first neighbour would walk. Here both neighbours of A are first put on the stack, and C is on top.')],
      ),
      concepts: ['csintro.dfs', 'csintro.stack'],
    }),
  SEEN_BUG,
  {
    id: 'csintro.m12.qf-match',
    kind: 'match',
    prompt: bi('Сопоставьте вопрос трамвайной службы с алгоритмом, который отвечает на него.', 'Match each question of the tram service with the algorithm that answers it.'),
    pairs: [
      { id: 'a', left: bi('Как доехать с наименьшим числом перегонов', 'How to travel with the fewest stretches'), right: bi('поиск в ширину', 'breadth-first search'), why: bi('Волна по слоям впервые приходит в вершину по пути с наименьшим числом рёбер.', 'The wave by layers first comes to a vertex along the path with the fewest edges.') },
      { id: 'b', left: bi('Сколько минут занимает самый быстрый путь', 'How many minutes the fastest way takes'), right: bi('алгоритм Дейкстры', 'Dijkstra’s algorithm'), why: bi('Алгоритм Дейкстры раскрывает вершины по возрастанию расстояния и учитывает веса.', 'It expands vertices in increasing order of distance and takes weights into account.') },
      { id: 'c', left: bi('Распадётся ли сеть, если закрыть перегон', 'Whether the network splits if a stretch is closed'), right: bi('поиск в глубину', 'depth-first search'), why: bi('Достаточно обойти всё достижимое из одного конца перегона и посмотреть, встретился ли другой.', 'It is enough to walk everything reachable from one end of the stretch and see whether the other one was met.') },
      { id: 'd', left: bi('Быстро найти путь сборщика, зная, где цель', 'Find the picker’s path fast, knowing where the goal is'), right: bi('A*', 'A*'), why: bi('Оценка оставшегося пути направляет поиск к цели.', 'The estimate of the remaining path steers the search towards the goal.') },
    ],
    concepts: ['csintro.bfs', 'csintro.dfs', 'csintro.dijkstra', 'csintro.a-star'],
  } as QuizItem,
  mcq('csintro.m12.qf-store', bi('В графе дорог страны 100 000 перекрёстков, и у каждого около четырёх дорог. Как его хранить для поиска пути?', 'A country’s road graph has 100,000 junctions, each with about four roads. How should it be kept for path search?'),
    options(
      [bi('Списком смежности', 'As an adjacency list'), bi('Список смежности хранит около 400 000 записей и сразу выдаёт соседей вершины.', 'It keeps about 400,000 entries and gives out a vertex’s neighbours at once.')],
      [bi('Матрицей смежности', 'As an adjacency matrix'), bi('Матрица заняла бы 10¹⁰ клеток, и почти все они были бы пустыми.', 'The matrix would take 10¹⁰ cells, almost all empty.')],
      [bi('Списком всех путей', 'As a list of all paths'), bi('Путей астрономически много: их никто не хранит.', 'There is an astronomical number of paths: nobody keeps them.')],
    ), { concepts: ['csintro.adjacency-list', 'csintro.adjacency-matrix'] }),
  mcq('csintro.m12.qf-weights', bi('На каком графе алгоритм Дейкстры может дать неверный ответ?', 'On which graph can Dijkstra’s algorithm give a wrong answer?'),
    options(
      [bi('На графе, где есть ребро с отрицательным весом', 'On a graph with an edge of negative weight'), bi('Доказательство окончательности расстояния опирается на неотрицательные веса.', 'The proof that a distance is final relies on non-negative weights.')],
      [bi('На графе с циклами', 'On a graph with cycles'), bi('Циклы с неотрицательными весами ему не мешают.', 'Cycles with non-negative weights do not bother it.')],
      [bi('На графе, где у всех рёбер одинаковый вес', 'On a graph where all edges have the same weight'), bi('На таком графе алгоритм Дейкстры находит путь той же длины, что и поиск в ширину, и ответ верен.', 'On such a graph Dijkstra’s algorithm finds a path of the same length as breadth-first search, and the answer is right.')],
    ), { concepts: ['csintro.dijkstra', 'csintro.weighted-graph'] }),
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  mcq('csintro.m12.pl-q-algo', bi('Нужно найти путь с наименьшим числом пересадок в сети метро, где все перегоны считаются одинаковыми. Какой алгоритм самый простой из подходящих?', 'One needs the path with the fewest changes in a metro network where all stretches count as equal. Which algorithm is the simplest suitable one?'),
    options(
      [bi('Поиск в ширину', 'Breadth-first search'), bi('Когда все рёбра одинаковы, поиск в ширину находит путь с наименьшим числом рёбер за O(V + E).', 'When all edges are equal, it finds the path with the fewest edges in O(V + E).')],
      [bi('Поиск в глубину', 'Depth-first search'), bi('Поиск в глубину находит какой-нибудь путь, но не обязательно кратчайший.', 'It finds some path, not necessarily the shortest.')],
      [bi('Проверить все пути подряд', 'Try all paths one by one'), bi('Путей экспоненциально много, а задача решается за линейное время.', 'There are exponentially many paths, while the problem is solved in linear time.')],
    ), { concepts: ['csintro.bfs'] }),
  mcq('csintro.m12.pl-q-heap', bi('Зачем алгоритму Дейкстры куча?', 'Why does Dijkstra’s algorithm need a heap?'),
    options(
      [bi('Чтобы быстро выбирать на фронте поиска вершину с наименьшим расстоянием', 'To take the vertex with the smallest distance from the frontier quickly'), bi('Куча отдаёт наименьший элемент за O(log n), и просматривать весь фронт поиска не нужно.', 'A heap gives out the smallest element in O(log n) instead of a scan of the whole frontier.')],
      [bi('Чтобы хранить граф', 'To keep the graph'), bi('Граф хранится списком смежности, а куча хранит фронт поиска.', 'The graph is kept as an adjacency list, and the heap keeps the frontier.')],
      [bi('Чтобы восстанавливать путь', 'To restore the path'), bi('Путь восстанавливают по записям «откуда пришли».', 'The path is restored from the “came from” records.')],
    ), { concepts: ['csintro.dijkstra', 'csintro.heap'] }),
];

export const M12_PLACEMENT: PlacementTask[] = [
  placeCode(PLACE_BFS, { id: 'csintro.m12.pl-bfs', level: 'intermediate', key: true, concepts: ['csintro.bfs'] }),
  { id: 'csintro.m12.pl-algo', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.bfs'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m12.pl-heap', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.dijkstra'], item: PLACEMENT_QUIZ[1] },
];

export const FINAL: Lesson = {
  id: 'csintro.m12.final',
  block: 'csintro',
  title: bi('Итог модуля 12', 'Module 12 summary'),
  summary: bi('В квизе по всему модулю нужно предсказать порядок поиска в глубину, найти ошибку в поиске в ширину, подобрать алгоритм к вопросу трамвайной службы, выбрать запись графа и назвать граф, на котором алгоритм Дейкстры ошибается.', 'In the quiz on the whole module you predict the order of depth-first search, find a bug in breadth-first search, match an algorithm to a question of the tram service, choose how to store a graph and name the graph on which Dijkstra’s algorithm goes wrong.'),
  introduces: [],
  uses: uses('graph', 'vertex-edge', 'directed-graph', 'weighted-graph', 'adjacency-list', 'adjacency-matrix', 'path', 'bfs', 'dfs', 'shortest-path', 'dijkstra', 'heuristic', 'a-star', 'queue', 'stack', 'heap'),
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.dijkstra1959], en: [R.dijkstra1959] },
  sections: [
    text('recap',
      'В этом модуле вы описали трамвайную сеть графом и сохранили его списком смежности. Поиск в ширину идёт волной с очередью и находит путь с наименьшим числом рёбер. Поиск в глубину уходит по одной дороге со стеком и отвечает, что достижимо и распадётся ли сеть. Алгоритм Дейкстры берёт вершины из кучи по возрастанию расстояния и находит кратчайший путь во взвешенном графе, если веса неотрицательны. A* добавляет к расстоянию оценку оставшегося пути и раскрывает меньше вершин, а пока оценка не завышает остаток, кратчайший путь сохраняется. Пять вопросов ниже проверяют всё это вместе.',
      'In this module you described the tram network as a graph and kept it as an adjacency list. Breadth-first search goes in a wave with a queue and finds the path with the fewest edges. Depth-first search follows one road with a stack and answers what is reachable and whether the network splits. Dijkstra’s algorithm takes vertices from a heap in increasing order of distance and finds the shortest path in a weighted graph if the weights are non-negative. A* adds an estimate of the remaining path to the distance and expands fewer vertices, and while the estimate does not overstate the remainder, the shortest path is kept. The five questions below check all of this together.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};

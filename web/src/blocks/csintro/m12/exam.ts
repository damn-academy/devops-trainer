// The exam of module 12 (csintro.exam.m12): a shortest path written with
// hidden tests (critical, 30), the choice of an algorithm for a question
// (critical, 20), the order in which a search visits vertices (20), the cost
// and the storage of a graph (20) and a priority queue with heapq from the
// documentation (beyond, 10), plus an "explain" question. Every task has
// alternatives, so a retake draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTab, examTask, mcq, options, predict } from '../shared';
import { EXAM_HEAP_A, EXAM_HEAP_B, EXAM_SP_A, EXAM_SP_B, EXAM_TASKS } from './tasks';

const ORDER_G = 'g = {"S": ["A", "B"], "A": ["S", "C", "D"], "B": ["S", "D"], "C": ["A"], "D": ["A", "B", "E"], "E": ["D"]}\n';

export const EXAM_QUIZ: QuizItem[] = [
  mcq('csintro.exam.m12.e-choice-a', bi('Курьерская служба знает время проезда по каждой улице города (от 1 до 15 минут) и хочет для каждого заказа самый быстрый маршрут от склада. Какой алгоритм выбрать?', 'A courier service knows the travel time of every street of the city (from 1 to 15 minutes) and wants the fastest route from the depot for every order. Which algorithm should be chosen?'),
    options(
      [bi('Алгоритм Дейкстры', 'Dijkstra’s algorithm'), bi('Веса разные и неотрицательные, а нужен путь наименьшей суммарной длины.', 'The weights differ and are non-negative, and the path of smallest total length is needed.')],
      [bi('Поиск в ширину', 'Breadth-first search'), bi('Поиск в ширину находит путь с наименьшим числом улиц, а не самый быстрый.', 'It finds the path with the fewest streets, not the fastest.')],
      [bi('Поиск в глубину', 'Depth-first search'), bi('Поиск в глубину находит какой-нибудь путь, обычно не кратчайший.', 'It finds some path, usually not the shortest.')],
    ), { concepts: ['csintro.dijkstra', 'csintro.shortest-path'] }),
  mcq('csintro.exam.m12.e-choice-b', bi('Администратор хочет проверить, что с главной страницы сайта по ссылкам можно добраться до каждой страницы. Длина пути не важна. Какой алгоритм самый простой из подходящих?', 'An administrator wants to check that every page of a site can be reached by links from its home page. The length of the path does not matter. Which algorithm is the simplest suitable one?'),
    options(
      [bi('Поиск в глубину от главной страницы', 'Depth-first search from the home page'), bi('Поиск в глубину обходит всё достижимое за O(V + E), и останется сравнить число посещённых страниц с общим числом страниц.', 'It walks everything reachable in O(V + E), and it remains to compare the number of pages visited with the total number of pages.')],
      [bi('Алгоритм Дейкстры от каждой страницы', 'Dijkstra’s algorithm from every page'), bi('Расстояния здесь не нужны, а запуск от каждой страницы многократно дороже.', 'Distances are not needed here, and a run from every page is many times more expensive.')],
      [bi('A* с манхэттенским расстоянием', 'A* with the Manhattan distance'), bi('У страниц сайта нет координат, и цели в этой задаче нет.', 'The pages of a site have no coordinates, and the problem has no goal.')],
    ), { concepts: ['csintro.dfs'] }),
  predict('csintro.exam.m12.e-order-a', bi('В каком порядке поиск в ширину берёт вершины из очереди?', 'In what order does breadth-first search take the vertices from the queue?'),
    'from collections import deque\n\n' + ORDER_G + 'seen = {"S"}\nq = deque(["S"])\norder = []\nwhile q:\n    v = q.popleft()\n    order.append(v)\n    for u in g[v]:\n        if u not in seen:\n            seen.add(u)\n            q.append(u)\nprint(" ".join(order))\n',
    {
      options: options(
        ['S A B C D E', bi('Сначала из очереди уходят соседи S, то есть A и B, затем новые соседи A, то есть C и D, и последней уходит вершина E, соседняя с D.', 'First the neighbours of S, A and B, then the new neighbours of A, C and D, and last E, the neighbour of D.')],
        ['S A C D B E', bi('Так шёл бы поиск в глубину. Очередь отдаёт вершины в том порядке, в каком их увидели.', 'That is how depth-first search would go. A queue gives vertices out in the order they were seen.')],
        ['S A B D C E', bi('C увидели раньше D, из списка соседей A, поэтому C и уходит из очереди раньше.', 'C was seen before D, from the neighbour list of A, so C leaves the queue earlier.')],
      ),
      concepts: ['csintro.bfs'],
    }),
  predict('csintro.exam.m12.e-order-b', bi('В каком порядке рекурсивный поиск в глубину посещает вершины?', 'In what order does recursive depth-first search visit the vertices?'),
    ORDER_G + 'order = []\n\n\ndef visit(v):\n    order.append(v)\n    for u in g[v]:\n        if u not in order:\n            visit(u)\n\n\nvisit("S")\nprint(" ".join(order))\n',
    {
      options: options(
        ['S A C D B E', bi('Из S в A, из A в C; у C новых соседей нет, поиск возвращается в A и идёт в D, оттуда в B, а после возврата из B идёт в E.', 'From S to A, from A to C; C has no new neighbours, so the search returns to A and goes to D, from there to B, and after returning from B, to E.')],
        ['S A B C D E', bi('Так шёл бы поиск в ширину, слоями.', 'That is how breadth-first search would go, layer by layer.')],
        ['S A C D E B', bi('Соседи D просматриваются в порядке списка: A, B, E, поэтому B посещается раньше E.', 'The neighbours of D are looked at in the order of the list: A, B, E, so B is visited before E.')],
      ),
      concepts: ['csintro.dfs', 'csintro.recursion'],
    }),
  mcq('csintro.exam.m12.e-cost-a', bi('Граф из 10 000 вершин и 30 000 рёбер хранится матрицей смежности. Сколько клеток просмотрит поиск в ширину, обходя весь граф?', 'A graph of 10,000 vertices and 30,000 edges is kept as an adjacency matrix. How many cells will breadth-first search look at while walking the whole graph?'),
    options(
      [bi('Около 10⁸', 'About 10⁸'), bi('Для каждой вершины просматривается вся её строка из 10 000 клеток: 10 000 × 10 000.', 'For each vertex its whole row of 10,000 cells is looked at: 10,000 × 10,000.')],
      [bi('Около 70 000', 'About 70,000'), bi('Так было бы со списком смежности: V + 2E. Матрица хранит и отсутствующие рёбра.', 'That would be so with an adjacency list: V + 2E. A matrix keeps the missing edges too.')],
      [bi('Около 30 000', 'About 30,000'), bi('Каждое ребро записано в матрице дважды, а кроме рёбер просматриваются и пустые клетки.', 'Each edge is recorded in the matrix twice, and besides the edges the empty cells are looked at too.')],
    ), { concepts: ['csintro.adjacency-matrix', 'csintro.bfs'] }),
  mcq('csintro.exam.m12.e-cost-b', bi('Почему A* с допустимой эвристикой находит тот же по длине путь, что алгоритм Дейкстры, но раскрывает меньше вершин?', 'Why does A* with an admissible heuristic find a path of the same length as Dijkstra’s algorithm but expand fewer vertices?'),
    options(
      [bi('Оценка откладывает вершины в стороне от цели, но никогда не завышает остаток', 'The estimate puts off vertices to the side of the goal but never overstates the remainder'), bi('Вершины, далёкие от цели, получают большую сумму и часто не раскрываются вовсе, а кратчайший путь при этом сохраняется.', 'Vertices far from the goal get a large sum and often are not expanded at all, while the shortest path is not lost.')],
      [bi('A* не проверяет соседей вершины', 'A* does not check a vertex’s neighbours'), bi('Проверяет: A* раскрывает вершины так же, как алгоритм Дейкстры, только в другом порядке.', 'It does: it expands vertices just like Dijkstra’s algorithm, only in a different order.')],
      [bi('A* хранит граф матрицей', 'A* keeps the graph as a matrix'), bi('Способ хранения графа не меняет порядка раскрытия.', 'The way the graph is kept does not change the order of expansion.')],
    ), { concepts: ['csintro.a-star', 'csintro.heuristic'] }),
];

const quizTask = (id: string, pool: string, weight: number, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', ...(critical ? { critical: true } : {}), item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_M12: Exam = {
  id: 'csintro.exam.m12',
  block: 'csintro',
  title: bi('Экзамен модуля 12', 'Module 12 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы найти кратчайший путь в графе, выбрать алгоритм под вопрос, предсказать порядок обхода и оценить стоимость поиска. Код пишется в редакторах над списком заданий; проверка запускает его на скрытых тестах, поэтому решение, подогнанное под пример, не пройдёт. Одно задание выходит за пределы курса: его нужно решить по документации Python. Два задания, кратчайший путь и выбор алгоритма, обязательны: без них экзамен не засчитывается, даже если остальные задания решены. Для зачёта нужно набрать 70 баллов из 100.',
    'The exam checks whether you can find the shortest path in a graph, choose an algorithm for a question, predict the order of a walk and estimate the cost of a search. Code is written in the editors above the list of tasks; the check runs it on hidden tests, so a solution fitted to an example will not pass. One task goes beyond the course: you solve it from the Python documentation. Two tasks are required, the shortest path and the choice of an algorithm: without them the exam does not count, even if the rest are solved. To pass you need 70 points out of 100.'),
  minutes: 50,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(EXAM_TASKS),
  tasks: [
    examTask(EXAM_SP_A, { weight: 30, critical: true, pool: 'path', prompt: EXAM_SP_A.prompt, concepts: ['csintro.dijkstra'] }),
    examTask(EXAM_SP_B, { weight: 30, critical: true, pool: 'path', prompt: EXAM_SP_B.prompt, concepts: ['csintro.bfs'] }),
    quizTask('csintro.exam.m12.e-choice-a', 'choice', 20, true),
    quizTask('csintro.exam.m12.e-choice-b', 'choice', 20, true),
    quizTask('csintro.exam.m12.e-order-a', 'order', 20),
    quizTask('csintro.exam.m12.e-order-b', 'order', 20),
    quizTask('csintro.exam.m12.e-cost-a', 'cost', 20),
    quizTask('csintro.exam.m12.e-cost-b', 'cost', 20),
    examTask(EXAM_HEAP_A, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_HEAP_A.prompt, solutionTokens: ['heappush', 'count'] }),
    examTask(EXAM_HEAP_B, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_HEAP_B.prompt, solutionTokens: ['heappush', 'count'] }),
  ],
  explain: [
    {
      id: 'csintro.m12.x-bfs',
      prompt: bi('Поиск в ширину находит путь с наименьшим числом рёбер, а на взвешенном графе тот же код находит неверный самый быстрый путь. Объясните, почему поиск в ширину прав на невзвешенном графе и что меняет алгоритм Дейкстры, чтобы учесть веса.', 'Breadth-first search finds the path with the fewest edges, while on a weighted graph the same code finds a wrong fastest path. Explain why breadth-first search is right on an unweighted graph and what Dijkstra’s algorithm changes to take weights into account.'),
      keyPoints: [
        bi('Очередь отдаёт вершины слоями: все вершины на расстоянии k рёбер раскрываются раньше вершин на расстоянии k + 1.', 'The queue gives out vertices in layers: all vertices at a distance of k edges are expanded before those at a distance of k + 1.'),
        bi('Поэтому в каждую вершину поиск впервые приходит по пути с наименьшим числом рёбер.', 'So the search first comes to every vertex along the path with the fewest edges.'),
        bi('С весами путь из большего числа коротких рёбер может быть короче, и порядок «по слоям» перестаёт совпадать с порядком по расстоянию.', 'With weights a path of more short edges may be shorter, and the order by layers no longer matches the order by distance.'),
        bi('Алгоритм Дейкстры берёт из кучи вершину с наименьшим известным расстоянием и улучшает расстояния соседей; при неотрицательных весах взятое расстояние окончательное.', 'Dijkstra’s algorithm takes from a heap the vertex with the smallest known distance and improves the neighbours’ distances; with non-negative weights the distance taken is final.'),
      ],
    },
  ],
};

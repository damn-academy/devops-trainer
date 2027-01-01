// Lesson 12.2 «Поиск в ширину» (csintro.bfs): the passenger's question of
// the fewest stretches, paths, the wave from the start with a queue, why the
// first time a vertex is reached is by the fewest edges, the graph search
// model in breadth-first mode, and the BFS path task with the panel that
// replays the learner's own search.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { howto, mcq, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { graphsearch } from './models/graphsearch';
import { R } from './refs';
import { BFS, searched } from './tasks';

export const L2_QUIZ: QuizItem[] = [
  predict('csintro.m12.q2-order', bi('В каком порядке поиск в ширину берёт вершины из очереди? Соседи перечислены в списках в том порядке, в каком их просматривают.', 'In what order does breadth-first search take the vertices from the queue? The neighbours are listed in the order in which they are looked at.'),
    'from collections import deque\n\ng = {"A": ["B", "C"], "B": ["A", "D"], "C": ["A", "E"], "D": ["B", "F"], "E": ["C"], "F": ["D"]}\nseen = {"A"}\nq = deque(["A"])\norder = []\nwhile q:\n    v = q.popleft()\n    order.append(v)\n    for u in g[v]:\n        if u not in seen:\n            seen.add(u)\n            q.append(u)\nprint(" ".join(order))\n',
    {
      options: options(
        ['A B C D E F', bi('Первой берётся вершина A, потом её соседи B и C, потом ещё не виденные соседи B и C, то есть D и E, и последней F: волна идёт по слоям.', 'First vertex A, then its neighbours B and C, then the neighbours of B and C not yet seen, D and E, and F last: the wave goes layer by layer.')],
        ['A B D F C E', bi('Так шёл бы обход, который уходит по одной дороге до конца. Очередь отдаёт вершины в порядке, в каком их увидели.', 'That is how a walk that follows one road to the end would go. A queue gives the vertices out in the order they were seen.')],
        ['A C E B D F', bi('Соседи A просматриваются в порядке списка, B раньше C, поэтому B попадает в очередь первым.', 'The neighbours of A are looked at in the order of the list, B before C, so B enters the queue first.')],
      ),
      concepts: ['csintro.bfs'],
    }),
  mcq('csintro.m12.q2-why', bi('Почему поиск в ширину находит путь с наименьшим числом рёбер?', 'Why does breadth-first search find the path with the fewest edges?'),
    options(
      [bi('Он раскрывает все вершины на расстоянии k рёбер раньше любой вершины на расстоянии k + 1', 'It expands all vertices at a distance of k edges before any vertex at a distance of k + 1'), bi('Очередь отдаёт вершины слоями, поэтому вершину впервые достигают по самому короткому по числу рёбер пути.', 'The queue gives vertices out in layers, so a vertex is first reached along the path that is shortest in edges.')],
      [bi('Он перебирает все пути и выбирает лучший', 'It goes through all paths and picks the best'), bi('Он посещает каждую вершину один раз и путей не перебирает.', 'It visits each vertex once and does not go through paths.')],
      [bi('Он выбирает рёбра с наименьшим весом', 'It picks the edges of smallest weight'), bi('Веса поиск в ширину не учитывает: для него все рёбра одинаковы.', 'Breadth-first search ignores weights: to it all edges are alike.')],
    ), { concepts: ['csintro.bfs', 'csintro.path'] }),
  mcq('csintro.m12.q2-cost', bi('Сколько стоит поиск в ширину на графе из V вершин и E рёбер, хранящемся списком смежности?', 'How much does breadth-first search cost on a graph of V vertices and E edges kept as an adjacency list?'),
    options(
      [bi('O(V + E)', 'O(V + E)'), bi('Каждая вершина попадает в очередь не больше одного раза, и список соседей каждой вершины просматривается один раз, а всего записей в списках 2E.', 'Each vertex enters the queue at most once, and the neighbour list of each is looked at once; there are 2E entries in the lists in all.')],
      [bi('O(V²)', 'O(V²)'), bi('Столько стоил бы поиск с матрицей смежности, где для каждой вершины просматривается целая строка.', 'That would be the cost with an adjacency matrix, where a whole row is looked at for each vertex.')],
      [bi('O(V · E)', 'O(V · E)'), bi('Рёбра не просматриваются заново для каждой вершины: каждая запись списков просматривается один раз.', 'The edges are not looked at again for each vertex: each entry of the lists is seen once.')],
    ), { concepts: ['csintro.bfs', 'csintro.adjacency-list'] }),
];

export const L2: Lesson = {
  id: 'csintro.bfs',
  block: 'csintro',
  title: bi('Поиск в ширину', 'Breadth-first search'),
  summary: bi(
    'Пассажиру нужен маршрут с наименьшим числом перегонов. Поиск в ширину расходится от стартовой остановки волной, захватывая сначала всех её соседей, потом соседей соседей, и хранит волну в очереди из модуля 11. На модели «Поиск на графе» видно, как волна расходится по карте слоями. Потом вы напишете поиск в ширину сами и посмотрите, как ваша функция раскрывает вершины на той же карте.',
    'A passenger needs the route with the fewest stretches. Breadth-first search spreads from the start stop in a wave, reaching first all its neighbours, then the neighbours’ neighbours, and keeps the wave in a queue from module 11. The model “Graph search” shows the wave spreading over the map in layers. Then you will write breadth-first search yourself and watch how your function expands the vertices on the same map.'),
  introduces: ['csintro.path', 'csintro.bfs'],
  uses: uses('graph', 'vertex-edge', 'adjacency-list', 'queue', 'dictionary', 'set', 'big-o', 'while-loop', 'function'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.pyDeque, R.redBlob], en: [R.pyDeque, R.redBlob] },
  sections: [
    text('hook',
      'Пассажир стоит на Вокзале и хочет доехать до Аэропорта, сделав как можно меньше перегонов: на каждой остановке трамвай тратит время, а пассажир с чемоданом не любит пересаживаться. Последовательность вершин графа, в которой каждые две соседние соединены ребром, называют **путём**, а длиной пути пока будем считать число его рёбер. Нужен путь наименьшей длины, а путей от Вокзала до Аэропорта десятки.',
      'A passenger stands at the Station and wants to get to the Airport in as few stretches as possible: the tram loses time at every stop, and a passenger with a suitcase does not like changing. A sequence of vertices of a graph in which every two neighbours are joined by an edge is called a **path**, and for now we take the length of a path to be the number of its edges. The path of smallest length is needed, and there are dozens of paths from the Station to the Airport.',
      'hook'),
    text('wave',
      'Вместо того чтобы перебирать пути, можно разойтись от старта волной. Сначала отметим все остановки, до которых один перегон, потом все, до которых два, и так далее, пока волна не дойдёт до цели. Такой способ называют **поиском в ширину**. Волну удобно держать в очереди из модуля 11. Вершины, которые уже увидели, но чьих соседей ещё не просмотрели, называют фронтом поиска. Поиск берёт вершину из начала очереди, просматривает её соседей, и каждого соседа, которого видит впервые, ставит в конец очереди и запоминает, откуда пришёл. Очередь отдаёт вершины в том порядке, в каком их увидели, поэтому все вершины на расстоянии k рёбер раскрываются раньше вершин на расстоянии k + 1.\n\nИз этого следует главное свойство поиска в ширину: в каждую вершину поиск впервые приходит по пути с наименьшим числом рёбер. Если запоминать для каждой вершины, откуда в неё пришли, путь до цели можно восстановить, пройдя по этим записям от цели назад к старту. Каждая вершина попадает в очередь не больше одного раза, а список соседей каждой вершины просматривается один раз, поэтому поиск в ширину на графе из V вершин и E рёбер стоит O(V + E).',
      'Instead of going through paths, one can spread out from the start in a wave. First mark all stops one stretch away, then all those two stretches away, and so on, until the wave reaches the goal. This is **breadth-first search**. The wave is convenient to keep in a queue from module 11. The vertices already seen but whose neighbours have not yet been looked at are called the frontier. The search takes a vertex from the front of the queue, looks at its neighbours, and puts each neighbour it sees for the first time at the back of the queue, remembering where it came from. The queue gives vertices out in the order they were seen, so all vertices at a distance of k edges are expanded before the vertices at a distance of k + 1.\n\nHence the main property: the search first comes to every vertex along a path with the fewest edges. If for each vertex we remember where we came to it from, the path to the goal can be restored by following these records from the goal back to the start. Each vertex enters the queue at most once, and the neighbour list of each is looked at once, so breadth-first search on a graph of V vertices and E edges costs O(V + E).',
      'explain'),
    text('model-intro',
      'Модель ниже показывает центральную часть трамвайной сети Брегенца из шестнадцати остановок. Пройдите поиск в ширину от Вокзала до Аэропорта по шагам и следите за очередью справа от карты: в каком порядке в неё встают остановки и с какого конца их забирают. Потом выберите другую цель и запустите поиск кнопкой «Пуск».',
      'The model below shows the central part of the tram network of Bregenz, sixteen stops. Go through breadth-first search from the Station to the Airport step by step and watch the queue to the right of the map: in what order the stops join it and from which end they are taken. Then choose another goal and run the search with the Play button.',
      'try'),
    graphsearch('search', { algo: 'bfs', offer: ['bfs'], weighted: false }),
    howto('search-howto',
      'Списки над картой выбирают алгоритм, остановку отправления и цель. «Шаг» выполняет одно действие поиска и подписывает его под картой, «Пуск» выполняет их подряд, «Заново» начинает поиск сначала. Пунктирное кольцо отмечает вершину на фронте поиска, двойное кольцо отмечает вершину, которую раскрывают сейчас, а закрашенная вершина с галочкой уже раскрыта. Число под остановкой показывает, сколько перегонов до неё от старта. Справа показана очередь, и выделенная карточка уйдёт из неё следующей. Ниже находятся счётчик раскрытых вершин и журнал последних действий, в котором самое свежее действие стоит наверху.',
      'The lists above the map choose the algorithm and where to travel from and to. Step performs one action of the search and describes it under the map, Play performs them one after another, Reset starts the search over. A dashed ring marks a vertex in the frontier, a double ring marks the vertex being expanded now, and a filled vertex with a tick has already been expanded. The number under a stop is how many stretches it is from the start. On the right is the queue: the highlighted card will leave it next. Below are the counter of expanded vertices and the log of the latest actions, with the newest on top.'),
    text('model-meaning',
      'Волна расходится от Вокзала кольцами: сначала Рынок, Почта и Порт, потом остановки второго кольца, и числа под остановками растут ровно на единицу от кольца к кольцу. Очередь работает как лента заказов из урока 11.2: новые остановки встают в хвост, а раскрывается та, что ждёт дольше всех. Когда цель впервые попадает в очередь, путь до неё уже известен, и он кратчайший по числу перегонов. Заметьте, что поиск не знает, где цель: он одинаково расходится во все стороны и раскрывает даже остановки, лежащие в стороне, противоположной цели.',
      'The wave spreads from the Station in rings: first Market, Post Office and Harbour, then the stops of the second ring, and the numbers under the stops grow by exactly one from ring to ring. The queue works like the order belt of lesson 11.2: new stops join the back, and the one that has waited longest is expanded. When the goal first enters the queue, the path to it is already known, and it has the fewest stretches. Notice that the search does not know where the goal is: it spreads equally in all directions and expands even the stops that lie on the side opposite to the goal.',
      'explain'),
    text('task-intro',
      'Напишите поиск в ширину. Проверка запустит функцию на 80 случайных графах и примет любой путь, который есть в графе, ведёт от старта к цели и содержит наименьшее число рёбер. Под редактором есть та же модель: когда функция будет готова, нажмите «Мой алгоритм», и модель покажет, в каком порядке ваша функция читала соседей остановок.',
      'Write breadth-first search. The check runs the function on 80 random graphs and counts as correct any path that really exists, leads from the start to the goal and has the fewest edges. Under the editor there is the same model: when the function is ready, press My algorithm, and the model shows in which order your function read the neighbours of the stops.',
      'practice'),
    searched('bfs-task', BFS, { algo: 'bfs', offer: ['bfs'], weighted: false, fn: 'bfs_path' }),
    howto('bfs-task-howto',
      'Кнопка «Мой алгоритм» запускает функцию `bfs_path` из редактора на графе модели, от выбранной остановки отправления до выбранной цели. Граф передаётся словарём соседей, и каждое чтение соседей вершины, `graph[v]`, записывается в журнал. Потом «Шаг» и «Пуск» раскрывают вершины в том порядке, в каком их читала функция, а в конце модель рисует путь, который функция вернула.',
      'The My algorithm button runs the function `bfs_path` from the editor on the model’s graph, from the chosen departure stop to the chosen goal. The graph is passed as a dictionary of neighbours, and every read of a vertex’s neighbours, `graph[v]`, is written to the log. Then Step and Play expand the vertices in the order the function read them, and at the end the model draws the path the function returned.'),
    quiz('exit', L2_QUIZ.map((q) => q.id)),
  ],
};

// Lesson 12.4 «Алгоритм Дейкстры» (csintro.dijkstra): the dispatcher's
// question of the fastest way, the shortest path in a weighted graph,
// Dijkstra's algorithm with a heap as the frontier, distance labels that are
// struck through when improved, the model with weights to drag and stretches
// to close, the history of the twenty-minute design (1956, published 1959),
// the break with a negative weight, and the distances task.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { history, howto, mcq, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { graphsearch } from './models/graphsearch';
import { R } from './refs';
import { DIJKSTRA, searched } from './tasks';

const NEG_SRC = 'import heapq\n\ng = {"A": [["B", 2], ["C", 5]], "B": [["D", 2]], "C": [["B", -4]], "D": []}\ndist = {"A": 0}\nheap = [(0, "A")]\ndone = set()\nwhile heap:\n    d, v = heapq.heappop(heap)\n    if v in done:\n        continue\n    done.add(v)\n    for u, w in g[v]:\n        if u not in done and (u not in dist or d + w < dist[u]):\n            dist[u] = d + w\n            heapq.heappush(heap, (d + w, u))\nprint(dist["B"], dist["D"])\n';

export const L4_QUIZ: QuizItem[] = [
  predict('csintro.m12.q4-negative', bi('В этом ориентированном графе одно ребро, C → B, имеет отрицательный вес −4. Что напечатает алгоритм Дейкстры? Настоящий кратчайший путь до B проходит через вершины A → C → B и имеет длину 1.', 'In this directed graph one edge, C → B, has a negative weight of −4. What will Dijkstra’s algorithm print? The real shortest path to B is A → C → B, of length 1.'),
    NEG_SRC,
    {
      options: options(
        ['2 4', bi('Вершину B раскрыли с расстоянием 2 раньше, чем дошли до C, и объявили это расстояние окончательным. Путь через C с весом −4 появился, когда B уже была раскрыта, и алгоритм его не учёл, а вместе с B ошиблась и D.', 'Vertex B was expanded with distance 2 before C was reached, and this distance was declared final. The path through C with weight −4 appeared when B had already been expanded, and the algorithm ignored it, and D went wrong along with B.')],
        ['1 3', bi('Числа 1 и 3 дают настоящие кратчайшие расстояния, но алгоритм Дейкстры их не находит: он считает расстояние вершины окончательным, как только её раскрыл.', 'These are the real shortest distances, but Dijkstra’s algorithm does not find them: it treats a vertex’s distance as final as soon as it is expanded.')],
        ['1 4', bi('Алгоритм уменьшает расстояние только у вершин, которые ещё не раскрыты, а B к тому времени уже раскрыта.', 'The improvement to B is checked only for vertices not yet expanded, and by then B has already been expanded.')],
      ),
      concepts: ['csintro.dijkstra'],
    }),
  mcq('csintro.m12.q4-bfs', bi('Почему поиск в ширину не годится диспетчеру, которому нужен самый быстрый путь?', 'Why is breadth-first search no good for a dispatcher who needs the fastest way?'),
    options(
      [bi('Он считает все рёбра одинаковыми, а у перегонов разное время', 'It treats all edges as equal, while the stretches take different times'), bi('Путь из трёх долгих перегонов может занять больше времени, чем путь из четырёх коротких.', 'A path of three long stretches may take more time than a path of four short ones.')],
      [bi('Он не находит пути в графе с циклами', 'It finds no path in a graph with cycles'), bi('Циклы ему не мешают: посещённые вершины он отмечает.', 'Cycles do not bother it: it marks the visited vertices.')],
      [bi('Он слишком медленный', 'It is too slow'), bi('Поиск в ширину даже быстрее алгоритма Дейкстры, но отвечает на другой вопрос.', 'Breadth-first search is even faster than Dijkstra’s algorithm, but it answers a different question.')],
    ), { concepts: ['csintro.bfs', 'csintro.weighted-graph', 'csintro.shortest-path'] }),
  mcq('csintro.m12.q4-final', bi('Почему расстояние вершины, которую алгоритм Дейкстры взял из кучи, уже не улучшится?', 'Why will the distance of a vertex that Dijkstra’s algorithm took from the heap not improve any more?'),
    options(
      [bi('Все остальные пути до неё идут через вершины, которые не ближе её, а веса неотрицательны', 'All other paths to it go through vertices that are no nearer than it, and the weights are non-negative'), bi('Обход через более далёкую вершину может только прибавить минуты.', 'A detour through a farther vertex can only add minutes.')],
      [bi('Потому что куча хранит каждую вершину один раз', 'Because the heap keeps each vertex once'), bi('В куче бывают старые записи той же вершины: их пропускают.', 'The heap may hold old entries of the same vertex: they are skipped.')],
      [bi('Потому что у неё меньше всего соседей', 'Because it has the fewest neighbours'), bi('Число соседей здесь ни при чём, а важно только расстояние.', 'The number of neighbours has nothing to do with it: the distance matters.')],
    ), { concepts: ['csintro.dijkstra'] }),
];

export const L4: Lesson = {
  id: 'csintro.dijkstra',
  block: 'csintro',
  title: bi('Алгоритм Дейкстры', 'Dijkstra’s algorithm'),
  summary: bi(
    'Диспетчеру нужен самый быстрый путь, а у перегонов разное время. Алгоритм Дейкстры раскрывает вершины по возрастанию расстояния от старта и хранит фронт поиска в куче из модуля 11. На модели видно, как расстояния под остановками уточняются и зачёркиваются; перегоны можно удлинять и закрывать. Вы узнаете, как Дейкстра придумал алгоритм за двадцать минут на террасе кафе, увидите, почему отрицательный вес его ломает, и напишете алгоритм сами.',
    'A dispatcher needs the fastest way, and the stretches take different times. Dijkstra’s algorithm expands vertices in increasing order of distance from the start and keeps the frontier in a heap from module 11. The model shows the distances under the stops being refined and struck through; stretches can be made longer and closed. You will learn how Dijkstra designed the algorithm in twenty minutes on a café terrace, see why a negative weight breaks it, and write the algorithm yourself.'),
  introduces: ['csintro.shortest-path', 'csintro.dijkstra'],
  uses: uses('graph', 'weighted-graph', 'adjacency-list', 'path', 'bfs', 'heap', 'priority-queue', 'dictionary', 'set', 'big-o', 'function'),
  tier: 'core',
  minutes: 45,
  sources: { ru: [R.dijkstra1959, R.franaMisa, R.pyHeapq], en: [R.dijkstra1959, R.franaMisa, R.pyHeapq] },
  sections: [
    text('hook',
      'Диспетчер знает, сколько минут трамвай идёт по каждому перегону, и ищет путь, который займёт меньше всего времени. Путь с наименьшим числом перегонов для этого не годится: три долгих перегона могут занять больше времени, чем четыре коротких. Длина пути во взвешенном графе — сумма весов его рёбер, а путь наименьшей длины называют **кратчайшим путём**. Поиск в ширину считает все рёбра одинаковыми, поэтому кратчайший путь во взвешенном графе он не находит.',
      'The dispatcher knows how many minutes a tram takes on every stretch and is looking for the path that takes the least time. The path with the fewest stretches will not do: three long stretches may take longer than four short ones. The length of a path in a weighted graph is the sum of the weights of its edges, and a path of smallest length is called a **shortest path**. Breadth-first search treats all edges as equal, so it does not find a shortest path in a weighted graph.',
      'hook'),
    text('idea',
      '**Алгоритм Дейкстры** сохраняет идею волны, но волна в нём идёт не по числу рёбер, а по минутам. Для каждой увиденной вершины алгоритм хранит лучшее известное расстояние от старта. На каждом шаге он выбирает на фронте поиска вершину с наименьшим расстоянием, объявляет это расстояние окончательным и проверяет её соседей: если путь через неё до соседа короче известного, расстояние соседа уменьшается. Так работает очередь с приоритетом из урока 11.5, и в Python её делают на модуле `heapq`: в кучу кладут пары `(расстояние, вершина)`, и `heappop` отдаёт пару с наименьшим расстоянием.\n\nПочему взятое из кучи расстояние больше не улучшится? Все остальные вершины на фронте поиска не ближе к старту, чем взятая, а любой другой путь к ней проходит через одну из них и может только прибавить минут, потому что веса неотрицательны. Улучшенную вершину кладут в кучу ещё раз, а её старую запись, когда до неё дойдёт очередь, пропускают. Каждое ребро может добавить в кучу одну запись, и каждая операция с кучей стоит O(log n), поэтому алгоритм с кучей стоит O((V + E) log V).',
      '**Dijkstra’s algorithm** keeps the idea of the wave, but its wave goes not by the number of edges but by minutes. For every vertex seen the algorithm keeps the best known distance from the start. At each step it takes from the frontier the vertex with the smallest distance, declares this distance final and checks its neighbours: if the path through it to a neighbour is shorter than the known one, the neighbour’s distance goes down. This is how the priority queue of lesson 11.5 works, and in Python it is built on the module `heapq`: pairs `(distance, vertex)` go into the heap, and `heappop` gives out the pair with the smallest distance.\n\nWhy will a distance taken from the heap not improve any more? All other vertices of the frontier are no nearer to the start than the one taken, and any other path to it passes through one of them and can only add minutes, because the weights are non-negative. An improved vertex is put into the heap again, and its old entry is skipped when its turn comes. Each edge can add one entry to the heap, and each heap operation costs O(log n), so the algorithm with a heap costs O((V + E) log V).',
      'explain'),
    text('model-intro',
      'В модели ниже показана трамвайная сеть с минутами на перегонах. Пройдите алгоритм Дейкстры от Вокзала до Аэропорта по шагам и следите за числами под остановками: когда находится путь короче, старое число зачёркивается. Потом сделайте один перегон на найденном пути долгим или закройте его и посмотрите, как поиск выберет объезд.',
      'The model below shows the tram network with minutes on the stretches. Go through Dijkstra’s algorithm from the Station to the Airport step by step and watch the numbers under the stops: when a shorter path is found, the old number is struck through. Then make one stretch on the found path long or close it and see how the search chooses a detour.',
      'try'),
    graphsearch('search', { algo: 'dijkstra', offer: ['dijkstra', 'bfs'], edit: true, weighted: true }),
    howto('search-howto',
      'Минуты перегона меняют, перетаскивая его подпись влево или вправо, или выбирают перегон в списке «Перегон» и нажимают кнопки −1 и +1; там же перегон закрывают. Справа показана куча, в которой хранится фронт поиска, и выделенная карточка с наименьшим расстоянием уйдёт из неё следующей. Если переключить алгоритм на поиск в ширину, он найдёт путь с наименьшим числом перегонов, и можно сравнить его длину в минутах.',
      'A stretch’s minutes are changed by dragging its label left or right, or by choosing the stretch in the Stretch list and pressing the −1 and +1 buttons; the stretch is closed there too. On the right is the heap that keeps the frontier, and the highlighted card with the smallest distance leaves it next. If you switch the algorithm to breadth-first search, it finds the path with the fewest stretches, and you can compare its length in minutes.'),
    text('model-meaning',
      'Числа под остановками сначала завышены: первое найденное расстояние часто оказывается не лучшим, и когда через другую остановку выходит быстрее, оно зачёркивается. Окончательным расстояние становится в тот момент, когда остановку берут из кучи, и после этого оно уже не меняется. Если удлинить перегон на кратчайшем пути, волна обходит его стороной, а закрытый перегон для алгоритма перестаёт существовать.',
      'The numbers under the stops are too high at first: the first distance found often turns out not to be the best, and when going through another stop is faster, it is struck through. A distance becomes final at the moment the stop is taken from the heap, and after that it no longer changes. If you lengthen a stretch on the shortest path, the wave goes round it, and a closed stretch ceases to exist for the algorithm.',
      'explain'),
    ...history('history',
      bi('Двадцать минут на террасе кафе', 'Twenty minutes on a café terrace'),
      bi(
        'Эдсгер Дейкстра придумал свой алгоритм в 1956 году за двадцать минут, сидя на террасе кафе в Амстердаме, без карандаша и бумаги. Он искал задачу, понятную не математикам, чтобы показать новую вычислительную машину ARMAC. Статья вышла в 1959 году.',
        'Edsger Dijkstra designed his algorithm in 1956 in twenty minutes, sitting on a café terrace in Amsterdam, without pencil and paper. He was looking for a problem that non-mathematicians could understand, to demonstrate the new computer ARMAC. The paper came out in 1959.'),
      bi(
        'В 1956 году Эдсгер Дейкстра работал в Математическом центре Амстердама, где тогда торжественно запускали вычислительную машину ARMAC. Для её показа нужна была задача, условие и ответ которой поймут люди, далёкие от математики. Дейкстра выбрал кратчайший путь между двумя городами Нидерландов, например из Роттердама в Гронинген, и взял упрощённую карту дорог из 64 городов, чтобы номер города помещался в 6 битов. В интервью 2001 года он вспоминал, что однажды утром ходил по магазинам Амстердама с молодой невестой, они устали и присели на террасе кафе выпить кофе, и там он придумал алгоритм поиска кратчайшего пути примерно за двадцать минут.\n\nДейкстра говорил, что алгоритм получился удачным в том числе потому, что он придумал его без карандаша и бумаги. Статью «Заметка о двух задачах, связанных с графами» он опубликовал в журнале Numerische Mathematik в 1959 году, по его словам, на три года позже. В ней две задачи: построение кратчайшего дерева, соединяющего все вершины, и поиск кратчайшего пути между двумя вершинами. Вторая задача — та самая, которую вы только что решали на модели.',
        'In 1956 Edsger Dijkstra worked at the Mathematical Centre in Amsterdam, where the computer ARMAC was being formally opened. To show it, a problem was needed whose statement and answer people far from mathematics would understand. Dijkstra chose the shortest route between two cities of the Netherlands, say from Rotterdam to Groningen, and took a simplified road map of 64 cities, so that a city’s number fitted into 6 bits. In an interview in 2001 he recalled that one morning he was shopping in Amsterdam with his young fiancée, they got tired and settled on a café terrace to drink a cup of coffee, and there he designed the shortest path algorithm in about twenty minutes.\n\nDijkstra said that one of the reasons the algorithm turned out so well was that he designed it without pencil and paper. He published the paper “A note on two problems in connexion with graphs” in the journal Numerische Mathematik in 1959, three years late, as he put it. It contains two problems: building the shortest tree connecting all the vertices, and finding the shortest path between two vertices. The second problem is the very one you have just solved on the model.')),
    text('negative',
      'Доказательство того, что взятое из кучи расстояние окончательное, опиралось на неотрицательные веса. Если вес бывает отрицательным, например перегон даёт скидку по времени, обход через далёкую вершину может оказаться короче, и алгоритм Дейкстры ошибается. Сломайте его в вопросе ниже: предскажите, что напечатает программа, прежде чем открыть объяснение.',
      'The proof that a distance taken from the heap is final relied on non-negative weights. If a weight can be negative, for example if a stretch gives a time discount, a detour through a distant vertex may turn out shorter, and Dijkstra’s algorithm goes wrong. Break it in the question below: predict what the program will print before opening the explanation.',
      'try'),
    quiz('negative-quiz', ['csintro.m12.q4-negative']),
    text('task-intro',
      'Напишите алгоритм Дейкстры, который возвращает кратчайшие времена до всех достижимых остановок. Проверка сравнит ответ с эталоном на 80 случайных взвешенных графах. Кнопка «Мой алгоритм» под редактором покажет на карте, в каком порядке ваша функция брала вершины из кучи.',
      'Write Dijkstra’s algorithm that returns the shortest times to all reachable stops. The check compares the answer with a reference on 80 random weighted graphs. The My algorithm button under the editor shows on the map in which order your function took vertices from the heap.',
      'practice'),
    searched('dijkstra-task', DIJKSTRA, { algo: 'dijkstra', offer: ['dijkstra'], edit: true, weighted: true, fn: 'dijkstra', call: 'start' }),
    quiz('exit', ['csintro.m12.q4-bfs', 'csintro.m12.q4-final']),
  ],
};

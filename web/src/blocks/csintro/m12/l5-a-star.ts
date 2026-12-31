// Lesson 12.5 «Эвристика и A*» (csintro.a-star): a search that knows the
// rough direction to the goal, the heuristic as an estimate of the remaining
// path, A* as Dijkstra ordered by travelled + estimate, the model on the grid
// and on the tram map with the three estimates (zero, Manhattan or straight,
// overestimated) and the counter of expanded vertices, Hart, Nilsson and
// Raphael (1968), the bridge to module 21 and the warehouse A* task.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { howto, mcq, options, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { graphsearch } from './models/graphsearch';
import { R } from './refs';
import { ASTAR, searched } from './tasks';

export const L5_QUIZ: QuizItem[] = [
  mcq('csintro.m12.q5-zero', bi('Что делает A*, если эвристика всегда возвращает ноль?', 'What does A* do if the heuristic always returns zero?'),
    options(
      [bi('Работает в точности как алгоритм Дейкстры', 'It works exactly like Dijkstra’s algorithm'), bi('Сумма «пройдено + оценка» превращается в пройденное расстояние, и порядок раскрытия совпадает с алгоритмом Дейкстры.', 'The sum “travelled + estimate” becomes the distance travelled, and the order of expansion is the same as in Dijkstra’s algorithm.')],
      [bi('Перестаёт находить путь', 'It stops finding a path'), bi('Путь A* находит, но раскрывает больше вершин.', 'It finds the path, but it expands more vertices.')],
      [bi('Работает как поиск в глубину', 'It works like depth-first search'), bi('Фронт поиска по-прежнему хранится в куче, упорядоченной по расстоянию, а не в стеке.', 'The frontier is still kept in a heap ordered by distance, not in a stack.')],
    ), { concepts: ['csintro.a-star', 'csintro.heuristic', 'csintro.dijkstra'] }),
  mcq('csintro.m12.q5-over', bi('Эвристика иногда оценивает оставшийся путь больше, чем он есть на самом деле. Что может случиться?', 'A heuristic sometimes estimates the remaining path as longer than it really is. What can happen?'),
    options(
      [bi('A* найдёт путь, но не обязательно кратчайший', 'A* finds a path, but not necessarily the shortest'), bi('Завышенная оценка отталкивает поиск от вершин настоящего кратчайшего пути, и он может дойти до цели обходной дорогой.', 'An overestimate pushes the search away from the vertices of the real shortest path, and it may reach the goal by a roundabout way.')],
      [bi('Ничего: A* всегда находит кратчайший путь', 'Nothing: A* always finds the shortest path'), bi('Гарантия есть, только пока оценка не больше настоящего оставшегося пути.', 'The guarantee holds only while the estimate is no more than the real remaining path.')],
      [bi('A* зациклится', 'A* will loop forever'), bi('A* раскрывает каждую вершину один раз и поэтому рано или поздно останавливается.', 'A* expands every vertex once and so stops sooner or later.')],
    ), { concepts: ['csintro.a-star', 'csintro.heuristic'] }),
  mcq('csintro.m12.q5-manhattan', bi('Сборщик на складе ходит только вверх, вниз, влево и вправо. Почему манхэттенское расстояние до цели — допустимая эвристика?', 'A warehouse picker walks only up, down, left and right. Why is the Manhattan distance to the goal an admissible heuristic?'),
    options(
      [bi('Любой путь по клеткам делает не меньше |Δстрока| шагов по вертикали и не меньше |Δстолбец| по горизонтали', 'Any path over the cells makes at least |Δrow| vertical steps and at least |Δcolumn| horizontal ones'), bi('Стены могут только удлинить путь, поэтому оценка никогда не больше настоящего пути.', 'Walls can only lengthen the path, so the estimate is never more than the real path.')],
      [bi('Оно всегда равно настоящему пути', 'It always equals the real path'), bi('Со стенами настоящий путь бывает длиннее.', 'With walls the real path may be longer.')],
      [bi('Оно больше расстояния по прямой', 'It is more than the straight-line distance'), bi('Это утверждение верно, но допустимость оценки определяют, сравнивая её с настоящим путём по клеткам.', 'This is true, but whether an estimate is admissible is decided by comparing it with the real path over the cells.')],
    ), { concepts: ['csintro.heuristic'] }),
];

export const L5: Lesson = {
  id: 'csintro.a-star',
  block: 'csintro',
  title: bi('Эвристика и A*', 'Heuristics and A*'),
  summary: bi(
    'Алгоритм Дейкстры расходится во все стороны одинаково, хотя диспетчер знает, где примерно находится цель. A* добавляет к пройденному расстоянию оценку оставшегося пути и поэтому раскрывает намного меньше вершин. На модели вы сравните счётчики трёх оценок, увидите, как завышенная оценка лишает A* гарантии кратчайшего пути, и напишете A* для сборщика на складе.',
    'Dijkstra’s algorithm spreads equally in all directions, although the dispatcher knows roughly where the goal is. A* adds an estimate of the remaining path to the distance travelled and so expands far fewer vertices. On the model you will compare the counters of three estimates, see how an overestimate deprives A* of the guarantee of the shortest path, and write A* for a picker in the warehouse.'),
  introduces: ['csintro.heuristic', 'csintro.a-star'],
  uses: uses('graph', 'weighted-graph', 'path', 'shortest-path', 'dijkstra', 'bfs', 'heap', 'priority-queue', 'function'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.hartNilssonRaphael, R.redBlob], en: [R.hartNilssonRaphael, R.redBlob] },
  sections: [
    text('hook',
      'Вы видели, как алгоритм Дейкстры раскрывает остановки в стороне, противоположной цели: Аэропорт на востоке, а волна старательно обходит запад. Человек с картой ищет иначе: он смотрит, в какой стороне цель, и сначала пробует дороги, которые ведут туда. Можно ли научить этому алгоритм так, чтобы он по-прежнему находил кратчайший путь?',
      'You have seen how Dijkstra’s algorithm expands stops on the side opposite to the goal: the Airport is in the east, while the wave diligently goes round the west. A person with a map searches differently: they look at which side the goal is on and first try the roads that lead there. Can an algorithm be taught this without losing the shortest path?',
      'hook'),
    text('idea',
      'Для этого нужна оценка того, сколько ещё осталось до цели. Правило, которое быстро даёт приблизительный ответ там, где точный ответ дорог, называют **эвристикой**. На карте трамваев естественной эвристикой служит расстояние до цели по прямой, переведённое в минуты. На клетчатом поле, где ходят только по четырём направлениям, ею служит манхэттенское расстояние |Δстрока| + |Δстолбец|, то есть число шагов, которое понадобилось бы, если бы стен не было.\n\nАлгоритм **A*** — это алгоритм Дейкстры, в котором вершины берут из кучи не по пройденному расстоянию g, а по сумме g + h, где h — эвристическая оценка оставшегося пути. Вершины в стороне от цели получают большую оценку и ждут в куче, а вершины на пути к цели раскрываются первыми. Если эвристика всегда равна нулю, A* превращается в алгоритм Дейкстры. Если эвристика никогда не больше настоящего оставшегося пути, A* по-прежнему находит кратчайший путь; такую эвристику называют допустимой. Если же она иногда завышает остаток, поиск становится ещё быстрее, но гарантия пропадает.',
      'This requires an estimate of how much is left to the goal. A rule that quickly gives an approximate answer where the exact answer is expensive is called a **heuristic**. On the tram map the natural heuristic is the straight-line distance to the goal converted into minutes; on a grid where one moves in only four directions, it is the Manhattan distance |Δrow| + |Δcolumn|, the number of steps if there were no walls.\n\nThe **A*** algorithm is Dijkstra’s algorithm in which vertices are taken from the heap not by the distance travelled g but by the sum g + h, where h is the heuristic estimate of the remaining path. Vertices to the side of the goal get a large estimate and wait in the heap, while vertices on the way to the goal are expanded first. If the heuristic is always zero, A* turns into Dijkstra’s algorithm. If the heuristic is never more than the real remaining path, A* still finds the shortest path; such a heuristic is called admissible. If it sometimes overestimates the remainder, the search becomes faster still, but the guarantee is lost.',
      'explain'),
    text('grid-intro',
      'В модели ниже снова показано клетчатое поле со стенами. Запустите A* с нулевой оценкой и запишите число раскрытых клеток, потом переключите оценку на манхэттенское расстояние и запустите снова. После этого выберите сломанную оценку, втрое больше манхэттенской, и сравните путь, который получится, с прежним.',
      'The model below shows a grid with walls again. Run A* with the zero estimate and note the number of expanded cells, then switch the estimate to the Manhattan distance and run again. After that choose the broken estimate, three times the Manhattan one, and compare the path that comes out with the previous one.',
      'try'),
    graphsearch('grid', { algo: 'astar', offer: ['astar', 'dijkstra', 'bfs'], mode: 'grid', grid: true, heur: 'zero', weighted: false }),
    howto('grid-howto',
      'Список «Оценка оставшегося пути для A*» выбирает эвристику; он виден, только когда выбран A*. Счётчик под очередью показывает, сколько клеток раскрыто; путь и его длина появляются в строке под картой, когда цель найдена. Стены, старт и цель меняют так же, как в уроке 12.3: щелчком или стрелками, пробелом и клавишами S и G.',
      'The list “Estimate of the remaining path for A*” chooses the heuristic; it is visible only when A* is chosen. The counter under the queue shows how many cells have been expanded; the path and its length appear in the line under the map when the goal is found. Walls, start and goal are changed as in lesson 12.3: with a click or the arrows, Space and the keys S and G.'),
    text('grid-meaning',
      'С нулевой оценкой A* раскрывает клетки ромбом во все стороны, как алгоритм Дейкстры. С манхэттенской оценкой фронт поиска вытягивается в сторону цели, раскрытых клеток становится заметно меньше, а длина пути остаётся прежней. Сломанная оценка тянет поиск к цели ещё сильнее: клеток раскрывается меньше всего, но, упершись в стену, поиск идёт в обход по первой попавшейся дороге, и путь может выйти длиннее кратчайшего. Такова цена завышенной эвристики.',
      'With the zero estimate A* expands cells in a diamond in all directions, like Dijkstra’s algorithm. With the Manhattan estimate the frontier stretches towards the goal, noticeably fewer cells are expanded, and the length of the path stays the same. The broken estimate pulls the search towards the goal even harder: very few cells are expanded, but when it hits a wall the search goes round by the first road it finds, and the path may come out longer than the shortest one. This is the price of an overestimating heuristic.',
      'explain'),
    text('tram-intro',
      'На трамвайной карте оценкой служит расстояние по прямой, переведённое в минуты с той скоростью, с какой трамвай идёт по самому быстрому перегону сети, поэтому она никогда не больше настоящего времени в пути. Сравните счётчики A* и алгоритма Дейкстры на пути от Вокзала до Аэропорта.',
      'On the tram map the estimate is the straight-line distance converted into minutes at the speed of the fastest stretch of the network, so it is never more than the real travel time. Compare the counters of A* and of Dijkstra’s algorithm on the way from the Station to the Airport.',
      'try'),
    graphsearch('tram', { algo: 'astar', offer: ['astar', 'dijkstra'], heur: 'straight', weighted: true }),
    text('history',
      'A* описали в 1968 году Питер Харт, Нильс Нильссон и Бертрам Рафаэль в статье «Формальная основа эвристического определения путей наименьшей стоимости». Они доказали, что алгоритм гарантированно находит кратчайший путь, если оценка оставшегося пути никогда не превышает настоящего. Поиск по оценке, которая подсказывает направление, пригодится вам ещё раз в модуле 21, где программы будут искать ходы в играх.',
      'A* was described in 1968 by Peter Hart, Nils Nilsson and Bertram Raphael in the paper “A Formal Basis for the Heuristic Determination of Minimum Cost Paths”. They proved that the algorithm is guaranteed to find the shortest path if the estimate of the remaining path never exceeds the real one. Search guided by an estimate that suggests a direction will serve you again in module 21, where programs will search for moves in games.',
      'explain'),
    text('task-intro',
      'Напишите A* для сборщика на складе. Проверка сравнит число шагов с эталоном на 80 случайных планах склада и проверит, что фронт поиска хранится в куче.',
      'Write A* for a warehouse picker. The check compares the number of steps with a reference on 80 random warehouse plans and checks that the frontier is kept in a heap.',
      'practice'),
    searched('astar-task', ASTAR, { algo: 'astar', offer: ['astar'], mode: 'grid', grid: true, heur: 'straight', weighted: false }),
    quiz('exit', L5_QUIZ.map((q) => q.id)),
  ],
};

// Lab 12.L «Трамвайная сеть» (csintro.m12.lab-tram): the passenger's route
// with the fewest stretches by breadth-first search on 20 random graphs
// (goal 1), the dispatcher's travel times by Dijkstra's algorithm against a
// reference on 20 random weighted graphs (goal 2), the repair crew's answer
// whether closing a stretch splits the network (goal 3) and the picker's
// shortest path through the depot warehouse on random plans (goal 4).

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { code, howto, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';
import { LAB_BFS, LAB_DIJKSTRA, LAB_PICKER, LAB_SPLIT, searched } from './tasks';

export const LAB: Lesson = {
  id: 'csintro.m12.lab-tram',
  block: 'csintro',
  title: bi('Лабораторная: трамвайная сеть', 'Lab: the tram network'),
  summary: bi('Трамвайной службе нужны четыре программы: маршрут с наименьшим числом перегонов для пассажира, самый быстрый путь для диспетчера, ответ ремонтной службе, распадётся ли сеть, если закрыть перегон, и кратчайший путь сборщика по складу депо. Каждую проверяют на случайных графах.', 'The tram service needs four programs: the route with the fewest stretches for a passenger, the fastest way for the dispatcher, an answer to the repair crew whether the network splits if a stretch is closed, and the picker’s shortest path through the depot warehouse. Each is checked on random graphs.'),
  introduces: [],
  uses: uses('graph', 'weighted-graph', 'adjacency-list', 'path', 'bfs', 'dfs', 'shortest-path', 'dijkstra', 'heuristic', 'a-star', 'queue', 'stack', 'heap', 'priority-queue', 'dictionary', 'set'),
  tier: 'core',
  minutes: 60,
  sources: { ru: [R.pyHeapq, R.pyDeque], en: [R.pyHeapq, R.pyDeque] },
  sections: [
    text('situation',
      'Трамвайная служба Брегенца запускает справочную программу, и вам поручили её расчётную часть. Пассажир спрашивает, как доехать с наименьшим числом перегонов. Диспетчер спрашивает, сколько минут займёт самый быстрый путь до каждой остановки. Ремонтная служба собирается закрыть перегон и хочет знать, не окажется ли часть города отрезанной. А на складе депо сборщику нужен кратчайший путь между стеллажами до нужной запчасти.\n\nВсе четыре задачи решаются на графах, и для каждой в модуле был свой алгоритм. Выберите подходящий сами: проверка не смотрит, каким алгоритмом решена задача, она сравнивает ответы с эталоном на случайных графах.',
      'The tram service of Bregenz is launching an enquiry program, and you have been put in charge of its calculations. A passenger asks how to travel with the fewest stretches. The dispatcher asks how many minutes the fastest way to every stop will take. The repair crew is about to close a stretch and wants to know whether part of the city will be cut off. And in the depot warehouse a picker needs the shortest path between the racks to the right spare part.\n\nAll four are problems on graphs, and the module had an algorithm for each. Choose the right one yourself: the check does not look at which algorithm solved the problem, it compares the answers with a reference on random graphs.',
      'hook'),
    howto('howto-goals',
      'В лабораторной четыре цели, и каждая засчитывается проверкой своего редактора. Первая цель засчитывается, когда функция пассажира на примере и на 40 случайных графах возвращает существующий путь от старта к цели с наименьшим числом рёбер или `None`, если пути нет. Вторая засчитывается, когда функция диспетчера на 20 случайных взвешенных графах возвращает те же кратчайшие времена, что эталон. Третья засчитывается, когда функция ремонтной службы верно отвечает, распадётся ли сеть, на примерах и на 60 случайных графах. Четвёртая засчитывается, когда функция сборщика находит число шагов кратчайшего пути на 60 случайных планах склада. Под первыми двумя редакторами есть модель «Поиск на графе»: кнопка «Мой алгоритм» показывает, как ваша функция обходит трамвайную сеть.',
      'The lab has four goals, and each counts by the check of its own editor. The first counts when the passenger’s function returns, on an example and on 40 random graphs, an existing path from the start to the goal with the fewest edges, or `None` if there is no path. The second counts when the dispatcher’s function returns the same shortest times as a reference on 20 random weighted graphs. The third counts when the repair crew’s function answers correctly whether the network splits, on examples and on 60 random graphs. The fourth counts when the picker’s function finds the number of steps of the shortest path on 60 random warehouse plans. Under the first two editors there is the model “Graph search”: the My algorithm button shows how your function walks the tram network.'),
    text('bfs-intro',
      'Начните с пассажира. Пассажиру не важны минуты, а важно число перегонов, поэтому веса здесь не нужны.',
      'Start with the passenger. Minutes do not matter to them, but the number of stretches does, so weights are not needed here.',
      'practice'),
    searched('bfs', LAB_BFS, { algo: 'bfs', offer: ['bfs', 'dfs'], weighted: false, fn: 'bfs_path' }),
    text('dijkstra-intro',
      'Диспетчеру важны минуты. Подумайте, почему решение для пассажира здесь даст неверные времена, и выберите алгоритм, который учитывает веса.',
      'The dispatcher cares about minutes. Think about why the passenger’s solution would give wrong times here, and choose an algorithm that takes weights into account.',
      'practice'),
    searched('dijkstra', LAB_DIJKSTRA, { algo: 'dijkstra', offer: ['dijkstra', 'bfs'], edit: true, weighted: true, fn: 'dijkstra', call: 'start' }),
    text('split-intro',
      'Ремонтной службе нужен ответ «да» или «нет». Сеть распадается, если после закрытия перегона между его концами не остаётся другого пути.',
      'The repair crew needs a yes or no answer. The network splits if after the stretch is closed no other path remains between its ends.',
      'practice'),
    code('split', LAB_SPLIT, { step: 'practice' }),
    text('picker-intro',
      'Последняя программа нужна складу депо. Клетки плана служат вершинами графа, а соседние проходы соединены рёбрами длиной в один шаг.',
      'The last program is needed by the depot warehouse. The cells of the plan are the vertices of a graph, and neighbouring aisles are joined by edges one step long.',
      'practice'),
    code('picker', LAB_PICKER, { step: 'practice' }),
  ],
};

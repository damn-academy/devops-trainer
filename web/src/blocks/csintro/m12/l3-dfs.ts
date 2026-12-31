// Lesson 12.3 «Поиск в глубину» (csintro.dfs): the repair crew's question of
// whether the network splits, depth-first search with a stack or with
// recursion, the maze on the grid in the same model (depth against breadth),
// closing a stretch to see the network split, topological sort as the plus
// part, and the reachability task with the panel.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { howto, mcq, more, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { graphsearch } from './models/graphsearch';
import { R } from './refs';
import { REACH, searched } from './tasks';

export const L3_QUIZ: QuizItem[] = [
  predict('csintro.m12.q3-order', bi('В каком порядке поиск в глубину раскрывает вершины? Функция рекурсивная, а соседи просматриваются в порядке списков.', 'In what order does depth-first search expand the vertices? The function is recursive, and the neighbours are looked at in the order of the lists.'),
    'g = {"A": ["B", "C"], "B": ["A", "D"], "C": ["A", "E"], "D": ["B", "F"], "E": ["C"], "F": ["D"]}\norder = []\n\n\ndef visit(v):\n    order.append(v)\n    for u in g[v]:\n        if u not in order:\n            visit(u)\n\n\nvisit("A")\nprint(" ".join(order))\n',
    {
      options: options(
        ['A B D F C E', bi('От A поиск уходит в B, оттуда в D и F; у F новых соседей нет, и поиск возвращается до A, откуда идёт в C и E.', 'From A the search goes to B, then to D and F; F has no new neighbours, and the search returns all the way to A, from where it goes to C and E.')],
        ['A B C D E F', bi('Так шёл бы поиск в ширину, слоями. Рекурсия уходит вглубь по первому соседу.', 'That is how breadth-first search would go, layer by layer. Recursion goes deep along the first neighbour.')],
        ['A C E B D F', bi('Соседи A просматриваются в порядке списка, и первым идёт B.', 'The neighbours of A are looked at in the order of the list, and B comes first.')],
      ),
      concepts: ['csintro.dfs'],
    }),
  mcq('csintro.m12.q3-split', bi('Как поиском в глубину узнать, распадётся ли сеть, если закрыть перегон между X и Y?', 'How can depth-first search tell whether the network splits if the stretch between X and Y is closed?'),
    options(
      [bi('Обойти граф от X, не проходя по закрытому перегону, и проверить, встретилась ли Y', 'Walk the graph from X without using the closed stretch and check whether Y was met'), bi('Если Y недостижима из X без этого перегона, сеть распалась на две части.', 'If Y cannot be reached from X without this stretch, the network has split into two parts.')],
      [bi('Посчитать соседей X', 'Count the neighbours of X'), bi('У X может быть много соседей, и всё равно объезда до Y может не быть.', 'X may have many neighbours, and still there may be no detour to Y.')],
      [bi('Посмотреть, есть ли у перегона вес', 'See whether the stretch has a weight'), bi('Вес перегона ничего не говорит о том, есть ли объезд.', 'The weight says nothing about whether there is a detour.')],
    ), { concepts: ['csintro.dfs'] }),
  mcq('csintro.m12.q3-stack', bi('Чем поиск в глубину со стеком отличается от поиска в ширину с очередью?', 'How does depth-first search with a stack differ from breadth-first search with a queue?'),
    options(
      [bi('Только структурой фронта поиска: стек отдаёт последнюю увиденную вершину, а очередь отдаёт первую', 'Only in the structure of the frontier: a stack gives out the vertex seen last, and a queue the one seen first'), bi('Остальной код почти одинаков, а порядок обхода определяет выбранная структура.', 'The rest of the code is almost the same, and it is the structure that changes the order of the walk.')],
      [bi('Поиск в глубину всегда быстрее', 'Depth-first search is always faster'), bi('Оба поиска стоят O(V + E), а различаются они порядком обхода вершин.', 'Both cost O(V + E); they walk the vertices in different orders.')],
      [bi('Поиск в глубину тоже находит путь с наименьшим числом рёбер', 'Depth-first search also finds the path with the fewest edges'), bi('Нет: он находит какой-нибудь путь, часто длинный и петляющий.', 'No: it finds some path, often a long and winding one.')],
    ), { concepts: ['csintro.dfs', 'csintro.stack', 'csintro.queue'] }),
];

export const L3: Lesson = {
  id: 'csintro.dfs',
  block: 'csintro',
  title: bi('Поиск в глубину', 'Depth-first search'),
  summary: bi(
    'Ремонтной службе нужно знать, распадётся ли сеть, если закрыть перегон. Поиск в глубину отвечает на это: он идёт по одной дороге как можно дальше и возвращается к последней развилке, когда идти некуда, и для этого ему нужен стек или рекурсия. На той же модели вы сравните глубину с шириной в лабиринте и закроете перегон, а потом напишете обход, который находит всё достижимое.',
    'The repair crew needs to know whether the network splits if a stretch is closed. Depth-first search answers this: it follows one road as far as it can and returns to the last fork when there is nowhere to go, and for this it needs a stack or recursion. On the same model you will compare depth with breadth in a maze and close a stretch, and then write a walk that finds everything reachable.'),
  introduces: ['csintro.dfs', 'csintro.topological-sort'],
  uses: uses('graph', 'vertex-edge', 'directed-graph', 'path', 'bfs', 'stack', 'queue', 'recursion', 'call-stack', 'set', 'big-o', 'function'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.redBlob], en: [R.redBlob] },
  sections: [
    text('hook',
      'Мост через реку закрывают на ремонт, и вместе с ним закрываются два перегона. Ремонтной службе неважно, сколько пересадок займёт объезд: ей нужно знать, можно ли хоть каким-нибудь путём доехать до каждой остановки, или часть сети окажется отрезанной. Для такого вопроса не нужна волна по слоям, достаточно любым способом обойти всё, до чего можно добраться.',
      'The bridge over the river is closed for repairs, and two stretches close with it. The repair crew does not care how many transfers a detour takes: it needs to know whether every stop can be reached at all, or whether part of the network will be cut off. Such a question needs no wave by layers; it is enough to walk, in any way, everything that can be reached.',
      'hook'),
    text('dfs',
      'Самый простой такой обход называют **поиском в глубину**. Он идёт от вершины к её первому ещё не посещённому соседу, от него к его соседу и так далее, как человек в лабиринте, который держится одной стены. Когда идти дальше некуда, поиск возвращается к последней развилке, где остался непосещённый сосед, и пробует его. Возвращаться приходится в обратном порядке, сначала к самой свежей развилке, поэтому поиску в глубину нужен стек из модуля 11. Код получается почти таким же, как у поиска в ширину, только вместо очереди стоит список, из которого берут с конца.\n\nТот же обход проще всего записать рекурсией: функция `visit(v)` отмечает вершину и вызывает себя для каждого непосещённого соседа. Стек тогда держит сам Python: это стек вызовов из модуля 6. У рекурсии есть предел глубины, о котором шла речь в модуле 7, поэтому на графе из десятков тысяч вершин, вытянутом в цепочку, надёжнее явный стек. Поиск в глубину тоже посещает каждую вершину один раз и стоит O(V + E), но путь, который он находит, обычно не самый короткий: он петляет так, как петлял обход.',
      'The simplest such walk is **depth-first search**. It goes from a vertex to its first neighbour not yet visited, from that to its neighbour, and so on, like a person in a maze who keeps to one wall. When there is nowhere further to go, the search returns to the last fork where an unvisited neighbour remains and tries it. It has to return in reverse order, to the freshest fork first, so depth-first search needs a stack from module 11. The code comes out almost the same as for breadth-first search, only a list taken from the end stands in place of the queue.\n\nThe same walk is simplest to write as recursion: the function `visit(v)` marks the vertex and calls itself for each unvisited neighbour. The stack is then kept by Python itself: it is the call stack of module 6. Recursion has a depth limit, discussed in module 7, so on a graph of tens of thousands of vertices stretched into a chain an explicit stack is more reliable. Depth-first search also visits each vertex once and costs O(V + E), but the path it finds is usually not the best one: it winds the way the walk wound.',
      'explain'),
    text('maze-intro',
      'В модели ниже включено клетчатое поле со стенами, похожее на лабиринт. Запустите поиск в глубину, затем переключите алгоритм на поиск в ширину и сравните, как растёт фронт поиска и какой путь получается. Потом поставьте свои стены и перенесите старт и цель.',
      'In the model below a grid with walls is switched on, rather like a maze. Run depth-first search, then switch the algorithm to breadth-first search and compare how the frontier grows and what path comes out. Then put up walls of your own and move the start and the goal.',
      'try'),
    graphsearch('maze', { algo: 'dfs', offer: ['dfs', 'bfs'], mode: 'grid', grid: true, weighted: false }),
    howto('maze-howto',
      'Список «Карта» переключает клетчатое поле и трамвайную сеть. На поле щелчок по клетке ставит или убирает стену. Управлять полем можно и с клавиатуры: щёлкните по полю или перейдите на него клавишей Tab, после чего стрелки двигают рамку, пробел ставит или убирает стену, S переносит старт, G переносит цель. Число в клетке показывает, сколько шагов до неё насчитал поиск. Справа показан фронт поиска: у поиска в глубину он хранится в стеке, и следующей уходит верхняя карточка.',
      'The Map list switches between the grid and the tram network. On the grid a click on a cell puts or removes a wall. The grid also works from the keyboard: click it or move to it with Tab, and then the arrows move the frame, Space puts or removes a wall, S moves the start, G moves the goal. The number in a cell is how many steps the search counted to it. On the right is the frontier: for depth-first search it is a stack, and the top card leaves next.'),
    text('maze-meaning',
      'Поиск в глубину вытягивается в длинный язык вдоль стены и часто находит цель, раскрыв мало клеток, но путь у него петляет. Поиск в ширину расходится ромбом, раскрывает больше клеток, зато путь у него с наименьшим числом шагов. Ни один из них не знает, где цель, а разница только в том, из какого конца фронта поиска брать следующую клетку.',
      'Depth-first search stretches into a long tongue along a wall and often finds the goal after expanding few cells, but its path winds. Breadth-first search spreads as a diamond and expands more cells, but its path has the fewest steps. Neither knows where the goal is, and the only difference is which end of the frontier the next cell is taken from.',
      'explain'),
    text('split-intro',
      'Теперь вернёмся к вопросу ремонтной службы. В модели ниже снова показана трамвайная сеть. Закройте по очереди перегоны Музей — Больница, Больница — Склад и Ратуша — Парк и после каждого закрытия запускайте поиск от Вокзала до Университета и посмотрите, найдётся ли путь. Затем закройте ещё и Театр — Парк.',
      'Now back to the repair crew’s question. The model below shows the tram network again. Close the stretches Museum — Hospital, Hospital — Warehouse and Town Hall — Park one by one, and each time a stretch is closed, run the search from the Station to the University and see whether a path is found. Then close Theatre — Park as well.',
      'try'),
    graphsearch('split', { algo: 'dfs', offer: ['dfs', 'bfs'], edit: true, weighted: false, goal: 'K' }),
    howto('split-howto',
      'Список «Перегон» выбирает перегон, а кнопка рядом закрывает или открывает его; выбрать перегон можно и щелчком по нему на карте. Закрытый перегон рисуется красным пунктиром с крестом. После каждого закрытия поиск начинается заново.',
      'The Stretch list chooses a stretch, and the button beside it closes or opens it; a stretch can also be chosen by a click on it in the map. A closed stretch is drawn as a red dashed line with a cross. Each time a stretch is closed, the search starts over.'),
    text('split-meaning',
      'После первых трёх закрытий объезд ещё есть: до Университета можно доехать через Театр и Парк. Когда закрыт и четвёртый перегон, северо-восточная часть сети с Парком, Университетом, Больницей и Обсерваторией отрезана от Вокзала, и поиск, обойдя всё достижимое, сообщает, что пути нет. Так поиск в глубину отвечает на вопрос о связности: из одной вершины он обходит ровно ту часть сети, до которой можно добраться.',
      'With the first three stretches closed, a detour still exists: the University can be reached through the Theatre and the Park. When the fourth stretch is closed too, the north-eastern part of the network with the Park, the University, the Hospital and the Observatory is cut off from the Station, and the search, having walked everything reachable, reports that there is no path. This is how depth-first search answers the question of connectivity: from one vertex it walks exactly the part of the network that can be reached.',
      'explain'),
    ...more(
      text('topo',
        'Поиск в глубину решает и другую задачу. Пусть в ориентированном графе ребро из A в B значит «A нужно сделать раньше B», как в плане ремонта: сначала снять рельсы, потом заменить шпалы. Расставить вершины ориентированного графа без циклов в таком порядке, что каждое ребро ведёт от более ранней вершины к более поздней, называют **топологической сортировкой**. Поиск в глубину делает её почти даром: вершина записывается в список, когда закончены все её потомки, и этот список, прочитанный задом наперёд, и есть нужный порядок. Если же в графе есть цикл, такого порядка не существует, и обход это обнаруживает.',
        'Depth-first search solves another problem too. Let an edge from A to B in a directed graph mean “A must be done before B”, as in a repair plan: first take up the rails, then replace the sleepers. Arranging the vertices of a directed graph without cycles in such an order that every edge leads from an earlier vertex to a later one is called **topological sort**. Depth-first search does it almost for free: a vertex is written into a list when all its descendants are finished, and this list read backwards is the order required. If the graph has a cycle, no such order exists, and the walk discovers it.')),
    text('task-intro',
      'Напишите обход, который находит все остановки, достижимые от данной. Проверка сравнит ваш ответ с эталоном на 80 случайных графах, часть из которых распадается на несколько кусков. Кнопка «Мой алгоритм» под редактором покажет на карте, в каком порядке ваша функция обходила вершины; закройте перед этим пару перегонов, чтобы обход не дошёл до всех остановок.',
      'Write a walk that finds all stops reachable from a given one. The check compares your answer with a reference on 80 random graphs, some of which fall into several pieces. The My algorithm button under the editor shows on the map in which order your function walked the vertices; close a couple of stretches first, so that the walk does not reach every stop.',
      'practice'),
    searched('reach-task', REACH, { algo: 'dfs', offer: ['dfs', 'bfs'], edit: true, weighted: false, fn: 'reachable', call: 'start' }),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};

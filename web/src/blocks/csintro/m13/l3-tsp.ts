// Lesson 13.3 «Задача коммивояжёра и взрыв перебора» (csintro.tsp): the
// courier's problem named, the number of routes (n − 1)!/2 against
// polynomial growth, the courier model with brute force up to nine addresses
// and the time estimate for thirteen, nearest neighbour and 2-opt as local
// search, an approximation algorithm with a proved bound (the doubled tree,
// at most twice the shortest route; plus), and the route-length and
// nearest-neighbour tasks.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, mcq, more, options, quiz, text } from '../shared';
import { S } from '../sources';
import { uses } from '../m09/uses';
import { NN, TOUR_LEN } from './tasks';

export const L3_QUIZ: QuizItem[] = [
  mcq('csintro.m13.q3-count', bi('Сколько разных замкнутых маршрутов проходит через 6 адресов, если маршрут и он же в обратную сторону считаются одним?', 'How many different closed routes pass through 6 addresses, if a route and the same route backwards count as one?'),
    options(
      [bi('60', '60'), bi('Начало закрепим, остальные 5 адресов дают 5! = 120 порядков, и каждый маршрут посчитан дважды: 120 / 2 = 60.', 'Fix the start, the other 5 addresses give 5! = 120 orders, and each route is counted twice: 120 / 2 = 60.')],
      [bi('720', '720'), bi('Это 6!: так считаются и сдвиги одного маршрута по кругу, и его обратный обход.', 'That is 6!: it counts the shifts of one route around the circle and its reverse too.')],
      [bi('36', '36'), bi('Число маршрутов растёт как факториал, а не как квадрат.', 'The number of routes grows like a factorial, not like a square.')],
    ), { concepts: ['csintro.tsp'] }),
  mcq('csintro.m13.q3-poly', bi('Какой из алгоритмов работает за полиномиальное время от числа адресов n?', 'Which of the algorithms runs in polynomial time in the number of addresses n?'),
    options(
      [bi('Ближайший сосед: n раз выбрать ближайший из оставшихся адресов, всего около n² шагов', 'Nearest neighbour: n times pick the nearest of the remaining addresses, about n² steps in all'), bi('n² — степень размера входа, значит, время полиномиальное.', 'n² is a power of the input size, so the time is polynomial.')],
      [bi('Перебор всех маршрутов', 'Trying every route'), bi('Маршрутов (n − 1)!/2, а факториал растёт быстрее любой степени.', 'There are (n − 1)!/2 routes, and a factorial grows faster than any power.')],
      [bi('Перебор всех подмножеств адресов', 'Trying every subset of addresses'), bi('Подмножеств 2ⁿ, это экспоненциальный рост.', 'There are 2ⁿ subsets; that is exponential growth.')],
    ), { concepts: ['csintro.polynomial-time'] }),
  mcq('csintro.m13.q3-2opt', bi('Маршрут курьера пересекает сам себя. Что сделает шаг 2-opt?', 'The courier’s route crosses itself. What will a 2-opt step do?'),
    options(
      [bi('Заменит два пересекающихся отрезка двумя другими, развернув кусок маршрута между ними, и маршрут станет короче', 'Replace the two crossing legs with two others, reversing the piece of the route between them, and the route becomes shorter'), bi('В треугольнике сумма двух сторон больше третьей, поэтому распутанный маршрут короче.', 'In a triangle two sides together are longer than the third, so the untangled route is shorter.')],
      [bi('Найдёт кратчайший маршрут', 'Find the shortest route'), bi('2-opt улучшает маршрут до локального оптимума, а кратчайшего он не гарантирует.', '2-opt improves a route to a local optimum, and it does not guarantee the shortest.')],
      [bi('Переберёт все маршруты', 'Try every route'), bi('Шаг 2-opt смотрит только на пары отрезков текущего маршрута.', 'A 2-opt step looks only at pairs of legs of the current route.')],
    ), { concepts: ['csintro.local-search'] }),
];

export const L3: Lesson = {
  id: 'csintro.tsp',
  block: 'csintro',
  title: bi('Задача коммивояжёра и взрыв перебора', 'The travelling salesman problem and the explosion of brute force'),
  summary: bi(
    'Маршрут курьера через все адреса — знаменитая задача коммивояжёра. На модели «Маршрут курьера» вы проложите маршрут руками, увидите, как перебор справляется с девятью адресами и почему на тринадцати его уже не дождаться. Потом две быстрые эвристики, «ближайший сосед» и распутывание пересечений 2-opt, дадут маршрут немного длиннее лучшего за доли секунды.',
    'The courier’s route through all the addresses is the famous travelling salesman problem. On the model “The courier’s route” you will lay a route by hand and see how brute force copes with nine addresses and why on thirteen one can no longer wait for it. Then two fast heuristics, nearest neighbour and untangling crossings with 2-opt, will give a route a little longer than the best in a fraction of a second.'),
  introduces: ['csintro.tsp', 'csintro.polynomial-time', 'csintro.approximation', 'csintro.local-search'],
  uses: uses('brute-force', 'greedy', 'heuristic', 'exponential-growth', 'growth-rate', 'big-o', 'graph', 'weighted-graph', 'shortest-path', 'dijkstra', 'tree', 'list', 'function'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [S.sedgewick], en: [S.sedgewick] },
  sections: [
    text('hook',
      'Вернёмся к курьеру «Северной пристани». Найти самый короткий замкнутый маршрут, который проходит через все адреса по одному разу и возвращается в начало, — это **задача коммивояжёра**, одна из самых известных задач информатики. Адреса и расстояния между ними — взвешенный граф из модуля 12, но кратчайший путь между двумя вершинами здесь не поможет: маршрут должен пройти через все вершины сразу, и его длина зависит от порядка объезда.',
      'Let us return to the North Pier courier. Finding the shortest closed route that passes through every address once and returns to the start is the **travelling salesman problem**, one of the best known problems of computer science. The addresses and the distances between them form a weighted graph from module 12, but a shortest path between two vertices will not help here: the route has to pass through all the vertices at once, and its length depends on the order of the visits.',
      'hook'),
    text('growth',
      'Через n адресов проходит (n − 1)!/2 разных замкнутых маршрутов: начало закреплено, остальные адреса переставляются, а каждый маршрут встречается дважды, в прямую и в обратную сторону. Для 5 адресов маршрутов 12, для 9 — 20 160, для 12 — 19 958 400, для 13 — уже 239 500 800, а для 20 — около 6·10¹⁶. Каждый новый адрес умножает число маршрутов на число уже имеющихся адресов.\n\nАлгоритмы, число шагов которых ограничено степенью размера входа, например n² или n³, называют работающими за **полиномиальное время**. Поиск в ширину, алгоритм Дейкстры и рюкзак таблицей при небольшой грузоподъёмности такие. Факториал и 2ⁿ растут быстрее любой степени, и перебор на них захлёбывается, сколько бы ни ускорялись компьютеры. Для задачи коммивояжёра алгоритм с полиномиальным временем, который всегда находит кратчайший маршрут, никому найти не удалось.',
      'There are (n − 1)!/2 different closed routes through n addresses: the start is fixed, the other addresses are rearranged, and each route occurs twice, forwards and backwards. For 5 addresses there are 12 routes, for 9 there are 20,160, for 12 there are 19,958,400, for 13 already 239,500,800, and for 20 about 6·10¹⁶. Each new address multiplies the number of routes by the number of addresses already there.\n\nAlgorithms whose number of steps is bounded by a power of the input size, such as n² or n³, are said to run in **polynomial time**. Breadth-first search, Dijkstra’s algorithm and the knapsack table with a small capacity are like that. A factorial and 2ⁿ grow faster than any power, and brute force chokes on them however fast computers become. For the travelling salesman problem nobody has managed to find an algorithm with polynomial time that always finds the shortest route.',
      'explain'),
    text('model-intro',
      'В модели ниже склад и восемь адресов, всего девять точек. Проложите маршрут сами, щёлкая по адресам по порядку, и запишите его длину. Затем запустите перебор всех маршрутов. Добавьте адреса до тринадцати и снова нажмите кнопку перебора: теперь модель не будет перебирать, а оценит, сколько бы это заняло.',
      'In the model below there are the warehouse and eight addresses, nine points in all. Lay a route yourself by clicking the addresses in order, and note its length. Then run the search through all the routes. Add addresses up to thirteen and press the search button again: now the model will not search but will estimate how long it would take.',
      'try'),
    { id: 'courier', kind: 'widget', step: 'try', widget: 'csintro.courier', props: {} },
    howto('courier-howto',
      'Квадрат с номером 0 — склад, кружки — адреса; одна клетка карты — 100 метров. Список «Щелчок по карте» переключает, что делает щелчок: прокладывает маршрут или ставит и убирает адреса. Кнопки «Поехать на …» под картой прокладывают маршрут с клавиатуры, «Добавить адрес» и «Убрать последний адрес» меняют число адресов. «Ближайший сосед» строит маршрут жадно, «Распутать» улучшает показанный маршрут по одному шагу или до конца. Красный пунктир отмечает отрезки, которые пересекаются. Таблица под картой собирает длины всех маршрутов.',
      'The square numbered 0 is the warehouse, the circles are addresses; one map unit is 100 metres. The list “A click on the map” switches what a click does: it lays a route or puts and removes addresses. The “Drive to …” buttons under the map lay a route from the keyboard, and “Add an address” and “Remove the last address” change the number of addresses. Nearest neighbour builds a route greedily, and Untangle improves the shown route one step at a time or to the end. A red dashed line marks legs that cross. The table under the map collects the lengths of all the routes.'),
    text('model-meaning',
      'Перебор девяти адресов проверяет 20 160 маршрутов за мгновение. Тринадцати адресам он нужен в 239 500 800 / 20 160 ≈ 11 880 раз дольше, и модель показывает, во сколько времени это обошлось бы на вашем устройстве; для двадцати адресов счёт идёт на годы. Поэтому на практике маршруты строят эвристиками. «Ближайший сосед» — жадный алгоритм: он всегда едет к ближайшему непосещённому адресу и под конец часто вынужден возвращаться через весь город, оставляя пересечения. Маршрут с пересечением всегда можно сократить: если развернуть кусок маршрута между двумя пересекающимися отрезками, они заменятся двумя другими, а в треугольнике сумма двух сторон больше третьей. Это шаг 2-opt.\n\nПовторяя такие шаги, пока они сокращают маршрут, получают **локальный поиск**: начать с какого-то решения и улучшать его мелкими изменениями, пока улучшения находятся. Локальный поиск останавливается в локальном оптимуме, где ни одна мелкая замена уже не помогает, но этот оптимум не обязательно лучший. На случайных наборах из 200 адресов ближайший сосед в нашей проверке дал маршруты на 21–28 % длиннее эталона, а после 2-opt они оказались длиннее эталона всего на 3–8 %.',
      'Brute force on nine addresses checks 20,160 routes in an instant. Thirteen addresses need 239,500,800 / 20,160 ≈ 11,880 times longer, and the model shows how much time that would take on your device; for twenty addresses the count runs into years. So in practice routes are built with heuristics. Nearest neighbour is a greedy algorithm: it always drives to the nearest unvisited address and towards the end often has to come back across the whole city, leaving crossings. A route with a crossing can always be shortened: if the piece of the route between two crossing legs is reversed, they are replaced by two others, and in a triangle two sides together are longer than the third. This is a 2-opt step.\n\nRepeating such steps as long as they shorten the route gives **local search**: start with some solution and improve it by small changes as long as improvements can be found. Local search stops at a local optimum, where no small change helps any more, but this optimum is not necessarily the best. On random sets of 200 addresses, in our check, nearest neighbour gave routes 21–28% longer than the reference, and after 2-opt they turned out only 3–8% longer.',
      'explain'),
    ...more(
      text('approx',
        'У эвристик нет гарантии: можно подобрать адреса, на которых ближайший сосед ошибётся сильно. Алгоритм, который работает быстро и при этом гарантирует, во сколько раз его ответ хуже лучшего, называют **приближённым алгоритмом**. Для адресов на плоскости такой алгоритм несложно построить. Сначала соединим все адреса кратчайшим деревом, это первая задача той самой статьи Дейкстры 1959 года. Кратчайший маршрут без одного отрезка тоже соединяет все адреса, поэтому дерево не длиннее кратчайшего маршрута. Обойдём дерево по кругу, пройдя каждое его ребро дважды: выйдет не больше двух кратчайших маршрутов. Остаётся пропускать уже посещённые адреса и ехать сразу к следующему новому, а прямая дорога не длиннее объезда. Получается маршрут, который гарантированно не длиннее двух кратчайших, и строится он за полиномиальное время.',
        'Heuristics come with no guarantee: one can choose addresses on which nearest neighbour goes badly wrong. An algorithm that works fast and also guarantees how many times worse its answer is than the best is called an **approximation algorithm**. For addresses on a plane such an algorithm is not hard to build. First connect all the addresses with the shortest tree; this is the first problem of that very 1959 paper by Dijkstra. The shortest route without one leg also connects all the addresses, so the tree is no longer than the shortest route. Walk round the tree, passing each of its edges twice: this gives at most two shortest routes. It remains to skip addresses already visited and drive straight to the next new one, and a straight road is no longer than a detour. The result is a route guaranteed to be no longer than two shortest routes, and it is built in polynomial time.')),
    text('len-intro',
      'Чтобы сравнивать маршруты, нужно уметь считать их длину. Не забудьте обратный путь от последнего адреса к первому.',
      'To compare routes, one has to compute their length. Do not forget the way back from the last address to the first.',
      'practice'),
    code('tour-length', TOUR_LEN, { step: 'practice' }),
    text('nn-intro',
      'Теперь напишите ближайшего соседа. Это понадобится в лабораторной, где адресов будет двести.',
      'Now write nearest neighbour. You will need it in the lab, where there will be two hundred addresses.',
      'practice'),
    code('nearest', NN, { step: 'practice' }),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};

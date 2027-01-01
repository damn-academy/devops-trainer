// The exam of part 3 (csintro.exam.part3), after module 13: algorithms.
// Ten tasks are drawn, one from each pool, in situations the module exams
// did not use: a graph algorithm in code (critical, 20: pieces of a broken
// network or the villages an ambulance reaches in time), the choice of a
// data structure (critical, 10), the growth rate read from code (critical,
// 10), a sort to a specification (10), a data structure put to work (10),
// the fastest path and the path with the fewest roads on a drawn map (10),
// the indices binary search looks at (5), a strategy (10), P and NP (5) and
// graphlib from the offline page (beyond, 10), plus an "explain" question.
// Every number on the map and in the search items was computed by running
// the algorithm (foundations/intro/build/log-w5.md).

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTab, examTask, mcq, options, predict } from '../shared';
import { P3_BUILD, P3_GROUPS, P3_MERGE, P3_SINGLE, P3_TYPED, P3_WAVES, P3_WEIGHT, P3_WITHIN, PART3_TASKS } from './part3-tasks';

const MAP = bi(
  '![Карта: кружки S, A, B, C, D и T соединены дорогами, на каждой дороге написано время проезда в минутах: S–A 2, S–B 5, A–B 1, A–C 7, B–D 3, D–C 2, C–T 1, D–T 6](media/csintro/exams/part3-map.svg)',
  '![A map: the circles S, A, B, C, D and T are joined by roads, and each road shows its travel time in minutes: S–A 2, S–B 5, A–B 1, A–C 7, B–D 3, D–C 2, C–T 1, D–T 6](media/csintro/exams/part3-map.svg)',
);

const SEARCH = (target: number) => `a = [3, 8, 15, 21, 27, 34, 40, 52, 60, 71, 85]\ntarget = ${target}\nlo, hi = 0, len(a) - 1\nprobes = []\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    probes.append(mid)\n    if a[mid] == target:\n        break\n    if a[mid] < target:\n        lo = mid + 1\n    else:\n        hi = mid - 1\nprint(probes)\n`;

export const PART3_QUIZ: QuizItem[] = [
  mcq('csintro.exam.part3.choose-a',
    bi('Навигатор хранит карту страны как граф: 50 000 перекрёстков, и у каждого от двух до четырёх соседних перекрёстков. Поиск пути просматривает соседей каждой вершины, до которой дошёл. Как хранить этот граф?', 'A navigator keeps the map of a country as a graph: 50,000 junctions, each with two to four neighbouring junctions. The path search looks at the neighbours of every vertex it reaches. How should the graph be kept?'),
    options(
      [bi('Списком смежности', 'As an adjacency list'), bi('Список хранит около 150 000 записей о соседях, и соседи вершины перечисляются за число её соседей.', 'The list holds about 150,000 neighbour records, and the neighbours of a vertex are listed in time proportional to their number.')],
      [bi('Матрицей смежности, чтобы быстро проверять каждую пару перекрёстков', 'As an adjacency matrix, to check every pair of junctions quickly'), bi('В матрице 50 000 × 50 000 = 2,5 миллиарда клеток, почти все пустые, и чтобы найти соседей, придётся просмотреть всю строку из 50 000 клеток.', 'The matrix has 50,000 × 50,000 = 2.5 billion cells, almost all empty, and finding the neighbours means reading a whole row of 50,000 cells.')],
      [bi('Одним списком всех дорог', 'As one list of all the roads'), bi('Чтобы найти соседей одной вершины, придётся просмотреть все дороги страны.', 'Finding the neighbours of one vertex means reading all the roads of the country.')],
    ), { concepts: ['csintro.adjacency-list', 'csintro.adjacency-matrix'] }),
  mcq('csintro.exam.part3.choose-b',
    bi('Табло у лифтов высотного дома показывает, сколько людей ждёт на каждом этаже. Этажи пронумерованы от 1 до 60, и контроллер сотни раз в секунду обращается к числу на этаже с заданным номером. В чём его хранить?', 'A display by the lifts of a tower shows how many people wait on each floor. The floors are numbered 1 to 60, and the controller reads the number of a given floor hundreds of times a second. What should it be kept in?'),
    options(
      [bi('В массиве, где номер этажа служит индексом', 'In an array indexed by the floor number'), bi('Элемент массива по индексу читается за постоянное время, а номера этажей — подряд идущие небольшие числа.', 'An array element is read by its index in constant time, and the floor numbers are consecutive small numbers.')],
      [bi('В связном списке этажей', 'In a linked list of floors'), bi('Чтобы дойти до этажа k, придётся пройти k узлов по ссылкам.', 'To reach floor k you have to walk k nodes along the links.')],
      [bi('В двоичном дереве поиска по номеру этажа, которое находит этаж за логарифм шагов', 'In a binary search tree by floor number, which finds a floor in logarithmic steps'), bi('Дерево найдёт этаж за несколько сравнений, но массив находит его сразу, без сравнений.', 'A tree finds the floor in a few comparisons, but an array finds it at once, without any.')],
    ), { concepts: ['csintro.array', 'csintro.data-structure'] }),
  mcq('csintro.exam.part3.growth-a',
    bi('Каков порядок роста числа шагов этой функции от длины списка n?\n\n```python\ndef weigh(items):\n    n = len(items)\n    total = 0\n    for i in range(n):\n        j = 1\n        while j < n:\n            total += items[i] * j\n            j *= 2\n    return total\n```', 'What is the growth rate of the number of steps of this function in the length n of the list?\n\n```python\ndef weigh(items):\n    n = len(items)\n    total = 0\n    for i in range(n):\n        j = 1\n        while j < n:\n            total += items[i] * j\n            j *= 2\n    return total\n```'),
    options(
      [bi('O(n log n)', 'O(n log n)'), bi('Внешний цикл делает n повторов, а внутренний удваивает j и потому делает около log₂ n повторов.', 'The outer loop repeats n times, and the inner one doubles j and so repeats about log₂ n times.')],
      [bi('O(n²)', 'O(n²)'), bi('Внутренний цикл не идёт по всем n значениям: j удваивается, а не растёт на единицу.', 'The inner loop does not go through all n values: j doubles rather than grows by one.')],
      [bi('O(log n)', 'O(log n)'), bi('Логарифм даёт только внутренний цикл, а внешний повторяет его n раз.', 'Only the inner loop gives the logarithm, and the outer one repeats it n times.')],
      [bi('O(n)', 'O(n)'), bi('Внутренний цикл не ограничен постоянным числом шагов: при n = 1 000 000 он делает 20 повторов.', 'The inner loop is not bounded by a constant: for n = 1,000,000 it repeats 20 times.')],
      [bi('O(n² log n)', 'O(n² log n)'), bi('Циклов, которые идут по всем n значениям, здесь один, а не два.', 'Only one loop here goes through all n values, not two.')],
    ), { concepts: ['csintro.big-o', 'csintro.logarithm'] }),
  mcq('csintro.exam.part3.growth-b',
    bi('Каков порядок роста числа шагов этой функции от длины списка n?\n\n```python\ndef score(items):\n    best = 0\n    for x in items:\n        best = max(best, x)\n    for x in items:\n        for k in range(3):\n            best += x * k\n    return best\n```', 'What is the growth rate of the number of steps of this function in the length n of the list?\n\n```python\ndef score(items):\n    best = 0\n    for x in items:\n        best = max(best, x)\n    for x in items:\n        for k in range(3):\n            best += x * k\n    return best\n```'),
    options(
      [bi('O(n)', 'O(n)'), bi('Два цикла идут друг за другом, а вложенный цикл всегда делает три повтора: всего около 4n шагов.', 'The two loops run one after the other, and the nested loop always repeats exactly three times: about 4n steps in all.')],
      [bi('O(n²)', 'O(n²)'), bi('Вложенный цикл идёт по `range(3)`, а не по списку, поэтому его длина от n не зависит.', 'The nested loop goes over `range(3)`, not over the list, so its length does not depend on n.')],
      [bi('O(n log n)', 'O(n log n)'), bi('Ни один цикл здесь не уменьшает и не удваивает счётчик, поэтому логарифму неоткуда взяться.', 'No loop here halves or doubles a counter, so there is nowhere for a logarithm to come from.')],
    ), { concepts: ['csintro.big-o', 'csintro.constant-factor'] }),
  mcq('csintro.exam.part3.map-a',
    bi(`Скорая едет из S в T. На карте у каждой дороги написано время проезда в минутах, и ехать по дороге можно в обе стороны.\n\n${MAP.ru}\n\nЗа сколько минут скорая доедет самым быстрым путём?`, `An ambulance drives from S to T. Each road on the map shows its travel time in minutes, and a road can be travelled both ways.\n\n${MAP.en}\n\nHow many minutes does the fastest path take?`),
    options(
      [bi('9 минут', '9 minutes'), bi('Самый быстрый путь S → A → B → D → C → T: 2 + 1 + 3 + 2 + 1 = 9. Алгоритм Дейкстры находит его, потому что раскрывает вершины по возрастанию расстояния: A (2), B (3), D (6), C (8) и T (9).', 'The fastest path is S → A → B → D → C → T: 2 + 1 + 3 + 2 + 1 = 9. Dijkstra’s algorithm finds it because it expands vertices in increasing distance: A (2), B (3), D (6), C (8) and T (9).')],
      [bi('10 минут', '10 minutes'), bi('Путь S → A → C → T занимает 2 + 7 + 1 = 10 минут: в нём меньше дорог, но дорога A–C долгая.', 'The path S → A → C → T takes 2 + 7 + 1 = 10 minutes: it has fewer roads, but the road A–C is slow.')],
      [bi('12 минут', '12 minutes'), bi('Путь S → A → B → D → T занимает 12 минут, а свернуть из D к C и затем к T быстрее: 2 + 1 = 3 минуты вместо 6.', 'The path S → A → B → D → T takes 12 minutes, and turning from D to C and then to T is faster: 2 + 1 = 3 minutes instead of 6.')],
      [bi('8 минут', '8 minutes'), bi('8 минут занимает путь до C, а до T нужна ещё одна минута.', '8 minutes is the distance to C, and one more minute is needed to reach T.')],
    ), { concepts: ['csintro.dijkstra', 'csintro.shortest-path'] }),
  mcq('csintro.exam.part3.map-b',
    bi(`Курьер едет из S в T. На карте у каждой дороги написано время проезда в минутах, и ехать по дороге можно в обе стороны.\n\n${MAP.ru}\n\nСколько дорог в самом быстром пути и сколько дорог в пути, где дорог меньше всего?`, `A courier drives from S to T. Each road on the map shows its travel time in minutes, and a road can be travelled both ways.\n\n${MAP.en}\n\nHow many roads are on the fastest path, and how many on the path with the fewest roads?`),
    options(
      [bi('5 и 3', '5 and 3'), bi('Самый быстрый путь S → A → B → D → C → T занимает 9 минут и идёт по пяти дорогам, а поиск в ширину находит путь из трёх дорог, например S → A → C → T, который занимает 10 минут.', 'The fastest path S → A → B → D → C → T takes 9 minutes over five roads, while breadth-first search finds a path of three roads, such as S → A → C → T, which takes 10 minutes.')],
      [bi('3 и 3', '3 and 3'), bi('Путь из трёх дорог занимает не меньше 10 минут, а самый быстрый путь, на 9 минут, длиннее по числу дорог.', 'A three-road path takes at least 10 minutes, and the fastest path, at 9 minutes, has more roads.')],
      [bi('5 и 5', '5 and 5'), bi('Поиск в ширину не смотрит на минуты и находит путь S → A → C → T из трёх дорог.', 'Breadth-first search ignores the minutes and finds the path S → A → C → T of three roads.')],
      [bi('4 и 3', '4 and 3'), bi('Путь S → A → B → D → T из четырёх дорог занимает 12 минут и не самый быстрый.', 'The four-road path S → A → B → D → T takes 12 minutes and is not the fastest.')],
    ), { concepts: ['csintro.bfs', 'csintro.dijkstra', 'csintro.weighted-graph'] }),
  predict('csintro.exam.part3.bin-a', bi('Какие индексы посмотрит двоичный поиск числа 60 в этом списке?', 'Which indices will binary search look at when it searches for 60 in this list?'), SEARCH(60), {
    options: options(
      ['[5, 8]', bi('Середина всего списка — индекс 5, там 34, и это меньше 60; в правой половине, с 6 по 10, середина — индекс 8, и там 60.', 'The middle of the whole list is index 5, holding 34, less than 60; in the right half, 6 to 10, the middle is index 8, holding 60.')],
      ['[5, 7, 8]', bi('После индекса 5 поиск берёт середину отрезка 6–10, то есть (6 + 10) // 2 = 8, а не 7.', 'After index 5 the search takes the middle of 6–10, that is (6 + 10) // 2 = 8, not 7.')],
      ['[8]', bi('Двоичный поиск не знает, где лежит 60, и начинает с середины списка.', 'Binary search does not know where 60 is and starts in the middle of the list.')],
    ),
    concepts: ['csintro.binary-search'],
  }),
  predict('csintro.exam.part3.bin-b', bi('Какие индексы посмотрит двоичный поиск числа 10, которого нет в списке?', 'Which indices will binary search look at when it searches for 10, which is not in the list?'), SEARCH(10), {
    options: options(
      ['[5, 2, 0, 1]', bi('34 больше 10, отрезок 0–4 и середина 2; 15 больше 10, отрезок 0–1 и середина 0; 3 меньше 10, отрезок 1–1 и индекс 1 с числом 8; после этого lo = 2 больше hi = 1, и поиск заканчивается.', '34 is greater than 10, so 0–4 and middle 2; 15 is greater, so 0–1 and middle 0; 3 is less, so 1–1 and index 1 holding 8; then lo = 2 is greater than hi = 1, and the search ends.')],
      ['[5, 2, 1]', bi('Середина отрезка 0–1 — это (0 + 1) // 2 = 0, поэтому индекс 0 поиск смотрит раньше индекса 1.', 'The middle of 0–1 is (0 + 1) // 2 = 0, so the search looks at index 0 before index 1.')],
      ['[5, 2, 0]', bi('После индекса 0 в отрезке остаётся индекс 1, и поиск смотрит его, прежде чем сдаться.', 'After index 0 the index 1 is still in range, and the search looks at it before giving up.')],
      ['[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]', bi('Так просматривал бы список линейный поиск, а двоичный поиск каждый раз отбрасывает половину отрезка.', 'That is how linear search would read the list, while binary search throws away half of the range each time.')],
    ),
    concepts: ['csintro.binary-search'],
  }),
  mcq('csintro.exam.part3.strategy-a',
    bi('На лестницу из 60 ступенек можно подниматься шагами через одну или через две ступеньки. Нужно посчитать, сколькими способами можно подняться на самый верх. Какой способ и даёт верный ответ, и работает быстро?', 'A staircase of 60 steps can be climbed one or two steps at a time. You need to count the number of ways to climb to the very top. Which method both gives the right answer and runs fast?'),
    options(
      [bi('Заполнять таблицу от нижних ступенек к верхним', 'Fill in a table from the lower steps up'), bi('На ступеньку k приходят со ступеньки k − 1 или k − 2, поэтому число способов для k — сумма двух уже записанных чисел, и 60 сложений дают ответ.', 'Step k is reached from step k − 1 or k − 2, so the count for k is the sum of two numbers already written, and 60 additions give the answer.')],
      [bi('Перебрать все последовательности шагов и посчитать их', 'Go through all the sequences of steps and count them'), bi('Ответ верный, но последовательностей около 2,5 · 10¹², и перебор займёт дни.', 'The answer is right, but there are about 2.5 · 10¹² sequences, and going through them takes days.')],
      [bi('Шагать жадно, каждый раз через две ступеньки', 'Step greedily, two steps at a time'), bi('Жадный шаг даёт один способ подняться, а задача просит посчитать все способы.', 'A greedy step gives one way to climb, and the problem asks for the count of all ways.')],
    ), { concepts: ['csintro.dynamic-programming', 'csintro.brute-force'] }),
  mcq('csintro.exam.part3.strategy-b',
    bi('Хозяин забыл код кодового замка с четырьмя колёсиками, на каждом цифры от 0 до 9. Замок не показывает, угадано ли отдельное колёсико, а проверка одной комбинации занимает секунду. Что можно сказать о переборе?', 'An owner has forgotten the code of a lock with four wheels, each with the digits 0 to 9. The lock does not show whether a single wheel is right, and trying one combination takes a second. What can be said about brute force?'),
    options(
      [bi('Комбинаций 10 000, и перебор займёт меньше трёх часов', 'There are 10,000 combinations, and brute force takes under three hours'), bi('10 · 10 · 10 · 10 = 10 000 комбинаций по секунде — это около 2,8 часа, а другого способа замок не оставляет.', '10 · 10 · 10 · 10 = 10,000 combinations at a second each is about 2.8 hours, and the lock leaves no other way.')],
      [bi('Комбинаций 40', 'There are 40 combinations'), bi('Цифры колёсиков перемножаются, а не складываются: к каждой цифре первого колёсика подходит любая цифра второго.', 'The digits of the wheels multiply rather than add: any digit of the second wheel goes with each digit of the first.')],
      [bi('Быстрее подбирать колёсики жадно, по одному, начиная с первого', 'It is faster to find the wheels greedily, one at a time, from the first'), bi('Замок не говорит, верно ли одно колёсико, поэтому подобрать колёсики по отдельности нельзя.', 'The lock does not say whether one wheel is right, so the wheels cannot be found one by one.')],
    ), { concepts: ['csintro.brute-force', 'csintro.exponential-growth'] }),
  mcq('csintro.exam.part3.np-a',
    bi('Готовое расписание экзаменов для 500 студентов программа проверяет на пересечения за секунду. Найти расписание без пересечений, которое уложится в три дня, никто не умеет быстрее, чем перебирая огромное число вариантов. Что из этого следует?', 'A program checks a finished exam timetable for 500 students for clashes in a second. Nobody knows how to find a clash-free timetable that fits into three days faster than by trying a huge number of options. What follows from this?'),
    options(
      [bi('Задача входит в NP', 'The problem is in NP'), bi('NP — это задачи, у которых предложенное решение проверяется за полиномиальное время; быстрая проверка не говорит, что решение так же быстро находится.', 'NP holds the problems whose proposed solution is checked in polynomial time; a fast check does not mean the solution is found as fast.')],
      [bi('Задача доказанно не решается за полиномиальное время', 'The problem is proved not to be solvable in polynomial time'), bi('Такого доказательства нет: это вопрос P = NP, и он открыт.', 'There is no such proof: this is the question P = NP, and it is open.')],
      [bi('Раз проверка быстрая, то и поиск решения быстрый', 'Since checking is fast, finding a solution is fast too'), bi('Из быстрой проверки быстрый поиск не следует; если бы следовал, это означало бы P = NP.', 'A fast search does not follow from a fast check; if it did, that would mean P = NP.')],
    ), { concepts: ['csintro.class-np', 'csintro.p-vs-np'] }),
  mcq('csintro.exam.part3.np-b',
    bi('Программистка за полиномиальное время свела задачу выполнимости, то есть NP-полную задачу, к своей задаче о раскладке грузов. Что из этого следует для её задачи?', 'A programmer has reduced the satisfiability problem, which is NP-complete, to her cargo-loading problem in polynomial time. What follows for her problem?'),
    options(
      [bi('Она не проще задачи выполнимости', 'It is no easier than satisfiability'), bi('Быстрый алгоритм для раскладки грузов через это сведение решал бы и задачу выполнимости, а с ней и все задачи NP.', 'Through the reduction a fast algorithm for cargo loading would also solve satisfiability, and with it every problem in NP.')],
      [bi('Её задача решается за полиномиальное время', 'Her problem is solvable in polynomial time'), bi('Сведение в эту сторону переносит трудность на её задачу, а не лёгкость на задачу выполнимости.', 'A reduction in this direction carries the hardness over to her problem, not ease over to satisfiability.')],
      [bi('Её задачу нельзя решить никаким алгоритмом', 'No algorithm can solve her problem'), bi('Трудная не значит неразрешимая: перебор решает её, только медленно.', 'Hard does not mean unsolvable: brute force solves it, only slowly.')],
    ), { concepts: ['csintro.reduction', 'csintro.np-complete'] }),
];

const quizTask = (id: string, pool: string, weight: number, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', ...(critical ? { critical: true } : {}), item: PART3_QUIZ.find((q) => q.id === id)! });

export const EXAM_PART3: Exam = {
  id: 'csintro.exam.part3',
  block: 'csintro',
  title: bi('Экзамен части 3: алгоритмы', 'Part 3 exam: algorithms'),
  intro: bi(
    'Экзамен подводит итог модулям 9–13. Он проверяет, умеете ли вы написать алгоритм на графе для новой задачи, выбрать структуру данных под нагрузку, определить порядок роста по коду, написать сортировку по условию, применить стек или словарь, найти путь на карте, проследить двоичный поиск и узнать трудную задачу. Код пишется в редакторах над списком заданий, и проверка запускает его на скрытых тестах, поэтому решение, подогнанное под пример, не пройдёт. В одном задании понадобится справка Python о модуле, которого в курсе не было.',
    'The exam sums up modules 9–13. It checks whether you can write a graph algorithm for a new problem, choose a data structure for a load, tell the growth rate from code, write a sort to a specification, put a stack or a dictionary to work, find a path on a map, follow binary search and recognise a hard problem. Code is written in the editors above the list of tasks, and the check runs it on hidden tests, so a solution fitted to the example will not pass. One task needs Python documentation on a module the course did not cover.'),
  minutes: 75,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(PART3_TASKS),
  tasks: [
    examTask(P3_GROUPS, { weight: 20, critical: true, pool: 'graph', prompt: P3_GROUPS.prompt, concepts: ['csintro.dfs', 'csintro.bfs'] }),
    examTask(P3_WITHIN, { weight: 20, critical: true, pool: 'graph', prompt: P3_WITHIN.prompt, concepts: ['csintro.dijkstra'] }),
    quizTask('csintro.exam.part3.choose-a', 'choose', 10, true),
    quizTask('csintro.exam.part3.choose-b', 'choose', 10, true),
    quizTask('csintro.exam.part3.growth-a', 'growth', 10, true),
    quizTask('csintro.exam.part3.growth-b', 'growth', 10, true),
    examTask(P3_MERGE, { weight: 10, pool: 'sort', prompt: P3_MERGE.prompt, concepts: ['csintro.merge-sort'] }),
    examTask(P3_WEIGHT, { weight: 10, pool: 'sort', prompt: P3_WEIGHT.prompt, concepts: ['csintro.insertion-sort', 'csintro.stability'] }),
    examTask(P3_TYPED, { weight: 10, pool: 'ds', prompt: P3_TYPED.prompt, concepts: ['csintro.stack'] }),
    examTask(P3_SINGLE, { weight: 10, pool: 'ds', prompt: P3_SINGLE.prompt, concepts: ['csintro.hash-table', 'csintro.dictionary'] }),
    quizTask('csintro.exam.part3.map-a', 'map', 10),
    quizTask('csintro.exam.part3.map-b', 'map', 10),
    quizTask('csintro.exam.part3.bin-a', 'bin', 5),
    quizTask('csintro.exam.part3.bin-b', 'bin', 5),
    quizTask('csintro.exam.part3.strategy-a', 'strategy', 10),
    quizTask('csintro.exam.part3.strategy-b', 'strategy', 10),
    quizTask('csintro.exam.part3.np-a', 'np', 5),
    quizTask('csintro.exam.part3.np-b', 'np', 5),
    examTask(P3_BUILD, { weight: 10, beyond: true, pool: 'beyond', prompt: P3_BUILD.prompt, solutionTokens: ['TopologicalSorter', 'static_order'] }),
    examTask(P3_WAVES, { weight: 10, beyond: true, pool: 'beyond', prompt: P3_WAVES.prompt, solutionTokens: ['TopologicalSorter', 'get_ready', 'done'] }),
  ],
  explain: [
    {
      id: 'csintro.part3.x-store',
      prompt: bi(
        'Магазин ищет товар по коду среди миллиона товаров. Один разработчик предлагает держать коды в упорядоченном списке и искать двоичным поиском, другой — держать их в словаре. Объясните, сколько стоит поиск и добавление нового товара в каждом варианте и когда упорядоченный список всё же лучше.',
        'A shop looks up an item by its code among a million items. One developer suggests keeping the codes in a sorted list and using binary search, another suggests a dictionary. Explain what a lookup and the addition of a new item cost in each option and when the sorted list is still better.'),
      keyPoints: [
        bi('Двоичный поиск каждый раз делит отрезок пополам, поэтому на миллион кодов хватает около 20 сравнений, но только в упорядоченном списке.', 'Binary search halves the range each time, so about 20 comparisons are enough for a million codes, but only in a sorted list.'),
        bi('Чтобы список оставался упорядоченным, новый код вставляют на его место, и все элементы после него сдвигаются: вставка стоит O(n).', 'To keep the list sorted, a new code is inserted in its place and every element after it shifts: an insertion costs O(n).'),
        bi('Словарь вычисляет по коду хеш и сразу идёт в нужную ячейку, поэтому и поиск, и добавление в среднем стоят постоянное время.', 'A dictionary computes the hash of the code and goes straight to the right slot, so both a lookup and an addition cost constant time on average.'),
        bi('Словарь не хранит коды по порядку, поэтому вопросы «все коды от A до B» или «ближайший больший код» быстрее решает упорядоченный список.', 'A dictionary does not keep the codes in order, so questions such as “all codes from A to B” or “the next larger code” are answered faster by the sorted list.'),
      ],
    },
  ],
};

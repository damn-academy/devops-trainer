// Lessons 10.4–10.6 of module 10: «Деревья и минимальный остов»,
// «Раскраска и двудольные графы» and «Паросочетания и устойчивые
// паросочетания».

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { GR } from './kit';
import * as G from './problems/gen';
import { CUT, GS_OPTIMAL, GS_STABLE, TREE_EDGES } from './proofs';

export const TREES: Lesson = {
  id: 'csmath.trees-mst',
  block: 'csmath',
  title: bi('Деревья и минимальный остов', 'Trees and the minimum spanning tree'),
  summary: bi(
    'Вы прокладываете кабель между деревнями алгоритмом Краскала и видите, почему он пропускает дороги, замыкающие цикл. Затем вы узнаёте равносильные определения дерева, доказываете, что у дерева с n вершинами n − 1 ребро, и собираете лемму о разрезе, на которой держится жадный выбор.',
    'You lay cable between villages with Kruskal’s algorithm and see why it skips roads that close a cycle. Then you learn the equivalent definitions of a tree, prove that a tree with n vertices has n − 1 edges and assemble the cut lemma that the greedy choice rests on.',
  ),
  introduces: ['csmath.tree', 'csmath.spanning-tree', 'csmath.mst'],
  uses: ['csmath.graph', 'csmath.path', 'csmath.connectivity', 'csmath.degree', 'csmath.induction', 'csmath.contradiction-proof'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, GR.kruskal),
  sections: [
    text(
      'hook',
      'Шесть деревень нужно соединить кабелем связи, и класть его можно только вдоль дорог. Каждая дорога имеет свою цену кабеля, и нужна самая дешёвая сеть, по которой из любой деревни можно связаться с любой. Перебирать все сети долго даже для шести деревень, а для тысячи невозможно. Модель ниже показывает простой жадный способ: брать самую дешёвую дорогу, которая ещё что-то добавляет.',
      'Six villages must be joined by a communication cable, and it can only be laid along roads. Each road has its own cable price, and the cheapest network through which every village can reach every other is needed. Trying all networks takes long even for six villages and is impossible for a thousand. The model below shows a simple greedy way: take the cheapest road that still adds something.',
      'hook',
    ),
    model(
      'kruskal',
      'csmath.m10.kruskal',
      bi(
        'Модель сама проигрывает алгоритм: берёт дороги от дешёвых к дорогим, пропускает дорогу C–E за 3, потому что деревни C и E уже соединены через D, и заканчивает сетью ценой 14 из пяти дорог. Перебор всех сетей даёт тот же минимум. Сдвиньте отмеченную ручку «Цена кабеля по дороге B–D» и посмотрите, войдёт ли дорога в сеть. Когда вы измените цену второй раз, модель спросит, войдёт ли дорога при новой цене.',
        'The model plays the algorithm by itself: it takes roads from cheap to dear, skips the road C–E at 3 because villages C and E are already joined through D, and ends with a network of five roads costing 14. Trying every network gives the same minimum. Move the marked knob “The price of cable along road B–D” and see whether the road enters the network. When you change the price a second time, the model asks whether the road enters at the new price.',
      ),
    ),
    text(
      'tree',
      'Сеть, которую построила модель, связна, и в ней нет циклов: лишняя дорога ничего бы не добавила. Связный граф без циклов называют **[[csmath.tree|деревом]]**. Для графа с n вершинами следующие свойства равносильны, и любое из них можно взять за определение:\n\n1. граф связен и в нём нет циклов;\n2. между любыми двумя вершинами ровно один путь;\n3. граф связен и в нём n − 1 ребро;\n4. в графе нет циклов и n − 1 ребро.\n\nНапример, из второго следует первое: если бы был цикл, между двумя его вершинами было бы два пути, по одной и по другой дуге цикла. Вершину степени 1 называют листом. У дерева, где хотя бы две вершины, хотя бы два листа: это концы самого длинного пути.',
      'The network the model built is connected and has no cycles: an extra road would add nothing. A connected graph without cycles is called a **[[csmath.tree|tree]]**. For a graph with n vertices the following properties are equivalent, and any of them can serve as the definition:\n\n1. the graph is connected and has no cycles;\n2. there is exactly one path between any two vertices;\n3. the graph is connected and has n − 1 edges;\n4. the graph has no cycles and n − 1 edges.\n\nFor instance, the second gives the first: if there were a cycle, two of its vertices would have two paths between them, along one arc of the cycle and along the other. A vertex of degree 1 is called a leaf. A tree with at least two vertices has at least two leaves: the ends of its longest path.',
    ),
    proof('tree-edges', TREE_EDGES.steps, bi('У дерева с n вершинами n − 1 ребро', 'A tree with n vertices has n − 1 edges'), bi('Запишите шагами доказательство индукцией по n. В шаге индукции уберите из дерева лист.', 'Write in steps the proof by induction on n. In the induction step remove a leaf from the tree.')),
    task({ id: 'forest', title: bi('Рёбра леса', 'The edges of a forest'), prompt: bi('В графе без циклов вершин {n}, и он состоит из {k} {kn}. Сколько в нём рёбер?', 'A graph without cycles with {n} vertices consists of {k} trees. How many edges does it have?'), gen: G.forestEdges }),
    text(
      'mst',
      '**[[csmath.spanning-tree|Остовное дерево]]** связного графа — дерево, которое содержит все его вершины и часть рёбер. Если у рёбер есть веса (цены), **[[csmath.mst|минимальное остовное дерево]]** — остовное дерево с наименьшей суммой весов. Алгоритм Краскала строит его так: перебирает рёбра от лёгких к тяжёлым и берёт ребро, если его концы ещё не соединены уже взятыми рёбрами; иначе ребро замкнуло бы цикл, и его пропускают. Когда взято n − 1 ребро, дерево готово.\n\nПочему жадный выбор не ошибается? Возьмём любое разбиение вершин на две части. Самое дешёвое ребро между частями можно взять в минимальное остовное дерево: если какое-то минимальное дерево его не содержит, добавим его, получим цикл, и в цикле найдётся другое ребро между частями, не дешевле. Заменим его на наше, и вес не вырастет. Это лемма о разрезе. Алгоритм Краскала каждый раз берёт самое дешёвое ребро между компонентой одного из его концов и всеми остальными вершинами, поэтому лемма применима на каждом шаге.',
      'A **[[csmath.spanning-tree|spanning tree]]** of a connected graph is a tree that contains all its vertices and some of its edges. If the edges have weights (prices), a **[[csmath.mst|minimum spanning tree]]** is a spanning tree with the smallest total weight. Kruskal’s algorithm builds it like this: it goes through the edges from light to heavy and takes an edge if its ends are not yet joined by edges already taken; otherwise the edge would close a cycle, and it is skipped. When n − 1 edges are taken, the tree is ready.\n\nWhy does the greedy choice not go wrong? Take any split of the vertices into two parts. The cheapest edge between the parts can be put into a minimum spanning tree: if some minimum tree does not contain it, add it, get a cycle, and the cycle has another edge between the parts that is no cheaper. Replace that edge with ours, and the weight does not grow. This is the cut lemma. Kruskal’s algorithm always takes the cheapest edge between the component of one of its ends and all other vertices, so the lemma applies at every step.',
    ),
    proof('cut', CUT.blocks, bi('Лемма о разрезе', 'The cut lemma'), bi('Соберите из блоков доказательство леммы о разрезе. Один блок лишний.', 'Assemble from blocks the proof of the cut lemma. One block is extra.')),
    check('mst-try', [
      math('csmath.trees-mst.s0', bi('Посчитайте сами, прежде чем смотреть ответ. Деревни A, B, C, D; цены дорог: A–B 1, B–C 2, A–C 3, C–D 4, B–D 5. Сколько стоит самая дешёвая сеть, связывающая все деревни?', 'Count it yourself before looking at the answer. Villages A, B, C, D; road prices: A–B 1, B–C 2, A–C 3, C–D 4, B–D 5. How much does the cheapest network joining all the villages cost?'), { type: 'number', value: '7', exact: true, mistakes: [{ id: 'cycle', answer: '6', why: bi('1 + 2 + 3 = 6 — три самые дешёвые дороги, но A–C замыкает цикл A–B–C, а деревня D остаётся без связи. Её подключает C–D за 4: 1 + 2 + 4 = 7.', '1 + 2 + 3 = 6 is the three cheapest roads, but A–C closes the cycle A–B–C, and village D stays unconnected. C–D at 4 connects it: 1 + 2 + 4 = 7.') }] }, { concepts: ['csmath.mst'] }),
    ]),
    task({ id: 'mst-weight', title: bi('Самая дешёвая сеть', 'The cheapest network'), prompt: bi('Вершины A, B, C, D, E; веса рёбер: {list}. Чему равен вес минимального остовного дерева?', 'Vertices A, B, C, D, E; edge weights: {list}. What is the weight of the minimum spanning tree?'), gen: G.mstWeight }),
    ...only(
      ['experienced'],
      text(
        'dsu',
        'Главная работа алгоритма Краскала — вопрос «соединены ли уже концы ребра». Отвечают на него лесом непересекающихся множеств: у каждой вершины есть ссылка на «родителя», корень дерева ссылок — имя компоненты, а слияние компонент — одна новая ссылка. С двумя приёмами, сжатием путей и подвешиванием меньшего дерева к большему, обе операции почти мгновенны, и время алгоритма определяет сортировка рёбер.',
        'The main work of Kruskal’s algorithm is the question “are the ends of this edge already joined”. It is answered with a disjoint-set forest: every vertex has a link to a “parent”, the root of the tree of links names the component, and merging components is one new link. With two tricks, path compression and hanging the smaller tree under the larger, both operations are nearly instant, and the time of the algorithm is set by sorting the edges.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.trees-mst.exit-skip',
        bi('Почему алгоритм Краскала пропускает ребро, концы которого уже соединены?', 'Why does Kruskal’s algorithm skip an edge whose ends are already joined?'),
        options(
          [bi('Оно замкнуло бы цикл и ничего не добавило', 'It would close a cycle and add nothing'), bi('Концы уже связаны, поэтому ребро только увеличит вес, а дерево с циклом перестанет быть деревом.', 'The ends are already linked, so the edge only adds weight, and a tree with a cycle is no longer a tree.')],
          [bi('Оно всегда дороже остальных', 'It is always dearer than the rest'), bi('Нет: рёбра перебираются по возрастанию цены, и пропущенное ребро бывает дешевле тех, что возьмут позже.', 'No: edges are taken in order of price, and a skipped edge may be cheaper than those taken later.')],
          [bi('Потому что у дерева не больше n рёбер', 'Because a tree has at most n edges'), bi('У дерева n − 1 ребро, но причина пропуска не в счёте, а в цикле: ребро может прийти задолго до конца.', 'A tree has n − 1 edges, but the reason for skipping is the cycle, not the count: the edge may come long before the end.')],
        ),
        { concepts: ['csmath.mst'] },
      ),
      math('csmath.trees-mst.exit-edges', bi('Сколько рёбер у остовного дерева связного графа с 25 вершинами и 60 рёбрами?', 'How many edges does a spanning tree of a connected graph with 25 vertices and 60 edges have?'), { type: 'number', value: '24', exact: true, mistakes: [{ id: 'all', answer: '60', why: bi('Остовное дерево берёт только часть рёбер: у любого дерева с 25 вершинами 24 ребра.', 'A spanning tree takes only some of the edges: every tree with 25 vertices has 24 edges.') }, { id: 'n', answer: '25', why: bi('С 25 рёбрами на 25 вершинах появился бы цикл: у дерева на одно ребро меньше, чем вершин.', 'With 25 edges on 25 vertices there would be a cycle: a tree has one edge fewer than vertices.') }] }, { concepts: ['csmath.tree', 'csmath.spanning-tree'] }),
    ]),
  ],
};

export const COLORING: Lesson = {
  id: 'csmath.coloring-bipartite',
  block: 'csmath',
  title: bi('Раскраска и двудольные графы', 'Colouring and bipartite graphs'),
  summary: bi(
    'Вы составляете расписание экзаменов жадной раскраской и видите, что порядок экзаменов меняет число дней. Затем вы узнаёте, что такое хроматическое число, какие графы раскрашиваются в два цвета и почему этому мешают только циклы нечётной длины.',
    'You draw up an exam timetable with a greedy colouring and see that the order of the exams changes the number of days. Then you learn what the chromatic number is, which graphs can be coloured with two colours and why only cycles of odd length prevent it.',
  ),
  introduces: ['csmath.coloring', 'csmath.bipartite'],
  uses: ['csmath.graph', 'csmath.path', 'csmath.connectivity', 'csmath.tree', 'csmath.sat', 'csmath.contradiction-proof'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'Восемь экзаменов нужно разложить по дням так, чтобы ни у одного студента не было двух экзаменов в один день. Какие экзамены нельзя ставить вместе, известно по спискам студентов. Чем меньше дней займёт сессия, тем лучше. Модель ниже раскладывает экзамены жадно: каждый — в самый ранний день, где нет связанных с ним.',
      'Eight exams must be spread over days so that no student has two exams on one day. Which exams cannot go together is known from the lists of students. The fewer days the session takes, the better. The model below places the exams greedily: each on the earliest day that holds no exam linked to it.',
      'hook',
    ),
    model(
      'coloring',
      'csmath.m10.coloring',
      bi(
        'Модель сама проигрывает расписание по номерам экзаменов, от 1 до 8: цвет вершины — день, подпись рядом — тот же день словом. Ей понадобилось четыре дня, хотя хватило бы двух. Переключите отмеченную ручку «Порядок, в котором расписание берёт экзамены» на «верхний ряд, потом нижний» и посмотрите, сколько дней займёт сессия. Потом включите «Ещё один студент сдаёт экзамены 1 и 3»: модель спросит, сколько дней понадобится в лучшем расписании.',
        'The model plays the timetable by exam number, from 1 to 8, by itself: the colour of a vertex is the day, and the label next to it names the day. It needed four days, though two would do. Switch the marked knob “The order in which the schedule takes the exams” to “top row, then bottom row” and see how many days the session takes. Then turn on “One more student takes exams 1 and 3”: the model asks how many days the best timetable will need.',
      ),
    ),
    text(
      'what',
      '**[[csmath.coloring|Раскраска графа]]** — правило, которое даёт каждой вершине цвет так, что соседние вершины получают разные цвета. Расписание экзаменов — раскраска графа, где экзамены — вершины, ребро — общий студент, а цвет — день. Наименьшее число цветов, которым можно раскрасить граф, называют хроматическим числом и обозначают χ(G).\n\nЖадная раскраска берёт вершины по очереди и даёт каждой наименьший цвет, которого нет у её уже раскрашенных соседей. Она всегда даёт правильную раскраску, и цветов в ней не больше, чем наибольшая степень плюс один: у вершины степени d соседи занимают не больше d цветов. Но число цветов зависит от порядка: в графе из модели порядок по номерам дал четыре цвета, а порядок по рядам дал два. Найти хроматическое число любого графа так же трудно, как решить задачу выполнимости из уроков логики, поэтому на практике пользуются жадными раскрасками с удачным порядком.',
      'A **[[csmath.coloring|colouring of a graph]]** is a rule that gives each vertex a colour so that adjacent vertices get different colours. An exam timetable is a colouring of the graph whose vertices are exams, whose edges are shared students and whose colours are days. The smallest number of colours that colour a graph is called its chromatic number and written χ(G).\n\nA greedy colouring takes the vertices in turn and gives each the smallest colour that its already coloured neighbours do not have. It always gives a proper colouring, with at most the largest degree plus one colours: the neighbours of a vertex of degree d take at most d colours. But the number of colours depends on the order: in the graph of the model the order by number gave four colours and the order by rows gave two. Finding the chromatic number of any graph is as hard as the satisfiability problem from the logic lessons, so in practice greedy colourings with a good order are used.',
    ),
    text(
      'bipartite',
      'Граф **[[csmath.bipartite|двудольный]]**, если его вершины можно разделить на две доли так, что каждое ребро соединяет вершины разных долей. Это то же самое, что раскраска в два цвета: доля — цвет. Граф экзаменов из модели двудольный: верхний ряд — одна доля, нижний — другая.\n\nТеорема. Граф двудолен тогда и только тогда, когда в нём нет цикла нечётной длины.\n\nВ одну сторону это видно сразу: цикл чередует доли, и вернуться в начальную долю можно только за чётное число шагов. В другую сторону доли строят так: в каждой компоненте берут вершину r и кладут вершину в первую долю, если кратчайший путь до неё от r чётной длины, и во вторую, если нечётной. Если бы ребро соединило две вершины одной доли, вместе с путями от r оно дало бы замкнутый маршрут нечётной длины, а в нём нашёлся бы нечётный цикл. Модель показала это, когда студент связал экзамены 1 и 3: появился треугольник 1–3–6, и двух дней стало мало.',
      'A graph is **[[csmath.bipartite|bipartite]]** if its vertices can be split into two sides so that every edge joins vertices of different sides. This is the same as a colouring with two colours: a side is a colour. The exam graph of the model is bipartite: the top row is one side and the bottom row the other.\n\nTheorem. A graph is bipartite if and only if it has no cycle of odd length.\n\nOne way is seen at once: a cycle alternates sides, and it can return to its starting side only after an even number of steps. The other way, the sides are built like this: in each component take a vertex r and put a vertex on the first side if its shortest path from r has even length, on the second if odd. If an edge joined two vertices of one side, together with the paths from r it would give a closed walk of odd length, and that walk would contain an odd cycle. The model showed this when a student linked exams 1 and 3: the triangle 1–3–6 appeared, and two days were not enough.',
    ),
    check('bip-try', [
      mcq(
        'csmath.coloring-bipartite.tree',
        bi('Двудольно ли любое дерево?', 'Is every tree bipartite?'),
        options(
          [bi('Да', 'Yes'), bi('В дереве нет циклов вообще, значит, и нечётных; по теореме оно двудольно. Доли — вершины на чётном и на нечётном расстоянии от любой выбранной.', 'A tree has no cycles at all, so no odd ones; by the theorem it is bipartite. The sides are the vertices at even and at odd distance from any chosen one.')],
          [bi('Только если в нём чётное число вершин', 'Only if it has an even number of vertices'), bi('Число вершин не важно: путь из трёх вершин двудолен, доли — {концы} и {середина}.', 'The number of vertices does not matter: a path of three vertices is bipartite, with the sides {the ends} and {the middle}.')],
          [bi('Нет, если в нём есть вершина степени 3', 'No, if it has a vertex of degree 3'), bi('Звезда с центром степени 3 двудольна: центр в одной доле, листья в другой.', 'A star with a centre of degree 3 is bipartite: the centre on one side, the leaves on the other.')],
        ),
        { concepts: ['csmath.bipartite'] },
      ),
    ]),
    task({ id: 'wheel', title: bi('Колесо', 'A wheel'), prompt: bi('Колесо — цикл из {n} вершин и ещё одна вершина в центре, соединённая со всеми вершинами цикла. Чему равно хроматическое число колеса?', 'A wheel is a cycle of {n} vertices plus one more vertex in the centre joined to every vertex of the cycle. What is the chromatic number of the wheel?'), gen: G.wheelColors }),
    task({ id: 'kab', title: bi('Все связи между долями', 'All links between the sides'), prompt: bi('В двудольном графе вершин в одной доле {a}, в другой {b}, и каждая вершина одной доли соединена с каждой вершиной другой. Сколько в нём рёбер?', 'A bipartite graph has {a} vertices on one side and {b} on the other, and every vertex of one side is joined to every vertex of the other. How many edges does it have?'), gen: G.bipartiteEdges }),
    quiz('exit', [
      mcq(
        'csmath.coloring-bipartite.exit-c5',
        bi('Сколько цветов нужно, чтобы раскрасить цикл из пяти вершин?', 'How many colours are needed to colour a cycle of five vertices?'),
        options(
          [bi('Три', 'Three'), bi('Цикл нечётной длины не двудолен, поэтому двух цветов мало, а трёх хватает: последней вершине достаётся третий цвет.', 'A cycle of odd length is not bipartite, so two colours are not enough, and three suffice: the last vertex gets the third colour.')],
          [bi('Два', 'Two'), bi('Чередуя два цвета по циклу из пяти вершин, придём к пятой вершине, соседней с первой и того же цвета.', 'Alternating two colours around a cycle of five vertices brings you to the fifth vertex, adjacent to the first and of the same colour.')],
          [bi('Пять', 'Five'), bi('Пять цветов годятся, но это не наименьшее число: соседей у каждой вершины два, и трёх цветов хватает.', 'Five colours work, but that is not the smallest number: each vertex has two neighbours, and three colours suffice.')],
        ),
        { concepts: ['csmath.coloring', 'csmath.bipartite'] },
      ),
      math('csmath.coloring-bipartite.exit-k', bi('В графе каждая вершина соединена с каждой, и вершин 7. Каково его хроматическое число?', 'In a graph every vertex is joined to every other, and there are 7 vertices. What is its chromatic number?'), { type: 'number', value: '7', exact: true, mistakes: [{ id: 'two', answer: '2', why: bi('Любые две вершины здесь соседние, поэтому все семь должны получить разные цвета.', 'Any two vertices here are adjacent, so all seven must get different colours.') }, { id: 'three', answer: '3', why: bi('Три цвета хватает циклу, но здесь каждая вершина соседствует со всеми шестью другими: нужно семь цветов.', 'Three colours suffice for a cycle, but here each vertex is adjacent to all six others: seven colours are needed.') }] }, { concepts: ['csmath.coloring'] }),
    ]),
  ],
};

export const MATCHINGS: Lesson = {
  id: 'csmath.matchings',
  block: 'csmath',
  title: bi('Паросочетания и устойчивые паросочетания', 'Matchings and stable matchings'),
  summary: bi(
    'Вы узнаёте, когда в двудольном графе можно занять все места (теорема Холла), а затем распределяете выпускников по больницам алгоритмом Гейла — Шепли и пытаетесь улучшить результат. Вы доказываете, что распределение устойчиво и лучше всего для тех, кто делает предложения, и узнаёте, как этот алгоритм распределяет врачей на самом деле.',
    'You learn when all places in a bipartite graph can be filled (Hall’s theorem), then match graduates to hospitals with the Gale–Shapley algorithm and try to improve the result. You prove that the matching is stable and best for those who propose, and learn how this algorithm places doctors in practice.',
  ),
  introduces: ['csmath.matching', 'csmath.hall-theorem', 'csmath.stable-matching'],
  uses: ['csmath.graph', 'csmath.bipartite', 'csmath.degree', 'csmath.pigeonhole', 'csmath.contradiction-proof', 'csmath.bijection'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, GR.hall, GR.galeShapley, GR.nobel2012, GR.nobelPopular),
  sections: [
    text(
      'hook',
      'Каждый год выпускники медицинских вузов ищут место в больницах, а больницы выбирают выпускников. Если распределить их как попало, найдутся выпускник и больница, которые предпочитают друг друга тем, кого получили, и договорятся в обход; такую пару называют блокирующей. Есть ли распределение, при котором таких пар нет? Модель ниже распределяет четырёх выпускников по четырём больницам по их спискам предпочтений.',
      'Every year medical graduates look for places in hospitals, and hospitals choose graduates. If they are matched at random, there will be a graduate and a hospital who prefer each other to what they got, and they will make a deal on the side; such a pair is called a blocking pair. Is there a matching with no such pairs? The model below matches four graduates to four hospitals by their preference lists.',
      'hook',
    ),
    model(
      'gs',
      'csmath.m10.gale-shapley',
      bi(
        'Модель сама проигрывает раунды: конверты летят от выпускников к больницам, больница держит лучшее предложение (зелёная линия), а отвергнутые конверты обведены красным пунктиром. В конце все распределены: A–1, B–2, C–3, D–4, и блокирующих пар нет. Нажмите отмеченную кнопку «Предложить улучшение: поменять больницы у двух выпускников»: модель поменяет больницы у A и B и найдёт блокирующую пару. Когда вы нажмёте кнопку второй раз, модель спросит, найдётся ли пара снова. Ручка «Кто рассылает предложения» отдаёт предложения больницам.',
        'The model plays the rounds by itself: envelopes fly from graduates to hospitals, a hospital holds the best offer (a green line), and refused envelopes have a red dashed outline. In the end everyone is placed: A–1, B–2, C–3, D–4, and there is no blocking pair. Press the marked button “Suggest an improvement: swap the hospitals of two graduates”: the model swaps the hospitals of A and B and finds a blocking pair. When you press the button a second time, the model asks whether a pair will be found again. The knob “Who sends the offers” gives the offers to the hospitals.',
      ),
    ),
    text(
      'stable',
      'Теперь у каждого есть список предпочтений: выпускник упорядочил больницы, больница — выпускников. Распределение называют **[[csmath.stable-matching|устойчивым]]**, если в нём нет блокирующей пары — выпускника и больницы, которые не распределены друг к другу, но оба предпочитают друг друга тем, кого получили. Алгоритм Гейла — Шепли находит устойчивое распределение всегда. Выпускники по очереди предлагают себя больницам по своему списку сверху вниз; больница держит лучшее предложение из пришедших, не принимая его окончательно, и отказывает остальным; получивший отказ предлагает себя следующей больнице. Когда все пристроены, удерживаемые предложения и есть распределение.',
      'Now everyone has a list of preferences: a graduate ordered the hospitals, a hospital the graduates. A matching is called **[[csmath.stable-matching|stable]]** if it has no blocking pair, a graduate and a hospital who are not matched to each other but both prefer each other to what they got. The Gale–Shapley algorithm always finds a stable matching. The graduates offer themselves to hospitals down their lists from the top; a hospital holds the best offer received so far without accepting it for good, and refuses the rest; a refused graduate offers himself to the next hospital. When everyone is placed, the held offers are the matching.',
    ),
    proof('gs-stable', GS_STABLE.blocks, bi('Распределение устойчиво', 'The matching is stable'), bi('Соберите из блоков доказательство того, что в результате алгоритма нет блокирующей пары. Один блок лишний.', 'Assemble from blocks the proof that the result of the algorithm has no blocking pair. One block is extra.')),
    text(
      'optimal',
      'Когда предложения рассылают больницы, модель даёт другое устойчивое распределение: A–4, B–2, C–3, D–1. Выпускникам A и D оно хуже. Это не случайность: сторона, которая делает предложения, получает лучшее, что ей вообще доступно в устойчивых распределениях. Каждый выпускник получает лучшую больницу из тех, что достаются ему хоть в каком-то устойчивом распределении, а каждая больница получает худшего из своих возможных выпускников.',
      'When the hospitals send the offers, the model gives another stable matching: A–4, B–2, C–3, D–1. It is worse for graduates A and D. This is no accident: the side that makes the offers gets the best it can get in any stable matching. Each graduate gets the best hospital among those he gets in some stable matching, and each hospital gets the worst of its possible graduates.',
    ),
    proof('gs-optimal', GS_OPTIMAL.steps, bi('Предлагающим лучше всего', 'Best for the proposers'), bi('Запишите шагами доказательство от противного: возьмите первый отказ от достижимой больницы и постройте блокирующую пару.', 'Write in steps the proof by contradiction: take the first refusal by a reachable hospital and build a blocking pair.')),
    text(
      'hall',
      'Теперь отложим предпочтения и спросим проще: можно ли хотя бы дать каждому одно из мест, которые ему подходят? Пусть L — кандидаты, R — места, и ребро соединяет кандидата с местом, которое ему подходит. **[[csmath.matching|Паросочетание]]** — набор рёбер, у которых нет общих концов: каждый кандидат получает не больше одного места, и каждое место достаётся не больше чем одному кандидату. Паросочетание покрывает L, если места получили все кандидаты.\n\nДля множества кандидатов S обозначим N(S) множество мест, подходящих хотя бы одному из них. Если для какого-то S мест в N(S) меньше, чем людей в S, то покрыть L нельзя: по [[csmath.pigeonhole|принципу Дирихле]] двоим достанется одно место. **[[csmath.hall-theorem|Теорема Холла]]** утверждает, что других препятствий нет: паросочетание, покрывающее L, существует тогда и только тогда, когда |N(S)| ≥ |S| для каждого S ⊆ L. Доказательство в эту сторону длиннее, и курс его не приводит; его можно найти в книге Lehman, Leighton, Meyer из списка источников.',
      'Now set the preferences aside and ask something simpler: can everyone at least get one of the places that suit them? Let L be the applicants and R the places, and let an edge join an applicant to a place that suits him. A **[[csmath.matching|matching]]** is a set of edges with no common ends: each applicant gets at most one place, and each place goes to at most one applicant. A matching covers L if every applicant got a place.\n\nFor a set of applicants S write N(S) for the set of places that suit at least one of them. If for some S there are fewer places in N(S) than people in S, L cannot be covered: by the [[csmath.pigeonhole|pigeonhole principle]] two would get one place. **[[csmath.hall-theorem|Hall’s theorem]]** says there are no other obstacles: a matching covering L exists if and only if |N(S)| ≥ |S| for every S ⊆ L. The proof of this direction is longer, and the course does not give it; it can be found in the book by Lehman, Leighton and Meyer from the list of sources.',
    ),
    task({ id: 'hall-bound', title: bi('Сколько получат работу', 'How many get a job'), prompt: bi('На {n} вакансий претендуют {n} кандидатов, и каждому подходит любая вакансия, кроме того, что {k} {kn} согласны только на одни и те же {s} {sn}. Сколько кандидатов самое большее получат работу?', '{n} applicants compete for {n} jobs, and every job suits everyone, except that {k} applicants accept only the same {s} jobs. At most how many applicants get a job?'), gen: G.hallBound }),
    ...history(
      'history',
      bi('Распределение врачей и премия 2012 года', 'Placing doctors and the 2012 prize'),
      bi('Похожий алгоритм распределял выпускников-медиков в США с 1950-х годов; в 2012 году Ллойд Шепли и Элвин Рот получили премию по экономике памяти Нобеля за теорию устойчивых распределений и её применение.', 'A similar algorithm has placed medical graduates in the USA since the 1950s; in 2012 Lloyd Shapley and Alvin Roth received the economics prize in memory of Nobel for the theory of stable allocations and its use.'),
      bi(
        'В США выпускники медицинских вузов работают ординаторами в больницах. До начала 1950-х годов больницы боролись за студентов и предлагали им места всё раньше, иногда за несколько лет до выпуска, а ответ требовали в жёсткий срок. В начале 1950-х годов появилась центральная служба распределения, National Resident Matching Program. В 1962 году Дэвид Гейл и Ллойд Шепли опубликовали короткую статью «Приём в колледжи и устойчивость брака» с алгоритмом, который вы видели в модели. В 1984 году Элвин Рот изучил алгоритм службы распределения и обнаружил, что он близок к алгоритму Гейла — Шепли, и предположил, что служба работает именно потому, что даёт устойчивые распределения. В 2012 году Шепли и Рот получили премию Шведского банка по экономике памяти Альфреда Нобеля «за теорию устойчивых распределений и практику проектирования рынков».',
        'In the USA medical graduates work as residents in hospitals. Until the early 1950s hospitals competed for students and offered them places ever earlier, sometimes several years before graduation, and demanded an answer by a strict deadline. In the early 1950s a central clearinghouse appeared, the National Resident Matching Program. In 1962 David Gale and Lloyd Shapley published a short paper “College Admissions and the Stability of Marriage” with the algorithm you saw in the model. In 1984 Alvin Roth studied the clearinghouse’s algorithm, found it close to the Gale–Shapley algorithm and suggested that the clearinghouse worked because it produced stable matchings. In 2012 Shapley and Roth received the Sveriges Riksbank Prize in Economic Sciences in Memory of Alfred Nobel “for the theory of stable allocations and the practice of market design”.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.matchings.exit-block',
        bi('Выпускник X получил больницу 3, а больница 1 получила выпускника Y. X ставит больницу 1 выше больницы 3, а больница 1 ставит Y выше X. Блокируют ли X и больница 1 распределение?', 'Graduate X got hospital 3, and hospital 1 got graduate Y. X ranks hospital 1 above hospital 3, and hospital 1 ranks Y above X. Do X and hospital 1 block the matching?'),
        options(
          [bi('Нет', 'No'), bi('Блокирующая пара — та, где оба предпочитают друг друга. Больница 1 предпочитает своего Y, поэтому с X она не договорится.', 'A blocking pair is one where both prefer each other. Hospital 1 prefers its own Y, so it will not deal with X.')],
          [bi('Да: X хочет в больницу 1', 'Yes: X wants hospital 1'), bi('Желания одной стороны мало: больнице 1 X не нужен, она предпочитает Y.', 'One side’s wish is not enough: hospital 1 does not want X, it prefers Y.')],
          [bi('Да, если Y хочет в больницу 3', 'Yes, if Y wants hospital 3'), bi('Желания Y не делают пару X и больница 1 блокирующей: больница 1 всё равно предпочитает Y выпускнику X.', 'What Y wants does not make X and hospital 1 a blocking pair: hospital 1 still prefers Y to X.')],
        ),
        { concepts: ['csmath.stable-matching'] },
      ),
      mcq(
        'csmath.matchings.exit-hall',
        bi('Трём кандидатам подходят вакансии так: первому — только 1, второму — только 1, третьему — 2 и 3. Что говорит теорема Холла?', 'Three applicants are suited to jobs like this: the first only to 1, the second only to 1, the third to 2 and 3. What does Hall’s theorem say?'),
        options(
          [bi('Всех не устроить', 'Not everyone can be placed'), bi('Для S из первого и второго кандидата N(S) = {1}: двое претендуют на одно место, и условие Холла нарушено.', 'For S of the first and second applicants N(S) = {1}: two compete for one place, and Hall’s condition fails.')],
          [bi('Всех можно устроить: мест три', 'Everyone can be placed: there are three places'), bi('Мест столько же, сколько людей, но первым двоим подходит одно и то же место.', 'There are as many places as people, but the first two are suited to the same single place.')],
          [bi('Теорема здесь неприменима', 'The theorem does not apply here'), bi('Применима: кандидаты и вакансии — две доли двудольного графа.', 'It applies: applicants and jobs are the two sides of a bipartite graph.')],
        ),
        { concepts: ['csmath.hall-theorem', 'csmath.matching'] },
      ),
    ]),
  ],
};

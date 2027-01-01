// Lessons 10.7–10.9 of module 10: «Планарные графы», «Ориентированные
// графы и топологическая сортировка» (the working problem of the module)
// and «Матрица смежности». Matrix multiplication appears in 10.9 only as a
// preview of the linear algebra part.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { GR } from './kit';
import * as G from './problems/gen';
import { PLANAR3, PLANAR4, TOPO } from './proofs';

export const PLANAR: Lesson = {
  id: 'csmath.planar',
  block: 'csmath',
  title: bi('Планарные графы', 'Planar graphs'),
  summary: bi(
    'Вы распутываете граф куба до рисунка без пересечений и пробуете сделать то же с двумя графами, которые не распутываются. Затем вы проверяете формулу Эйлера V − E + F = 2, выводите из неё границы E ≤ 3V − 6 и E ≤ 2V − 4 и доказываете ими, что K₅ и K₃,₃ без пересечений не нарисовать.',
    'You untangle the cube graph into a drawing without crossings and try the same with two graphs that do not untangle. Then you check Euler’s formula V − E + F = 2, derive from it the bounds E ≤ 3V − 6 and E ≤ 2V − 4 and use them to prove that K₅ and K₃,₃ cannot be drawn without crossings.',
  ),
  introduces: ['csmath.planar-graph', 'csmath.euler-formula'],
  uses: ['csmath.graph', 'csmath.tree', 'csmath.connectivity', 'csmath.bipartite', 'csmath.induction', 'csmath.contradiction-proof'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'Печатную плату разводят в один слой: дорожки не должны пересекаться, иначе случится замыкание. Схему можно перерисовать как угодно, переставляя детали, но соединения менять нельзя. Иногда перестановка помогает, а иногда пересечения не убрать никак. Как отличить второй случай, не перебирая все расстановки? Модель ниже предлагает распутать граф куба.',
      'A printed circuit board is routed in one layer: the tracks must not cross, or there will be a short circuit. The circuit can be redrawn in any way by moving the parts, but the connections cannot change. Sometimes moving parts helps, and sometimes the crossings cannot be removed at all. How can the second case be told apart without trying every arrangement? The model below offers to untangle the cube graph.',
      'hook',
    ),
    model(
      'untangle',
      'csmath.m10.untangle',
      bi(
        'Модель открывается графом куба: восемь вершин A–H, двенадцать рёбер, и у этой расстановки шесть пересечений, пересекающиеся рёбра красные. Под рисунком стоят кнопки вершин «A», «B» и так далее. Нажмите отмеченную кнопку «B», а потом кнопку другой вершины: две вершины поменяются местами, и модель пересчитает пересечения. Кнопка «Сделать самый полезный обмен» делает обмен, после которого пересечений меньше всего. После второго обмена модель спросит, можно ли распутать граф совсем. Ручка «Граф» переключает на K₅ и K₃,₃.',
        'The model opens with the cube graph: eight vertices A–H, twelve edges, and this arrangement has six crossings, with the crossing edges red. Under the drawing are the vertex buttons “A”, “B” and so on. Press the marked button “B”, then the button of another vertex: the two vertices swap places, and the model recounts the crossings. The button “Make the most useful swap” makes the swap that leaves the fewest crossings. After the second swap the model asks whether the graph can be untangled completely. The knob “Graph” switches to K₅ and K₃,₃.',
      ),
    ),
    text(
      'what',
      'Граф **[[csmath.planar-graph|планарный]]**, если его можно нарисовать на плоскости так, чтобы рёбра пересекались только в общих концах. Граф куба планарный: его рисуют квадратом внутри квадрата. Важно, что планарность — свойство графа, а не рисунка: у куба есть и рисунки с пересечениями, как тот, с которого начала модель.\n\nРисунок без пересечений делит плоскость на области, их называют гранями; внешняя бесконечная область — тоже грань. **[[csmath.euler-formula|Формула Эйлера]]**: у рисунка связного планарного графа с V вершинами, E рёбрами и F гранями\n\nV − E + F = 2.\n\nУ распутанного куба V = 8, E = 12, и граней шесть: пять внутри и одна внешняя, так что 8 − 12 + 6 = 2.',
      'A graph is **[[csmath.planar-graph|planar]]** if it can be drawn in the plane so that edges meet only at shared ends. The cube graph is planar: it is drawn as a square inside a square. Planarity is a property of the graph, not of a drawing: the cube also has drawings with crossings, like the one the model started from.\n\nA drawing without crossings splits the plane into regions called faces; the outer unbounded region is a face too. **[[csmath.euler-formula|Euler’s formula]]**: a drawing of a connected planar graph with V vertices, E edges and F faces has\n\nV − E + F = 2.\n\nThe untangled cube has V = 8, E = 12 and six faces, five inside and one outside, so 8 − 12 + 6 = 2.',
    ),
    text(
      'why',
      'Формулу доказывают [[csmath.induction|индукцией]] по числу рёбер. Если связный граф — [[csmath.tree|дерево]], то E = V − 1, а грань одна, внешняя: V − (V − 1) + 1 = 2. Если граф не дерево, в нём есть цикл. Уберём ребро цикла: граф останется связным, рёбер станет на одно меньше, а две грани по разные стороны ребра сольются в одну. Значит, E и F уменьшатся на единицу каждое, и V − E + F не изменится; по предположению индукции для меньшего графа оно равно 2.',
      'The formula is proved by [[csmath.induction|induction]] on the number of edges. If a connected graph is a [[csmath.tree|tree]], then E = V − 1, and there is one face, the outer one: V − (V − 1) + 1 = 2. If the graph is not a tree, it has a cycle. Remove an edge of the cycle: the graph stays connected, it has one edge fewer, and the two faces on either side of the edge merge into one. So E and F each drop by one, and V − E + F does not change; by the induction hypothesis it equals 2 for the smaller graph.',
    ),
    task({ id: 'faces', title: bi('Сколько граней', 'How many faces'), prompt: bi('Связный граф нарисован на плоскости без пересечений; у него вершин {V} и рёбер {E}. На сколько граней рисунок делит плоскость, считая внешнюю?', 'A connected graph is drawn in the plane without crossings; it has {V} vertices and {E} edges. Into how many faces does the drawing split the plane, counting the outer one?'), gen: G.faces }),
    text(
      'bounds',
      'Из формулы Эйлера следует, что у планарного графа не может быть слишком много рёбер. Граница каждой грани состоит хотя бы из трёх рёбер, а каждое ребро граничит не больше чем с двумя гранями. Поэтому 3F ≤ 2E, и, подставив F = 2 − V + E, получаем **E ≤ 3V − 6** (при V ≥ 3). Если в графе нет треугольников, граница каждой грани состоит хотя бы из четырёх рёбер, 4F ≤ 2E, и выходит **E ≤ 2V − 4**.\n\nУ K₅, где пять вершин попарно соединены, рёбер 10, а 3·5 − 6 = 9. Неравенство нарушено, значит, K₅ не планарен. У K₃,₃, где три вершины одной доли соединены с тремя вершинами другой, рёбер 9, а 3·6 − 6 = 12, и первое неравенство противоречия не даёт. Но K₃,₃ [[csmath.bipartite|двудольный]], треугольников в нём нет, а 2·6 − 4 = 8 < 9: K₃,₃ тоже не планарен. Поломка в модели показывает эту ловушку: слабая проверка не находит противоречия, и это не доказывает, что граф планарен.',
      'Euler’s formula implies that a planar graph cannot have too many edges. The boundary of each face has at least three edges, and each edge borders at most two faces. So 3F ≤ 2E, and substituting F = 2 − V + E gives **E ≤ 3V − 6** (for V ≥ 3). If the graph has no triangles, the boundary of each face has at least four edges, 4F ≤ 2E, and the result is **E ≤ 2V − 4**.\n\nK₅, where five vertices are joined pairwise, has 10 edges, and 3·5 − 6 = 9. The inequality fails, so K₅ is not planar. K₃,₃, where three vertices of one side are joined to three of the other, has 9 edges, and 3·6 − 6 = 12, so the first inequality gives no contradiction. But K₃,₃ is [[csmath.bipartite|bipartite]], it has no triangles, and 2·6 − 4 = 8 < 9: K₃,₃ is not planar either. The break in the model shows this trap: the weak check finds no contradiction, and that does not prove the graph planar.',
    ),
    proof('planar3', PLANAR3.blocks, bi('E ≤ 3V − 6', 'E ≤ 3V − 6'), bi('Соберите из блоков доказательство границы для любого связного планарного графа. Один блок лишний.', 'Assemble from blocks the proof of the bound for any connected planar graph. One block is extra.')),
    proof('planar4', PLANAR4.steps, bi('E ≤ 2V − 4 без треугольников', 'E ≤ 2V − 4 without triangles'), bi('Запишите шагами доказательство границы для графа без треугольников. Отличие от прошлого доказательства — в одном шаге.', 'Write in steps the proof of the bound for a graph without triangles. It differs from the previous proof in one step.')),
    task({ id: 'planar-max', title: bi('Сколько рёбер поместится', 'How many edges fit'), prompt: bi('Какое наибольшее число рёбер может быть у связного планарного графа{cond}, у которого вершин {V}?', 'What is the largest number of edges a connected planar graph{condEn} with {V} vertices can have?'), gen: G.planarMax }),
    ...only(
      ['experienced'],
      text(
        'kuratowski',
        'K₅ и K₃,₃ — не просто два примера. Теорема Куратовского (1930) утверждает, что граф планарен тогда и только тогда, когда в нём нельзя найти K₅ или K₃,₃, у которых рёбра, возможно, разбиты на цепочки промежуточными вершинами. А проверить планарность можно за время, пропорциональное числу вершин: такой алгоритм в 1974 году предложили Хопкрофт и Тарьян.',
        'K₅ and K₃,₃ are not just two examples. Kuratowski’s theorem (1930) says that a graph is planar if and only if it contains no K₅ or K₃,₃ whose edges may be split into chains by intermediate vertices. And planarity can be checked in time proportional to the number of vertices: such an algorithm was given by Hopcroft and Tarjan in 1974.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.planar.exit-weak',
        bi('У графа 6 вершин и 9 рёбер, и неравенство E ≤ 3V − 6 выполнено: 9 ≤ 12. Что из этого следует?', 'A graph has 6 vertices and 9 edges, and the inequality E ≤ 3V − 6 holds: 9 ≤ 12. What follows from this?'),
        options(
          [bi('Ничего о планарности', 'Nothing about planarity'), bi('Неравенство — необходимое условие: если оно нарушено, граф не планарен, а если выполнено, вопрос остаётся открытым. K₃,₃ с такими числами не планарен.', 'The inequality is a necessary condition: if it fails, the graph is not planar, and if it holds, the question stays open. K₃,₃ with these numbers is not planar.')],
          [bi('Граф планарный', 'The graph is planar'), bi('Это обратное утверждение, и оно неверно: K₃,₃ проходит проверку 9 ≤ 12, но без пересечений его не нарисовать.', 'That is the converse, and it is false: K₃,₃ passes the check 9 ≤ 12 but cannot be drawn without crossings.')],
          [bi('Граф не планарный', 'The graph is not planar'), bi('Неравенство выполнено, поэтому оно ничего не запрещает; граф может быть и планарным, например призма из двух треугольников.', 'The inequality holds, so it forbids nothing; the graph may well be planar, such as the prism of two triangles.')],
        ),
        { concepts: ['csmath.planar-graph'] },
      ),
      math('csmath.planar.exit-faces', bi('Связный планарный граф с 10 вершинами и 15 рёбрами нарисован без пересечений. Сколько у рисунка граней, считая внешнюю?', 'A connected planar graph with 10 vertices and 15 edges is drawn without crossings. How many faces does the drawing have, counting the outer one?'), { type: 'number', value: '7', exact: true, mistakes: [{ id: 'outer', answer: '6', why: bi('Внешняя область — тоже грань: F = 2 − V + E = 2 − 10 + 15 = 7.', 'The outer region is a face too: F = 2 − V + E = 2 − 10 + 15 = 7.') }] }, { concepts: ['csmath.euler-formula'] }),
    ]),
  ],
};

export const DAG: Lesson = {
  id: 'csmath.digraphs-dag',
  block: 'csmath',
  title: bi('Ориентированные графы и топологическая сортировка', 'Directed graphs and topological sorting'),
  summary: bi(
    'Вы сортируете граф понятий первой части курса так, чтобы каждое понятие шло после тех, на которых оно строится, а затем ломаете граф циклом. Вы доказываете, что такой порядок есть тогда и только тогда, когда в графе нет циклов, и узнаёте алгоритм Кана, которым его находят.',
    'You sort the concept graph of part 1 of the course so that each concept comes after those it is built on, then break the graph with a cycle. You prove that such an order exists if and only if the graph has no cycles, and learn Kahn’s algorithm that finds it.',
  ),
  introduces: ['csmath.digraph', 'csmath.dag', 'csmath.topological-sort'],
  uses: ['csmath.graph', 'csmath.path', 'csmath.relation', 'csmath.partial-order', 'csmath.induction', 'csmath.pigeonhole'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, GR.kahn),
  sections: [
    text(
      'hook',
      'В начале модуля мы поставили задачу: расставить понятия первой части курса так, чтобы ни одно не шло раньше тех, на которых оно строится. Та же задача встречается везде, где одно зависит от другого: пакеты ставят после их зависимостей, задачи сборки запускают после тех, чей результат им нужен, курсы читают после обязательных. Модель ниже решает её для настоящего графа понятий этого курса.',
      'At the start of the module we set a problem: line up the concepts of part 1 of the course so that none comes before those it is built on. The same problem appears wherever one thing depends on another: packages are installed after their dependencies, build tasks run after those whose output they need, courses are taken after their prerequisites. The model below solves it for the real concept graph of this course.',
      'hook',
    ),
    model(
      'concepts',
      'csmath.m10.concepts',
      bi(
        'Модель сама проигрывает сортировку графа первой части курса: 71 понятие, цвет точки — модуль, где понятие вводится. На каждом шаге она ставит в ряд слой понятий, в которые больше не входят рёбра от непоставленных, и стирает их рёбра; всего слоёв двенадцать. Переключите отмеченную ручку «Какую часть графа сортировать» на «только модуль 1: логика»: граф станет меньше, и подписи будут видны. Потом включите в разделе «Сломать» поломку «Добавить ребро, по которому „высказывание“ требует понятия, построенного на нём самом»: модель спросит, что сделает сортировка.',
        'The model plays the sort of the part 1 graph by itself: 71 concepts, with the colour of a dot showing the module that introduces the concept. At each step it puts into the line a layer of concepts that no longer have edges coming in from concepts not yet placed, and erases their edges; there are twelve layers in all. Switch the marked knob “Which part of the graph to sort” to “module 1 only: logic”: the graph gets smaller, and the labels become visible. Then turn on the break “Add an edge by which “proposition” needs a concept built on it” in the Break it section: the model asks what the sort will do.',
      ),
    ),
    text(
      'what',
      'В **[[csmath.digraph|ориентированном графе]]** каждое ребро — стрелка из одной вершины в другую, u → v. В графе понятий стрелка идёт от понятия к понятию, которое на нём строится. Путь и цикл в ориентированном графе идут только по стрелкам. Ориентированный граф без ориентированных циклов называют **[[csmath.dag|ациклическим]]**, по-английски DAG (directed acyclic graph).\n\n**[[csmath.topological-sort|Топологический порядок]]** — расстановка вершин в ряд, при которой каждая стрелка идёт слева направо. Такой порядок обычно не один: в модели понятия одного слоя можно переставлять между собой. Порядок, в котором курс вводит понятия, тоже топологический, иначе какой-то урок пользовался бы понятием, которого ещё не было.',
      'In a **[[csmath.digraph|directed graph]]** every edge is an arrow from one vertex to another, u → v. In the concept graph an arrow goes from a concept to a concept built on it. A path and a cycle in a directed graph go along the arrows only. A directed graph without directed cycles is called **[[csmath.dag|acyclic]]**, a DAG (directed acyclic graph).\n\nA **[[csmath.topological-sort|topological order]]** is a line-up of the vertices in which every arrow points from left to right. There is usually more than one such order: in the model the concepts of one layer can be swapped among themselves. The order in which the course introduces concepts is topological too, or some lesson would use a concept that did not exist yet.',
    ),
    text(
      'theorem',
      'Теорема. У конечного ориентированного графа есть топологический порядок тогда и только тогда, когда в нём нет ориентированных циклов.\n\nВ одну сторону это видно сразу: если вершины цикла v₁ → v₂ → … → vₖ → v₁ стоят в ряд, то первая из них в ряду получает стрелку от предыдущей по циклу, а та стоит правее. Модель показала это при поломке: понятия цикла так и не получили места. Обратно доказывают [[csmath.induction|индукцией]] по числу вершин: в графе без циклов есть вершина, в которую не входит ни одна стрелка, её ставят первой и сортируют остальное.',
      'Theorem. A finite directed graph has a topological order if and only if it has no directed cycles.\n\nOne way is seen at once: if the vertices of a cycle v₁ → v₂ → … → vₖ → v₁ are lined up, the first of them in the line gets an arrow from its predecessor on the cycle, which stands to its right. The model showed this with the break: the concepts of the cycle never got a place. The converse is proved by [[csmath.induction|induction]] on the number of vertices: a graph without cycles has a vertex with no incoming arrow, which is put first, and the rest is sorted.',
    ),
    proof('topo', TOPO.steps, bi('Без циклов порядок есть', 'Without cycles an order exists'), bi('Запишите шагами доказательство индукцией. Главный шаг — найти вершину без входящих рёбер; подумайте, что случится, если идти назад по входящим рёбрам.', 'Write in steps the proof by induction. The key step is to find a vertex with no incoming edges; think about what happens when you walk back along incoming edges.')),
    text(
      'kahn',
      'Модель сортировала алгоритмом, который в 1962 году описал Артур Кан. Для каждой вершины считают число входящих стрелок. Вершины с нулём кладут в очередь. Затем берут вершину из очереди, ставят её в ряд и уменьшают счётчик у всех вершин, в которые из неё идут стрелки; вершина, у которой счётчик стал нулём, попадает в очередь. Если очередь опустела, а в ряду стоят не все вершины, в графе есть цикл, и алгоритм может его показать. Каждая стрелка просматривается один раз, поэтому алгоритм быстр даже для графов с миллионами вершин.\n\nОтношение «из u есть путь в v» в ациклическом графе — [[csmath.partial-order|частичный порядок]] (если считать путь длины 0). Топологическая сортировка дополняет его до линейного: ряд, в котором любые две вершины сравнимы и при этом сохранены все сравнения частичного порядка.',
      'The model sorted with an algorithm described by Arthur Kahn in 1962. For each vertex count the incoming arrows. Put the vertices with zero into a queue. Then take a vertex from the queue, put it into the line and lower the counter of every vertex its arrows point to; a vertex whose counter reaches zero joins the queue. If the queue is empty but not all vertices are in the line, the graph has a cycle, and the algorithm can show it. Each arrow is looked at once, so the algorithm is fast even for graphs with millions of vertices.\n\nThe relation “there is a path from u to v” in an acyclic graph is a [[csmath.partial-order|partial order]] (counting the path of length 0). Topological sorting extends it to a linear one: a line in which any two vertices are comparable and every comparison of the partial order is kept.',
    ),
    check('topo-try', [
      mcq(
        'csmath.digraphs-dag.s0',
        bi('Стрелки: A → B, A → C, B → D, C → D. Какой ряд — топологический порядок?', 'Arrows: A → B, A → C, B → D, C → D. Which line is a topological order?'),
        options(
          [bi('A, C, B, D', 'A, C, B, D'), bi('Все четыре стрелки идут слева направо. B и C можно было поставить и в другом порядке.', 'All four arrows point left to right. B and C could also go in the other order.')],
          [bi('A, B, D, C', 'A, B, D, C'), bi('Стрелка C → D идёт справа налево: D стоит раньше C.', 'The arrow C → D points right to left: D stands before C.')],
          [bi('D, B, C, A', 'D, B, C, A'), bi('Это обратный порядок: в нём все стрелки идут справа налево.', 'That is the reverse order: in it every arrow points right to left.')],
        ),
        { concepts: ['csmath.topological-sort'] },
      ),
    ]),
    task({ id: 'topo-small', title: bi('Расставьте по стрелкам', 'Line up by the arrows'), prompt: bi('Стрелки ориентированного графа на вершинах A–F: {list}. Запишите все шесть вершин через запятую в таком порядке, чтобы каждая стрелка шла слева направо.', 'The arrows of a directed graph on vertices A–F: {list}. Write all six vertices separated by commas in an order where every arrow points left to right.'), gen: G.topoSmall }),
    quiz('exit', [
      mcq(
        'csmath.digraphs-dag.exit-cycle',
        bi('Алгоритм Кана остановился, расставив 9 вершин из 12. Что это значит?', 'Kahn’s algorithm stopped after placing 9 of 12 vertices. What does this mean?'),
        options(
          [bi('В графе есть ориентированный цикл', 'The graph has a directed cycle'), bi('У каждой из трёх оставшихся вершин есть входящая стрелка от другой оставшейся; идя назад по таким стрелкам, придём к циклу.', 'Each of the three remaining vertices has an incoming arrow from another remaining one; walking back along such arrows leads to a cycle.')],
          [bi('Три вершины ни с чем не соединены', 'Three vertices are joined to nothing'), bi('Вершина без стрелок имеет счётчик 0, попадает в очередь сразу и получает место.', 'A vertex without arrows has counter 0, joins the queue at once and gets a place.')],
          [bi('Порядок есть, но алгоритм его пропустил', 'An order exists, but the algorithm missed it'), bi('Алгоритм останавливается только тогда, когда порядка нет: по теореме это значит, что есть цикл.', 'The algorithm stops only when there is no order: by the theorem this means there is a cycle.')],
        ),
        { concepts: ['csmath.dag', 'csmath.topological-sort'] },
      ),
      mcq(
        'csmath.digraphs-dag.exit-first',
        bi('Почему в ациклическом графе всегда есть вершина без входящих стрелок?', 'Why does an acyclic graph always have a vertex with no incoming arrows?'),
        options(
          [bi('Иначе, идя назад по стрелкам, мы повторили бы вершину', 'Otherwise, walking back along arrows, we would repeat a vertex'), bi('В графе n вершин; n шагов назад проходят n + 1 вершину, по принципу Дирихле одна повторится, и между повторами лежит цикл.', 'The graph has n vertices; n steps back pass n + 1 vertices, by the pigeonhole principle one repeats, and between the repeats lies a cycle.')],
          [bi('Потому что у вершины A нет входящих стрелок', 'Because vertex A has no incoming arrows'), bi('Имя вершины ни о чём не говорит: стрелки могут входить и в A.', 'The name of a vertex says nothing: arrows may point into A as well.')],
          [bi('Потому что стрелок меньше, чем вершин', 'Because there are fewer arrows than vertices'), bi('Нет: у ациклического графа на четырёх вершинах может быть шесть стрелок, по одной на каждую пару.', 'No: an acyclic graph on four vertices may have six arrows, one for each pair.')],
        ),
        { concepts: ['csmath.dag'] },
      ),
    ]),
  ],
};

export const ADJACENCY: Lesson = {
  id: 'csmath.adjacency',
  block: 'csmath',
  title: bi('Матрица смежности', 'The adjacency matrix'),
  summary: bi(
    'Вы видите, как граф записывается таблицей нулей и единиц, и как из этой таблицы получается другая, где в каждой клетке стоит число маршрутов из двух рёбер. Это первая встреча с умножением таблиц, которое подробно разбирается в части о линейной алгебре.',
    'You see how a graph is written as a table of zeros and ones, and how another table comes from it whose every cell holds the number of walks of two edges. This is the first meeting with multiplying tables, which the linear algebra part covers in detail.',
  ),
  introduces: ['csmath.adjacency-matrix'],
  uses: ['csmath.graph', 'csmath.degree', 'csmath.path', 'csmath.digraph', 'csmath.induction'],
  previews: ['csmath.matrix', 'csmath.matrix-multiplication'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'Программе неудобно хранить рисунок графа: ей нужны числа. Самый прямой способ — таблица, где строки и столбцы помечены вершинами, а в клетке стоит 1, если вершины соединены. Оказывается, такую таблицу можно не только читать: простые вычисления над ней отвечают на вопросы о маршрутах. Модель ниже показывает граф и его таблицу рядом.',
      'A program finds a drawing of a graph awkward to store: it needs numbers. The most direct way is a table whose rows and columns are labelled by vertices, with 1 in a cell if the vertices are joined. Such a table can do more than be read: simple calculations on it answer questions about walks. The model below shows a graph and its table side by side.',
      'hook',
    ),
    model(
      'matrix',
      'csmath.m10.sandbox',
      bi(
        'Модель сама проигрывает три шага: рисует квадрат A–B–C–D с диагональю A–C, записывает его таблицей под рисунком и строит вторую таблицу, где в строке A и столбце C стоит 2, потому что из A в C ведут два маршрута из двух рёбер, через B и через D. Нажмите отмеченную кнопку «B–D»: появится вторая диагональ, и обе таблицы пересчитаются. Проводите и убирайте другие рёбра кнопками и следите, как меняются числа во второй таблице.',
        'The model plays three steps by itself: it draws the square A–B–C–D with the diagonal A–C, writes it as a table under the drawing and builds a second table, where the cell in row A and column C holds 2, because two walks of two edges lead from A to C, through B and through D. Press the marked button “B–D”: the second diagonal appears, and both tables are recomputed. Draw and remove other edges with the buttons and watch the numbers of the second table change.',
      ),
      undefined,
      { params: { view: 'matrix' } },
    ),
    text(
      'what',
      '**[[csmath.adjacency-matrix|Матрица смежности]]** графа с вершинами 1, …, n — таблица A размером n × n, где Aᵢⱼ = 1, если есть ребро из i в j, и Aᵢⱼ = 0, если нет. У неориентированного графа таблица симметрична, Aᵢⱼ = Aⱼᵢ, а сумма чисел строки i — степень вершины i. У [[csmath.digraph|ориентированного графа]] симметрии нет: строка i перечисляет стрелки, выходящие из i, а столбец j — стрелки, входящие в j.\n\nТаблица удобна, когда нужно быстро узнать, соединены ли две вершины: ответ лежит в одной клетке. Но она занимает n² клеток даже для графа с немногими рёбрами, поэтому для больших разреженных графов программы хранят списки соседей, как в лаборатории этого модуля.',
      'The **[[csmath.adjacency-matrix|adjacency matrix]]** of a graph with vertices 1, …, n is an n × n table A where Aᵢⱼ = 1 if there is an edge from i to j and Aᵢⱼ = 0 if not. For an undirected graph the table is symmetric, Aᵢⱼ = Aⱼᵢ, and the sum of row i is the degree of vertex i. For a [[csmath.digraph|directed graph]] there is no symmetry: row i lists the arrows leaving i and column j the arrows entering j.\n\nThe table is handy when one needs to know quickly whether two vertices are joined: the answer sits in one cell. But it takes n² cells even for a graph with few edges, so for large sparse graphs programs keep lists of neighbours, as in the lab of this module.',
    ),
    text(
      'walks',
      'Сколько маршрутов из двух рёбер ведёт из u в v? Такой маршрут — u, k, v, где k — любая вершина, соседняя и с u, и с v. Слагаемое Aᵤₖ·Aₖᵥ равно 1 ровно тогда, когда оба ребра есть, поэтому число маршрутов равно\n\nAᵤ₁·A₁ᵥ + Aᵤ₂·A₂ᵥ + … + Aᵤₙ·Aₙᵥ.\n\nТаблицу из таких сумм для всех u и v называют квадратом матрицы и пишут A². Она получается умножением матрицы на себя: строку u первой таблицы «прикладывают» к столбцу v второй, перемножают числа попарно и складывают. На диагонали A² стоят степени: маршрут u, k, u есть для каждого соседа k.\n\nТо же рассуждение, повторённое [[csmath.induction|индукцией]], показывает, что в клетке (u, v) таблицы Aᵏ, произведения k копий A, стоит число маршрутов длины k из u в v. Умножение матриц — главная операция линейной алгебры, и в части о ней вы узнаете, почему оно устроено именно так. Здесь достаточно правила «строка на столбец».',
      'How many walks of two edges lead from u to v? Such a walk is u, k, v, where k is any vertex adjacent to both u and v. The term Aᵤₖ·Aₖᵥ equals 1 exactly when both edges exist, so the number of walks is\n\nAᵤ₁·A₁ᵥ + Aᵤ₂·A₂ᵥ + … + Aᵤₙ·Aₙᵥ.\n\nThe table of such sums for all u and v is called the square of the matrix and written A². It comes from multiplying the matrix by itself: row u of the first table is “laid against” column v of the second, the numbers are multiplied in pairs and added. The diagonal of A² holds the degrees: the walk u, k, u exists for every neighbour k.\n\nThe same argument, repeated by [[csmath.induction|induction]], shows that cell (u, v) of the table Aᵏ, the product of k copies of A, holds the number of walks of length k from u to v. Matrix multiplication is the main operation of linear algebra, and in the part about it you will learn why it works this way. Here the rule “row times column” is enough.',
    ),
    task({ id: 'walks2', title: bi('Маршруты из двух рёбер', 'Walks of two edges'), prompt: bi('Матрица смежности графа на вершинах A–E записана по строкам: {rows}. Сколько маршрутов из двух рёбер ведёт из {u} в {v}?', 'The adjacency matrix of a graph on vertices A–E is written row by row: {rows}. How many walks of two edges lead from {u} to {v}?'), gen: G.walks2 }),
    quiz('exit', [
      mcq(
        'csmath.adjacency.exit-row',
        bi('Что значит сумма чисел в строке v матрицы смежности неориентированного графа?', 'What does the sum of row v of the adjacency matrix of an undirected graph mean?'),
        options(
          [bi('Степень вершины v', 'The degree of vertex v'), bi('Единицы в строке v отмечают соседей v, и их число — степень.', 'The ones in row v mark the neighbours of v, and their count is the degree.')],
          [bi('Число рёбер графа', 'The number of edges of the graph'), bi('Число рёбер — половина суммы всех клеток таблицы, а не одной строки.', 'The number of edges is half the sum of all cells of the table, not of one row.')],
          [bi('Число маршрутов из двух рёбер, выходящих из v', 'The number of walks of two edges leaving v'), bi('Маршруты из двух рёбер считает таблица A², а строка A считает рёбра, выходящие из v.', 'Walks of two edges are counted by the table A², while a row of A counts the edges leaving v.')],
        ),
        { concepts: ['csmath.adjacency-matrix'] },
      ),
      math('csmath.adjacency.exit-diag', bi('В графе вершина A соединена с B, C и D, и других рёбер у A нет. Какое число стоит в клетке (A, A) таблицы A²?', 'In a graph vertex A is joined to B, C and D, and A has no other edges. What number is in cell (A, A) of the table A²?'), { type: 'number', value: '3', exact: true, mistakes: [{ id: 'zero', answer: '0', why: bi('В самой матрице клетка (A, A) равна 0, петли нет. Но в A² она считает маршруты A, k, A: сходить к соседу и вернуться можно тремя способами.', 'In the matrix itself cell (A, A) is 0, there is no loop. But in A² it counts the walks A, k, A: going to a neighbour and back can be done in three ways.') }] }, { concepts: ['csmath.adjacency-matrix'] }),
    ]),
  ],
};

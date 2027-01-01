// Practice lessons of module 10: the problems book (csmath.m10.problems:
// eighteen generated tasks mixed together and three «find the error»), the
// proof workshop (csmath.m10.proofs), the lab «Графы в коде»
// (csmath.m10.lab-graphs) and the final lesson, where the working problem,
// an order of the course's concepts, is gathered in one place. The last
// section of the final lesson is the module exam callout, followed by the
// callout of the part 3 exam.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { MathGenerator } from '../../../engine/mathcheck/gen';
import { S, both } from '../sources';
import { code, howto, math, mcq, options, proof, quiz, task, text, toExam } from '../shared';
import { GR } from './kit';
import * as G from './problems/gen';
import { CUT, EULER_NEC, EULER_SUF, FIND_CONNECTED_CASE, FIND_EULER_CASE, FIND_GREEDY_CASE, GS_STABLE, HANDSHAKE, PLANAR3, PLANAR4, TOPO, TREE_EDGES, TREE_LEAVES } from './proofs';
import { LAB_GRAPHS_BEGINNER, LAB_GRAPHS_EXPERIENCED } from './tasks';

// ── problems book ──

const g = (id: string, prompt: Bi, gen: MathGenerator, title: Bi): Section => task({ id, title, prompt, gen });
const P = (n: number, ru: string, en: string) => bi(`Задача ${n}. ${ru}`, `Problem ${n}. ${en}`);

const PROBLEMS: Section[] = [
  g('p01', bi('У графа с {n} вершинами степени вершин равны {degs}. Сколько в нём рёбер?', 'A graph with {n} vertices has the degrees {degs}. How many edges does it have?'), G.edgesFromDegrees, P(1, 'Рёбра по степеням', 'Edges from degrees')),
  g('p02', bi('В сети {n} серверов, и каждый соединён кабелем ровно с {d} другими. Сколько в сети кабелей?', 'A network has {n} servers, and each is cabled to exactly {d} others. How many cables does the network have?'), G.regularEdges, P(2, 'Кабели', 'Cables')),
  g('p03', bi('В графе {n} вершин и {e} {en}. Какое наименьшее число компонент связности у него может быть?', 'A graph has {n} vertices and {e} edges. What is the smallest number of connected components it can have?'), G.fewestParts, P(3, 'Наименьшее число частей', 'The fewest parts')),
  g('p04', bi('Связный граф имеет степени вершин {degs}. Какое наименьшее число новых рёбер нужно провести (можно между вершинами, уже соединёнными ребром), чтобы в графе появился эйлеров цикл?', 'A connected graph has the degrees {degs}. What is the smallest number of new edges (also between vertices already joined by an edge) that gives the graph an Euler cycle?'), G.eulerFix, P(4, 'Проверка Эйлера', 'Euler’s check')),
  g('p05', bi('В графе без циклов вершин {n}, и он состоит из {k} {kn}. Сколько в нём рёбер?', 'A graph without cycles with {n} vertices consists of {k} trees. How many edges does it have?'), G.forestEdges, P(5, 'Рёбра леса', 'The edges of a forest')),
  g('p06', bi('Вершины A, B, C, D, E; веса рёбер: {list}. Чему равен вес минимального остовного дерева?', 'Vertices A, B, C, D, E; edge weights: {list}. What is the weight of the minimum spanning tree?'), G.mstWeight, P(6, 'Самая дешёвая сеть', 'The cheapest network')),
  g('p07', bi('Колесо — цикл из {n} вершин и ещё одна вершина в центре, соединённая со всеми вершинами цикла. Чему равно хроматическое число колеса?', 'A wheel is a cycle of {n} vertices plus one more vertex in the centre joined to every vertex of the cycle. What is the chromatic number of the wheel?'), G.wheelColors, P(7, 'Колесо', 'A wheel')),
  g('p08', bi('В двудольном графе вершин в одной доле {a}, в другой {b}, и каждая вершина одной доли соединена с каждой вершиной другой. Сколько в нём рёбер?', 'A bipartite graph has {a} vertices on one side and {b} on the other, and every vertex of one side is joined to every vertex of the other. How many edges does it have?'), G.bipartiteEdges, P(8, 'Все связи между долями', 'All links between the sides')),
  g('p09', bi('Стрелки ориентированного графа на вершинах A–F: {list}. Запишите все шесть вершин через запятую в таком порядке, чтобы каждая стрелка шла слева направо.', 'The arrows of a directed graph on vertices A–F: {list}. Write all six vertices separated by commas in an order where every arrow points left to right.'), G.topoSmall, P(9, 'Порядок по стрелкам', 'An order by the arrows')),
  g('p10', bi('На {n} вакансий претендуют {n} кандидатов, и каждому подходит любая вакансия, кроме того, что {k} {kn} согласны только на одни и те же {s} {sn}. Сколько кандидатов самое большее получат работу?', '{n} applicants compete for {n} jobs, and every job suits everyone, except that {k} applicants accept only the same {s} jobs. At most how many applicants get a job?'), G.hallBound, P(10, 'Условие Холла', 'Hall’s condition')),
  g('p11', bi('Какое наибольшее число рёбер может быть у связного планарного графа{cond}, у которого вершин {V}?', 'What is the largest number of edges a connected planar graph{condEn} with {V} vertices can have?'), G.planarMax, P(11, 'Сколько рёбер поместится', 'How many edges fit')),
  g('p12', bi('Связный граф нарисован на плоскости без пересечений; у него вершин {V} и рёбер {E}. На сколько граней рисунок делит плоскость, считая внешнюю?', 'A connected graph is drawn in the plane without crossings; it has {V} vertices and {E} edges. Into how many faces does the drawing split the plane, counting the outer one?'), G.faces, P(12, 'Грани', 'Faces')),
  g('p13', bi('Матрица смежности графа на вершинах A–E записана по строкам: {rows}. Сколько маршрутов из двух рёбер ведёт из {u} в {v}?', 'The adjacency matrix of a graph on vertices A–E is written row by row: {rows}. How many walks of two edges lead from {u} to {v}?'), G.walks2, P(13, 'Маршруты по матрице', 'Walks from the matrix')),
  g('p14', bi('В графе {n} вершин со степенями {degs}. Сколько у него рёбер?', 'A graph has {n} vertices with the degrees {degs}. How many edges does it have?'), G.edgesFromDegrees, P(14, 'Ещё раз рёбра по степеням', 'Edges from degrees again')),
  g('p15', bi('Связный граф имеет степени вершин {degs}. Сколько рёбер нужно добавить самое меньшее (можно параллельно уже существующим), чтобы граф можно было обойти по всем рёбрам и вернуться в начало?', 'A connected graph has the degrees {degs}. At least how many edges must be added (also parallel to existing ones) so that the graph can be walked along every edge, returning to the start?'), G.eulerFix, P(15, 'Замкнуть обход', 'Close the walk')),
  g('p16', bi('Вершины A, B, C, D, E; цены прокладки кабеля по рёбрам: {list}. Сколько стоит самая дешёвая сеть, связывающая все вершины?', 'Vertices A, B, C, D, E; the cable prices along the edges: {list}. How much does the cheapest network joining all vertices cost?'), G.mstWeight, P(16, 'Кабель подешевле', 'Cheaper cable')),
  g('p17', bi('Стрелки показывают, какая задача сборки должна закончиться раньше другой: {list}. Запишите все шесть задач A–F через запятую в порядке, в котором их можно выполнить.', 'The arrows show which build task must finish before another: {list}. Write all six tasks A–F separated by commas in an order in which they can be run.'), G.topoSmall, P(17, 'Порядок сборки', 'The build order')),
  g('p18', bi('Офисов {n}, и между ними проложены каналы связи, каждый из которых соединяет два офиса; каналов {e}. На какое наименьшее число групп, отрезанных друг от друга, могут распадаться офисы?', 'There are {n} offices with {e} channels laid between them. Into how few groups cut off from each other can the offices fall?'), G.fewestParts, P(18, 'Отрезанные офисы', 'Offices cut off')),
];

export const PROBLEMS_LESSON: Lesson = {
  id: 'csmath.m10.problems',
  block: 'csmath',
  title: bi('Задачник модуля «Графы»', 'Problems of the module «Graphs»'),
  summary: bi('Восемнадцать задач на весь модуль вперемешку: степени и рёбра, связность, эйлеровы циклы, деревья и минимальный остов, раскраска, паросочетания, планарность, порядок по стрелкам и маршруты по матрице. В конце три чужих доказательства с ошибкой.', 'Eighteen problems on the whole module, mixed: degrees and edges, connectivity, Euler cycles, trees and the minimum spanning tree, colouring, matchings, planarity, an order by the arrows and walks from the matrix. At the end, three proofs by someone else with an error.'),
  introduces: [],
  uses: ['csmath.handshake-lemma', 'csmath.connectivity', 'csmath.euler-path', 'csmath.tree', 'csmath.mst', 'csmath.coloring', 'csmath.bipartite', 'csmath.hall-theorem', 'csmath.planar-graph', 'csmath.euler-formula', 'csmath.topological-sort', 'csmath.adjacency-matrix'],
  tier: 'core',
  minutes: 70,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'intro',
      'Задачи идут вперемешку, и в каждой сначала стоит понять, о чём спрашивают: о степенях, о частях графа, о циклах или о порядке. Почти везде помогает маленький рисунок. В задачах на порядок ответ не один: проверка принимает любой порядок, в котором каждая стрелка идёт слева направо.',
      'The problems are mixed, and in each the first thing is to see what is asked: degrees, parts of the graph, cycles or an order. A small drawing helps almost everywhere. In the order problems the answer is not unique: the check accepts any order in which every arrow points left to right.',
      'try',
    ),
    ...PROBLEMS,
    text(
      'find-intro',
      'Последние три задачи — чужие доказательства. В каждом выберите первый неверный шаг и причину, по которой он неверен: из списка или своими словами.',
      'The last three problems are proofs by someone else. In each, choose the first wrong step and the reason it is wrong: from the list or in your own words.',
      'explain',
    ),
    proof('f1', FIND_CONNECTED_CASE, bi('Задача 19. Найдите ошибку', 'Problem 19. Find the error')),
    proof('f2', FIND_EULER_CASE, bi('Задача 20. Найдите ошибку', 'Problem 20. Find the error')),
    proof('f3', FIND_GREEDY_CASE, bi('Задача 21. Найдите ошибку', 'Problem 21. Find the error')),
  ],
};

// ── workshop ──

const BLOCKS_HOWTO = howto(
  'blocks-howto',
  'Строки доказательства перемешаны, и среди них есть лишние. Кнопка «Добавить в доказательство» переносит строку вниз, а стрелки ↑ и ↓ меняют её место. «Проверить» показывает первую строку, которая стоит не на месте или не годится. Годится любой порядок, в котором каждая строка стоит после тех, на которые опирается.',
  'The lines of the proof are shuffled, and some are extra. The Add to the proof button moves a line down, and the arrows ↑ and ↓ change its place. Check shows the first line that is out of place or does not fit. Any order in which every line stands after the lines it rests on is accepted.',
);
const STEPS_HOWTO = howto(
  'steps-howto',
  'В пошаговом режиме для каждого шага выберите утверждение, обоснование и номера шагов, на которые он опирается. Обоснование «по определению», «по лемме» или «по правилу» требует выбрать, какое именно определение, лемма или правило имеется в виду; их список стоит над полем доказательства.',
  'In the step mode, for every step choose the statement, the justification and the numbers of the steps it rests on. The justification “by definition”, “by a lemma” or “by a rule” requires choosing which definition, lemma or rule is meant; their list stands above the proof field.',
);

export const PROOFS_LESSON: Lesson = {
  id: 'csmath.m10.proofs',
  block: 'csmath',
  title: bi('Мастерская доказательств модуля «Графы»', 'Proof workshop of the module «Graphs»'),
  summary: bi('Десять доказательств о графах: лемма о рукопожатиях, два свойства деревьев, критерий Эйлера в обе стороны, лемма о разрезе, устойчивость алгоритма Гейла — Шепли, две границы для планарных графов и существование топологического порядка. Те, что в уроках собирались из блоков, здесь записываются шагами, и наоборот.', 'Ten proofs about graphs: the handshake lemma, two properties of trees, Euler’s criterion both ways, the cut lemma, the stability of the Gale–Shapley algorithm, two bounds for planar graphs and the existence of a topological order. Those assembled from blocks in the lessons are written in steps here, and the other way round.'),
  introduces: [],
  uses: ['csmath.handshake-lemma', 'csmath.tree', 'csmath.euler-path', 'csmath.mst', 'csmath.stable-matching', 'csmath.planar-graph', 'csmath.euler-formula', 'csmath.topological-sort', 'csmath.induction', 'csmath.contradiction-proof', 'csmath.proof-writing'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(S.mcs, GR.galeShapley),
  sections: [
    text(
      'intro',
      'Большинство доказательств о графах держится на трёх приёмах. Первый — посчитать одно и то же двумя способами, как пары «вершина и ребро» в лемме о рукопожатиях или пары «грань и ребро» в границах для планарных графов. Второй — индукция, в которой из графа убирают лист, вершину без входящих стрелок или ребро цикла. Третий — от противного: взять самый длинный маршрут или первый отказ и прийти к противоречию.',
      'Most proofs about graphs rest on three tricks. The first is counting one thing in two ways, like the pairs “vertex and edge” in the handshake lemma or the pairs “face and edge” in the bounds for planar graphs. The second is induction that removes a leaf, a vertex with no incoming arrows or an edge of a cycle. The third is contradiction: take the longest walk or the first refusal and reach a contradiction.',
      'explain',
    ),
    STEPS_HOWTO,
    proof('w1', HANDSHAKE.steps, bi('Доказательство 1. Лемма о рукопожатиях', 'Proof 1. The handshake lemma'), bi('Запишите шагами доказательство подсчётом двумя способами.', 'Write in steps the proof by counting in two ways.')),
    proof('w2', EULER_SUF.steps, bi('Доказательство 2. Эйлеров цикл существует', 'Proof 2. An Euler cycle exists'), bi('Запишите шагами доказательство через самый длинный замкнутый маршрут.', 'Write in steps the proof through the longest closed walk.')),
    proof('w3', CUT.steps, bi('Доказательство 3. Лемма о разрезе', 'Proof 3. The cut lemma'), bi('Запишите шагами доказательство заменой ребра в цикле.', 'Write in steps the proof by swapping an edge on a cycle.')),
    proof('w4', GS_STABLE.steps, bi('Доказательство 4. Устойчивость распределения', 'Proof 4. The stability of the matching'), bi('Запишите шагами доказательство того, что блокирующей пары нет.', 'Write in steps the proof that there is no blocking pair.')),
    proof('w5', PLANAR3.steps, bi('Доказательство 5. E ≤ 3V − 6', 'Proof 5. E ≤ 3V − 6'), bi('Запишите шагами доказательство границы подсчётом пар «грань и ребро».', 'Write in steps the proof of the bound by counting the pairs “face and edge”.')),
    BLOCKS_HOWTO,
    proof('w6', TREE_EDGES.blocks, bi('Доказательство 6. У дерева n − 1 ребро', 'Proof 6. A tree has n − 1 edges'), bi('Соберите из блоков доказательство индукцией. Один блок лишний.', 'Assemble from blocks the proof by induction. One block is extra.')),
    proof('w7', TREE_LEAVES.blocks, bi('Доказательство 7. У дерева хотя бы два листа', 'Proof 7. A tree has at least two leaves'), bi('Соберите из блоков доказательство через самый длинный путь. Один блок лишний.', 'Assemble from blocks the proof through the longest path. One block is extra.')),
    proof('w8', EULER_NEC.blocks, bi('Доказательство 8. Нечётных вершин ноль или две', 'Proof 8. Zero or two odd vertices'), bi('Соберите из блоков доказательство необходимости в критерии Эйлера. Один блок лишний.', 'Assemble from blocks the proof of necessity in Euler’s criterion. One block is extra.')),
    proof('w9', PLANAR4.blocks, bi('Доказательство 9. E ≤ 2V − 4 без треугольников', 'Proof 9. E ≤ 2V − 4 without triangles'), bi('Соберите из блоков доказательство границы для графа без треугольников. Один блок лишний.', 'Assemble from blocks the proof of the bound for a graph without triangles. One block is extra.')),
    proof('w10', TOPO.blocks, bi('Доказательство 10. Без циклов порядок есть', 'Proof 10. Without cycles an order exists'), bi('Соберите из блоков доказательство индукцией. Один блок лишний.', 'Assemble from blocks the proof by induction. One block is extra.')),
  ],
};

// ── lab ──

export const LAB_LESSON: Lesson = {
  id: 'csmath.m10.lab-graphs',
  block: 'csmath',
  title: bi('Лабораторная: графы в коде', 'Lab: graphs in code'),
  summary: bi('Вы храните граф списками соседей и пишете на Python две функции: проверку двудольности поиском в ширину и топологическую сортировку алгоритмом Кана, которая сообщает о цикле. Проверка запускает их на скрытых случайных графах и проверяет порядок по рёбрам.', 'You keep a graph as lists of neighbours and write two Python functions: a bipartiteness check by breadth-first search and a topological sort by Kahn’s algorithm that reports a cycle. The check runs them on hidden random graphs and checks an order by the edges.'),
  introduces: [],
  uses: ['csmath.bipartite', 'csmath.topological-sort', 'csmath.dag', 'csmath.python-calc'],
  tier: 'core',
  minutes: 45,
  sources: both(S.pythonTutorial, GR.pythonDeque, GR.kahn),
  sections: [
    text(
      'task',
      'В уроках вы проверяли двудольность и искали порядок по стрелкам на рисунке. Программе рисунок не нужен: она хранит для каждой вершины список соседей и обходит граф по этим спискам. Двудольность проверяют поиском в ширину: первая вершина компоненты получает долю 0, её соседи — долю 1, их соседи — долю 0, и если ребро соединило две вершины одной доли, граф не двудольный. Порядок ищут алгоритмом Кана: очередь вершин без входящих стрелок, счётчики входящих стрелок и проверка в конце, все ли вершины встали в ряд. Очередь удобно держать в `collections.deque`: она берёт элемент из начала за постоянное время.',
      'In the lessons you checked bipartiteness and found an order by the arrows on a drawing. A program needs no drawing: it keeps a list of neighbours for each vertex and walks the graph along these lists. Bipartiteness is checked by breadth-first search: the first vertex of a component gets side 0, its neighbours side 1, their neighbours side 0, and if an edge joins two vertices of one side, the graph is not bipartite. An order is found by Kahn’s algorithm: a queue of vertices with no incoming arrows, counters of incoming arrows and a check at the end whether all vertices are in the line. The queue is handy to keep in `collections.deque`: it takes an element from the front in constant time.',
      'try',
    ),
    howto(
      'editor-howto',
      'Кнопка «Запустить» выполняет код, «Проверить» запускает все проверки: примеры для обеих функций, сравнение `is_bipartite` с эталоном на 150 случайных графах и проверку `topo_order` на 150 случайных ориентированных графах, половина которых с циклом. Порядок проверяется по рёбрам: годится любой, в котором каждая стрелка идёт вперёд, а для графа с циклом нужен ответ None. Если проверка нашла граф, на котором функция ошибается, она покажет его.',
      'The Run button runs the code, and Check runs every check: examples for both functions, a comparison of `is_bipartite` with a reference on 150 random graphs and a check of `topo_order` on 150 random directed graphs, half of them with a cycle. An order is checked by the edges: any order in which every arrow points forward will do, and a graph with a cycle needs the answer None. If the check finds a graph on which a function goes wrong, it shows it.',
    ),
    code('lab-b', LAB_GRAPHS_BEGINNER, { levels: ['beginner'] }),
    code('lab-x', LAB_GRAPHS_EXPERIENCED, { levels: ['intermediate', 'experienced'] }),
    text(
      'after',
      'Частые ошибки этой лабораторной видны на скрытых графах. Если обходить только компоненту вершины 0, граф из отдельного ребра и треугольника признается двудольным. Если искать только треугольники, цикл из пяти вершин пройдёт проверку. Если вернуть недоделанный ряд, когда очередь опустела, программа не заметит цикл, и сборка запустит задачу раньше той, от которой она зависит.',
      'The common mistakes of this lab show up on the hidden graphs. If only the component of vertex 0 is walked, a graph of a separate edge and a triangle is declared bipartite. If only triangles are looked for, a cycle of five vertices passes the check. If the unfinished line is returned when the queue empties, the program misses the cycle, and a build runs a task before the one it depends on.',
      'review',
    ),
  ],
};

// ── final ──

export const FINAL_LESSON: Lesson = {
  id: 'csmath.m10.final',
  block: 'csmath',
  title: bi('Итог модуля «Графы»', 'Summary of the module «Graphs»'),
  summary: bi('Рабочая задача о порядке понятий курса собрана целиком. Затем пять вопросов о том, какое свойство графа и какой алгоритм нужны в задаче.', 'The working problem about the order of the course’s concepts is put together in full. Then five questions about which graph property and which algorithm a problem needs.'),
  introduces: [],
  uses: ['csmath.handshake-lemma', 'csmath.connectivity', 'csmath.euler-path', 'csmath.tree', 'csmath.mst', 'csmath.bipartite', 'csmath.stable-matching', 'csmath.planar-graph', 'csmath.dag', 'csmath.topological-sort'],
  tier: 'core',
  minutes: 20,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'recap',
      'Вернёмся к рабочей задаче. Понятия первой части курса — вершины, а стрелка ведёт от понятия к понятию, которое на нём строится. Получился ориентированный граф из 71 вершины. Порядок, в котором ни одно понятие не идёт раньше своих предпосылок, — топологический порядок этого графа. Он существует тогда и только тогда, когда в графе нет ориентированных циклов, и алгоритм Кана находит его, снимая слоями вершины без входящих стрелок; у графа курса таких слоёв двенадцать. Если бы кто-то по ошибке добавил стрелку, замыкающую цикл, алгоритм остановился бы и показал этот цикл: курс с таким графом нельзя прочитать по порядку.\n\nПо дороге к этому ответу встретились и другие задачи, которые решаются одним взглядом на граф. Чётность степеней отвечает, можно ли обойти все рёбра. Жадный выбор с проверкой цикла строит самую дешёвую сеть. Нечётный цикл мешает раскрасить граф в два цвета. Предложения и отказы дают устойчивое распределение. Формула Эйлера запрещает рисовать без пересечений графы с лишними рёбрами.',
      'Let us return to the working problem. The concepts of part 1 of the course are vertices, and an arrow goes from a concept to a concept built on it. The result is a directed graph of 71 vertices. An order in which no concept comes before its prerequisites is a topological order of this graph. It exists if and only if the graph has no directed cycles, and Kahn’s algorithm finds it by removing layers of vertices with no incoming arrows; the course graph has twelve such layers. If someone added by mistake an arrow that closes a cycle, the algorithm would stop and show that cycle: a course with such a graph cannot be read in order.\n\nOn the way to this answer other problems came up that are solved by one look at the graph. The parity of the degrees says whether all edges can be walked. A greedy choice with a cycle check builds the cheapest network. An odd cycle prevents colouring a graph with two colours. Offers and refusals give a stable matching. Euler’s formula forbids drawing graphs with too many edges without crossings.',
      'review',
    ),
    quiz('final-quiz', [
      math('csmath.m10.final-tree', bi('Сколько рёбер у дерева со 100 вершинами?', 'How many edges does a tree with 100 vertices have?'), { type: 'number', value: '99', exact: true, mistakes: [{ id: 'n', answer: '100', why: bi('С сотым ребром в дереве появился бы цикл: у дерева на одно ребро меньше, чем вершин.', 'A hundredth edge would create a cycle: a tree has one edge fewer than vertices.') }] }, { concepts: ['csmath.tree'] }),
      mcq(
        'csmath.m10.final-order',
        bi('Пакеты: B зависит от A, C зависит от B, A зависит от C. Что скажет установщик, который ставит пакеты в топологическом порядке?', 'Packages: B depends on A, C depends on B, A depends on C. What will an installer that installs in topological order say?'),
        options(
          [bi('Что порядка нет: зависимости образуют цикл', 'That there is no order: the dependencies form a cycle'), bi('Стрелки A → B → C → A замыкают цикл, а у графа с циклом топологического порядка нет.', 'The arrows A → B → C → A close a cycle, and a graph with a cycle has no topological order.')],
          [bi('Поставит A, B, C', 'It will install A, B, C'), bi('A зависит от C, поэтому A нельзя ставить раньше C.', 'A depends on C, so A cannot be installed before C.')],
          [bi('Поставит пакеты в любом порядке', 'It will install them in any order'), bi('В любом порядке какая-то зависимость нарушится: цикл не даёт поставить первым ни один пакет.', 'In any order some dependency is broken: the cycle lets no package go first.')],
        ),
        { concepts: ['csmath.dag', 'csmath.topological-sort'] },
      ),
      mcq(
        'csmath.m10.final-euler',
        bi('У связного графа степени вершин 2, 4, 3, 3, 2. Есть ли в нём маршрут, проходящий каждое ребро ровно один раз?', 'A connected graph has the degrees 2, 4, 3, 3, 2. Does it have a walk that crosses every edge exactly once?'),
        options(
          [bi('Есть, от одной вершины степени 3 до другой', 'Yes, from one vertex of degree 3 to the other'), bi('Нечётных вершин две, и по теореме Эйлера путь есть; он начинается и кончается в них.', 'There are two odd vertices, and by Euler’s theorem a path exists; it starts and ends at them.')],
          [bi('Есть, и он возвращается в начало', 'Yes, and it returns to its start'), bi('Для замкнутого маршрута все степени должны быть чётными, а здесь две нечётные.', 'A closed walk needs all degrees even, and here two are odd.')],
          [bi('Нет', 'No'), bi('Нечётных вершин не четыре, а две, и этого достаточно для эйлерова пути.', 'There are two odd vertices, not four, and that is enough for an Euler path.')],
        ),
        { concepts: ['csmath.euler-path'] },
      ),
      mcq(
        'csmath.m10.final-two',
        bi('Можно ли разложить экзамены по двум дням, если граф экзаменов содержит цикл 1–2–3–4–5–1?', 'Can the exams be spread over two days if the exam graph contains the cycle 1–2–3–4–5–1?'),
        options(
          [bi('Нет', 'No'), bi('Цикл из пяти экзаменов нечётной длины, а граф с нечётным циклом не двудолен.', 'The cycle of five exams has odd length, and a graph with an odd cycle is not bipartite.')],
          [bi('Да, если чередовать дни', 'Yes, by alternating the days'), bi('Чередуя два дня по циклу из пяти экзаменов, придём к пятому экзамену в тот же день, что и первый, а они связаны.', 'Alternating two days around a cycle of five exams brings the fifth exam to the same day as the first, and they are linked.')],
          [bi('Да, если взять экзамены в другом порядке', 'Yes, if the exams are taken in another order'), bi('Порядок меняет результат жадной раскраски, но не хроматическое число: нечётному циклу двух цветов мало при любом порядке.', 'The order changes the result of a greedy colouring, not the chromatic number: two colours are too few for an odd cycle in any order.')],
        ),
        { concepts: ['csmath.bipartite'] },
      ),
      mcq(
        'csmath.m10.final-stable',
        bi('Что гарантирует алгоритм Гейла — Шепли, если предложения делают выпускники?', 'What does the Gale–Shapley algorithm guarantee when the graduates propose?'),
        options(
          [bi('Устойчивое распределение, лучшее для выпускников', 'A stable matching that is best for the graduates'), bi('Блокирующих пар нет, и каждый выпускник получает лучшую больницу из тех, что достаются ему хоть в каком-то устойчивом распределении.', 'There are no blocking pairs, and each graduate gets the best hospital among those he gets in some stable matching.')],
          [bi('Каждый получает свою первую больницу', 'Everyone gets his first hospital'), bi('Двое могут поставить первой одну и ту же больницу, и одному из них она откажет.', 'Two may put the same hospital first, and it will refuse one of them.')],
          [bi('Распределение, лучшее для больниц', 'The matching best for the hospitals'), bi('Наоборот: больницы получают худшее из своих устойчивых распределений; лучшее для них даёт алгоритм, где предлагают больницы.', 'The opposite: the hospitals get the worst of their stable matchings; the best for them comes when the hospitals propose.')],
        ),
        { concepts: ['csmath.stable-matching'] },
      ),
    ]),
    toExam('to-exam', 'csmath.exam.m10', 'В экзамене модуля пять заданий: порядок по стрелкам в новом графе, доказательство о деревьях шагами, вес минимального остовного дерева, число рёбер для эйлерова цикла и задание за пределами уроков — доказательство о турнирах. Первые два задания критические. Справочник курса открыт всё время экзамена.', 'The module exam has five tasks: an order by the arrows in a new graph, a proof about trees in steps, the weight of a minimum spanning tree, the number of edges for an Euler cycle and a task beyond the lessons, a proof about tournaments. The first two tasks are critical. The course handbook is open for the whole exam.'),
    {
      id: 'to-part-exam',
      kind: 'callout',
      tone: 'note',
      title: bi('Экзамен части 3', 'The part 3 exam'),
      body: bi(
        'Модуль 10 завершает часть 3 «Счёт и связи». Экзамен части проверяет модули 8–10 вместе: в каждом его задании соединяются навыки нескольких модулей, например число маршрутов в полном графе, которое находят через рекуррентное соотношение, или число сравнений при сортировке всех рёбер перед алгоритмом Краскала.',
        'Module 10 completes part 3, “Counting and connections”. The part exam checks modules 8–10 together: each of its tasks joins skills of several modules, for example the number of walks in a complete graph, found through a recurrence, or the number of comparisons when all edges are sorted before Kruskal’s algorithm.',
      ),
      action: { label: bi('Перейти к экзамену части', 'Go to the part exam'), href: '#/exam/csmath.exam.part3' },
    },
  ],
};

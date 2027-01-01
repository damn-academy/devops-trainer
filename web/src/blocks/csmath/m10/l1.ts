// Lessons 10.1–10.3 of module 10: «Граф, степень и изоморфизм», «Пути и
// связность» and «Эйлеровы и гамильтоновы пути». The working problem of the
// module, an order of the course's own concepts, is stated in the first
// lesson and solved in lesson 10.8.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { GR } from './kit';
import * as G from './problems/gen';
import { EULER_NEC, EULER_SUF, HANDSHAKE } from './proofs';

export const GRAPHS: Lesson = {
  id: 'csmath.graphs-degrees',
  block: 'csmath',
  title: bi('Граф, степень и изоморфизм', 'Graphs, degrees and isomorphism'),
  summary: bi(
    'Вы проводите рёбра в песочнице графов и видите, что сумма степеней вершин всегда вдвое больше числа рёбер. Затем вы собираете доказательство леммы о рукопожатиях и учитесь отличать по-разному нарисованные одинаковые графы от разных.',
    'You draw edges in the graph sandbox and see that the sum of the degrees is always twice the number of edges. Then you assemble the proof of the handshake lemma and learn to tell one graph drawn in two ways from two different graphs.',
  ),
  introduces: ['csmath.graph', 'csmath.degree', 'csmath.handshake-lemma', 'csmath.isomorphism'],
  uses: ['csmath.set', 'csmath.bijection', 'csmath.direct-proof', 'csmath.proof-writing'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'На встрече одни люди пожали руку многим, другие почти никому. Может ли случиться, что нечётное число людей пожали руку нечётное число раз каждый? Ответ даёт простой подсчёт, и он работает для любой сети: людей, компьютеров или понятий этого курса. В конце модуля вы расставите все понятия первой части курса так, чтобы каждое шло после тех, на которых оно строится. Начнём с песочницы.',
      'At a meeting some people shook hands with many, others with almost nobody. Can it happen that an odd number of people each shook hands an odd number of times? A simple count answers this, and it works for any network: of people, computers or the concepts of this course. At the end of the module you will line up all concepts of part 1 of the course so that each comes after those it is built on. Let us start with the sandbox.',
      'hook',
    ),
    model(
      'sandbox',
      'csmath.m10.sandbox',
      bi(
        'Модель сама проигрывает три шага: рисует шесть вершин A–F и пять рёбер между ними, складывает числа у вершин (получается 10, вдвое больше числа рёбер) и отмечает две вершины, у которых число нечётное, C и E. Под рисунком стоят кнопки рёбер «A–B», «A–C» и так далее; нажатая кнопка значит, что ребро есть. Нажмите отмеченную кнопку «D–F»: появится ребро, и модель пересчитает числа. Когда вы проведёте ещё одно ребро, модель спросит, на сколько вырастет сумма. В разделе «Сломать» есть поломка «Счётчик прибавляет ребро только к одному его концу».',
        'The model plays three steps by itself: it draws six vertices A–F and five edges between them, adds up the numbers at the vertices (getting 10, twice the number of edges) and marks the two vertices whose number is odd, C and E. Under the drawing are the edge buttons “A–B”, “A–C” and so on; a pressed button means the edge is there. Press the marked button “D–F”: an edge appears, and the model recounts the numbers. When you draw one more edge, the model asks by how much the sum will grow. The Break it section has the break “The counter adds an edge to one of its ends only”.',
      ),
    ),
    text(
      'what',
      '**[[csmath.graph|Граф]]** — это множество вершин V и множество рёбер E, где каждое ребро соединяет две разные вершины. Рисунок — только способ показать граф: важно, какие пары вершин соединены, а не где стоят точки и как изогнуты линии. Вершины, соединённые ребром, называют соседними. В этом модуле у графа нет петель (ребра из вершины в неё же) и нет двух рёбер между одной парой вершин, если не сказано иное; граф, где такие рёбра разрешены, называют мультиграфом.\n\n**[[csmath.degree|Степень]]** вершины v, deg(v), — число рёбер, у которых v — конец. В песочнице степень записана рядом с вершиной: у C три соседа, поэтому deg(C) = 3.',
      'A **[[csmath.graph|graph]]** is a set of vertices V and a set of edges E, where each edge joins two different vertices. A drawing is only a way to show a graph: what matters is which pairs of vertices are joined, not where the dots stand or how the lines bend. Vertices joined by an edge are called adjacent. In this module a graph has no loops (edges from a vertex to itself) and no two edges between one pair of vertices unless said otherwise; a graph where such edges are allowed is called a multigraph.\n\nThe **[[csmath.degree|degree]]** of a vertex v, deg(v), is the number of edges that have v as an end. In the sandbox the degree is written next to the vertex: C has three neighbours, so deg(C) = 3.',
    ),
    text(
      'lemma',
      'В песочнице сумма степеней каждый раз оказывалась вдвое больше числа рёбер. Причина в том, что каждое ребро прибавляет единицу к степени обоих своих концов. Это **[[csmath.handshake-lemma|лемма о рукопожатиях]]**:\n\ndeg(v₁) + deg(v₂) + … + deg(vₙ) = 2E.\n\nИз неё следует ответ на вопрос из начала урока. Сумма степеней чётна. Если бы нечётных слагаемых было нечётное число, сумма вышла бы нечётной. Поэтому вершин нечётной степени всегда чётное число, и нечётное число людей не могли пожать руку нечётное число раз каждый.',
      'In the sandbox the sum of the degrees always came out twice the number of edges. The reason is that each edge adds one to the degree of both its ends. This is the **[[csmath.handshake-lemma|handshake lemma]]**:\n\ndeg(v₁) + deg(v₂) + … + deg(vₙ) = 2E.\n\nIt answers the question from the start of the lesson. The sum of the degrees is even. If there were an odd number of odd terms, the sum would be odd. So the number of vertices of odd degree is always even, and an odd number of people cannot each have shaken hands an odd number of times.',
    ),
    proof('handshake', HANDSHAKE.blocks, bi('Лемма о рукопожатиях', 'The handshake lemma'), bi('Соберите доказательство из блоков. Идея — посчитать пары «вершина, ребро, у которого она конец» двумя способами. Один блок лишний.', 'Assemble the proof from blocks. The idea is to count the pairs “vertex, edge it is an end of” in two ways. One block is extra.')),
    task({ id: 'edges-from-degrees', title: bi('Рёбра по степеням', 'Edges from degrees'), prompt: bi('У графа с {n} вершинами степени вершин равны {degs}. Сколько в нём рёбер?', 'A graph with {n} vertices has the degrees {degs}. How many edges does it have?'), gen: G.edgesFromDegrees }),
    task({ id: 'regular', title: bi('Рукопожатия', 'Handshakes'), prompt: bi('На встрече {n} человек, и каждый пожал руку ровно {d} другим. Сколько было рукопожатий?', 'At a meeting of {n} people each shook hands with exactly {d} others. How many handshakes were there?'), gen: G.regularEdges }),
    text(
      'iso',
      'Один и тот же граф можно нарисовать очень по-разному. Возьмём вершины 1, 2, 3, 4 и рёбра 1–2, 2–3, 3–4, 4–1. Можно нарисовать квадрат, а можно поставить точки в ряд и провести дуги: граф от этого не меняется. Сложнее, когда у двух графов разные имена вершин. Графы G и H называют **[[csmath.isomorphism|изоморфными]]**, если есть [[csmath.bijection|биекция]] f из вершин G в вершины H, при которой u и v соседи в G тогда и только тогда, когда f(u) и f(v) соседи в H. Иначе говоря, H — это G с переименованными вершинами.\n\nЧтобы доказать, что графы изоморфны, предъявляют биекцию и проверяют все рёбра. Чтобы доказать, что не изоморфны, ищут свойство, которое переименование сохраняет, но у графов оно разное: число вершин, число рёбер, список степеней, наличие треугольника. Например, у квадрата 1–2–3–4–1 все степени равны 2, а у «звезды», где вершина 1 соединена с 2, 3 и 4, степени 3, 1, 1, 1. Рёбер у обоих графов по четыре, но списки степеней разные, поэтому графы не изоморфны.',
      'One graph can be drawn in very different ways. Take the vertices 1, 2, 3, 4 and the edges 1–2, 2–3, 3–4, 4–1. You can draw a square, or put the dots in a row and draw arcs: the graph does not change. It is harder when two graphs have different vertex names. Graphs G and H are called **[[csmath.isomorphism|isomorphic]]** if there is a [[csmath.bijection|bijection]] f from the vertices of G to the vertices of H under which u and v are adjacent in G if and only if f(u) and f(v) are adjacent in H. In other words, H is G with its vertices renamed.\n\nTo prove that graphs are isomorphic, one gives the bijection and checks every edge. To prove that they are not, one looks for a property that renaming keeps but the graphs differ in: the number of vertices, the number of edges, the list of degrees, having a triangle. For instance, in the square 1–2–3–4–1 every degree is 2, while in the “star” where vertex 1 is joined to 2, 3 and 4 the degrees are 3, 1, 1, 1. Both graphs have four edges, but the lists of degrees differ, so the graphs are not isomorphic.',
    ),
    check('iso-try', [
      mcq(
        'csmath.graphs-degrees.iso',
        bi('Граф G: вершины a, b, c, d, рёбра a–b, b–c, c–d. Граф H: вершины 1, 2, 3, 4, рёбра 2–4, 4–1, 1–3. Изоморфны ли они?', 'Graph G: vertices a, b, c, d, edges a–b, b–c, c–d. Graph H: vertices 1, 2, 3, 4, edges 2–4, 4–1, 1–3. Are they isomorphic?'),
        options(
          [bi('Да: f(a) = 2, f(b) = 4, f(c) = 1, f(d) = 3', 'Yes: f(a) = 2, f(b) = 4, f(c) = 1, f(d) = 3'), bi('Оба графа — путь из трёх рёбер. Биекция переводит a–b в 2–4, b–c в 4–1, c–d в 1–3.', 'Both graphs are a path of three edges. The bijection sends a–b to 2–4, b–c to 4–1 and c–d to 1–3.')],
          [bi('Нет: в H рёбра идут не по порядку номеров', 'No: in H the edges do not go in the order of the numbers'), bi('Номера — только имена. Изоморфизм разрешает переименовать вершины как угодно, лишь бы рёбра перешли в рёбра.', 'The numbers are only names. An isomorphism may rename the vertices in any way, as long as edges go to edges.')],
          [bi('Нет: у графов разные списки степеней', 'No: the graphs have different lists of degrees'), bi('Списки одинаковые: у обоих графов степени 1, 2, 2, 1, только у разных вершин.', 'The lists are the same: both graphs have degrees 1, 2, 2, 1, just at different vertices.')],
        ),
        { concepts: ['csmath.isomorphism'] },
      ),
    ]),
    ...only(
      ['experienced'],
      text(
        'iso-hard',
        'Совпадение простых свойств изоморфизма не доказывает. Есть графы с одинаковым числом вершин, рёбер и одинаковым списком степеней, которые всё же не изоморфны: например, шестиугольник и два отдельных треугольника, у всех вершин которых степень 2. В шестиугольнике треугольника нет, и это отличает графы. Быстрого способа проверить изоморфизм любых двух графов не известно, хотя в 2015 году Ласло Бабаи предложил алгоритм, который заметно быстрее перебора всех биекций.',
        'Agreement in simple properties does not prove isomorphism. There are graphs with the same number of vertices and edges and the same list of degrees that are still not isomorphic: for instance, a hexagon and two separate triangles, where every degree is 2. The hexagon has no triangle, and this tells the graphs apart. No fast way to check isomorphism of any two graphs is known, although in 2015 László Babai proposed an algorithm much faster than trying every bijection.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.graphs-degrees.exit-odd',
        bi('В сети 15 серверов, и каждый соединён кабелем ровно с тремя другими. Что можно сказать о такой сети?', 'A network has 15 servers, and each is cabled to exactly three others. What can be said about such a network?'),
        options(
          [bi('Её не бывает', 'It cannot exist'), bi('Сумма степеней 15·3 = 45 нечётна, а по лемме о рукопожатиях она равна удвоенному числу кабелей.', 'The sum of degrees 15·3 = 45 is odd, but by the handshake lemma it equals twice the number of cables.')],
          [bi('В ней 45 кабелей', 'It has 45 cables'), bi('45 — сумма степеней; каждый кабель в ней посчитан дважды. К тому же 45 нечётно, и такой сети нет вовсе.', '45 is the sum of degrees; every cable is counted in it twice. Besides, 45 is odd, so no such network exists at all.')],
          [bi('В ней 22 или 23 кабеля', 'It has 22 or 23 cables'), bi('Число кабелей — половина суммы степеней, а 45 пополам не делится: такой сети нет.', 'The number of cables is half the sum of degrees, and 45 does not halve: no such network exists.')],
        ),
        { concepts: ['csmath.handshake-lemma'] },
      ),
      math('csmath.graphs-degrees.exit-edges', bi('У графа степени вершин 4, 3, 3, 2, 2, 1, 1. Сколько в нём рёбер?', 'A graph has the degrees 4, 3, 3, 2, 2, 1, 1. How many edges does it have?'), { type: 'number', value: '8', exact: true, mistakes: [{ id: 'sum', answer: '16', why: bi('16 — сумма степеней, в ней каждое ребро посчитано дважды: рёбер 16 / 2 = 8.', '16 is the sum of degrees, where every edge is counted twice: there are 16 / 2 = 8 edges.') }] }, { concepts: ['csmath.handshake-lemma'] }),
    ]),
  ],
};

export const PATHS: Lesson = {
  id: 'csmath.paths-connectivity',
  block: 'csmath',
  title: bi('Пути и связность', 'Paths and connectivity'),
  summary: bi(
    'Вы распутываете граф на части, внутри которых можно дойти куда угодно, и ищете путь между вершинами. Затем вы узнаёте, что такое путь и цикл, почему компоненты связности — классы эквивалентности и сколько рёбер нужно, чтобы граф стал связным.',
    'You untangle a graph into parts inside which you can reach anywhere, and look for a path between vertices. Then you learn what a path and a cycle are, why connected components are equivalence classes and how many edges a graph needs to be connected.',
  ),
  introduces: ['csmath.path', 'csmath.connectivity'],
  uses: ['csmath.graph', 'csmath.degree', 'csmath.equivalence-relation', 'csmath.induction'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'Двенадцать офисов связаны каналами, и администратор хочет знать, может ли любой офис связаться с любым, пусть даже через другие. Если нет, то какие офисы отрезаны друг от друга и сколько каналов нужно проложить, чтобы связать всех? В модели ниже — шесть вершин; модель красит части графа разными цветами и ищет путь из A в F.',
      'Twelve offices are linked by channels, and an administrator wants to know whether every office can reach every other, possibly through others. If not, which offices are cut off from each other, and how many channels must be laid to link them all? The model below has six vertices; it paints the parts of the graph in different colours and looks for a path from A to F.',
      'hook',
    ),
    model(
      'parts',
      'csmath.m10.sandbox',
      bi(
        'Модель сама проигрывает три шага: рисует граф, в котором треугольник A, B, C и цепочка D–E–F не соединены, красит эти две части разными цветами и сообщает, что пути из A в F нет. Нажмите отмеченную кнопку «C–D»: части сольются, и модель найдёт путь. Когда вы проведёте ещё одно ребро, модель спросит, на сколько может уменьшиться число частей.',
        'The model plays three steps by itself: it draws a graph in which the triangle A, B, C and the chain D–E–F are not joined, paints these two parts in different colours and reports that there is no path from A to F. Press the marked button “C–D”: the parts merge, and the model finds a path. When you draw one more edge, the model asks by how much the number of parts can drop.',
      ),
      undefined,
      { params: { view: 'parts' } },
    ),
    text(
      'what',
      'Маршрут в графе — последовательность вершин v₀, v₁, …, vₖ, в которой каждые две соседние соединены ребром; k — длина маршрута. **[[csmath.path|Путь]]** — маршрут, в котором вершины не повторяются. Цикл — маршрут длины хотя бы 3, который возвращается в начало, v₀ = vₖ, а других повторов вершин в нём нет. Из любого маршрута от u до v можно сделать путь: если вершина повторилась, вырежем кусок маршрута между её повторами, и маршрут станет короче.\n\nГраф **[[csmath.connectivity|связен]]**, если между любыми двумя вершинами есть путь. Отношение «из u есть путь в v» — [[csmath.equivalence-relation|отношение эквивалентности]]: оно рефлексивно (путь длины 0), симметрично (путь можно пройти назад) и транзитивно (два пути можно склеить в маршрут, а из маршрута сделать путь). Его классы эквивалентности и есть компоненты связности, те части, которые модель красит разными цветами.',
      'A walk in a graph is a sequence of vertices v₀, v₁, …, vₖ in which every two consecutive ones are joined by an edge; k is the length of the walk. A **[[csmath.path|path]]** is a walk in which no vertex repeats. A cycle is a walk of length at least 3 that returns to its start, v₀ = vₖ, with no other repeated vertices. Any walk from u to v can be turned into a path: if a vertex repeats, cut out the piece of the walk between its repeats, and the walk gets shorter.\n\nA graph is **[[csmath.connectivity|connected]]** if there is a path between any two vertices. The relation “there is a path from u to v” is an [[csmath.equivalence-relation|equivalence relation]]: it is reflexive (a path of length 0), symmetric (a path can be walked back) and transitive (two paths glue into a walk, and a walk can be turned into a path). Its equivalence classes are the connected components, the parts that the model paints in different colours.',
    ),
    text(
      'count',
      'Сколько рёбер нужно, чтобы граф с n вершинами был связным? Модель подсказала ответ: одно новое ребро сливает не больше двух частей в одну. Граф без рёбер состоит из n частей, и каждое ребро уменьшает их число не больше чем на единицу. Значит, у графа с n вершинами и e рёбрами хотя бы n − e компонент, а связному графу нужно хотя бы n − 1 ребро. Строго это доказывается [[csmath.induction|индукцией]] по числу рёбер.\n\nВ задаче об офисах: двенадцать офисов и восемь каналов дают хотя бы 12 − 8 = 4 отрезанные друг от друга группы, и связать всех восемью каналами нельзя.',
      'How many edges does a graph with n vertices need to be connected? The model suggested the answer: one new edge merges at most two parts into one. A graph without edges has n parts, and each edge lowers their number by at most one. So a graph with n vertices and e edges has at least n − e components, and a connected graph needs at least n − 1 edges. A strict proof goes by [[csmath.induction|induction]] on the number of edges.\n\nIn the office problem: twelve offices and eight channels give at least 12 − 8 = 4 groups cut off from each other, and eight channels cannot link everyone.',
    ),
    task({ id: 'fewest-parts', title: bi('Наименьшее число частей', 'The fewest parts'), prompt: bi('В графе {n} вершин и {e} {en}. Какое наименьшее число компонент связности у него может быть?', 'A graph has {n} vertices and {e} edges. What is the smallest number of connected components it can have?'), gen: G.fewestParts }),
    text(
      'bfs',
      'Как модель нашла путь из A в F? Она проверяла вершины слоями: сначала A, потом все соседи A, потом все ещё не проверенные соседи этих соседей, и так далее. Такой обход называют поиском в ширину. Он находит самый короткий путь, потому что вершины слоя k достижимы ровно за k рёбер, а не меньше. Тем же обходом находят и компоненты связности: всё, что обход достиг из вершины, — её компонента.',
      'How did the model find the path from A to F? It checked the vertices in layers: first A, then all neighbours of A, then all not yet checked neighbours of those neighbours, and so on. This walk is called breadth-first search. It finds the shortest path, because the vertices of layer k are reachable in exactly k edges and no fewer. The same search finds the connected components: everything it reached from a vertex is that vertex’s component.',
    ),
    quiz('exit', [
      mcq(
        'csmath.paths-connectivity.exit-walk',
        bi('Что из этого путь в графе с рёбрами A–B, B–C, C–A, C–D?', 'Which of these is a path in the graph with edges A–B, B–C, C–A, C–D?'),
        options(
          [bi('A, B, C, D', 'A, B, C, D'), bi('Каждые две соседние вершины соединены ребром, и ни одна вершина не повторяется.', 'Every two consecutive vertices are joined by an edge, and no vertex repeats.')],
          [bi('A, B, C, A, C, D', 'A, B, C, A, C, D'), bi('Это маршрут, но не путь: вершины A и C повторяются.', 'This is a walk but not a path: the vertices A and C repeat.')],
          [bi('A, D', 'A, D'), bi('Ребра A–D нет: в D можно попасть только из C.', 'There is no edge A–D: D can be reached only from C.')],
        ),
        { concepts: ['csmath.path'] },
      ),
      math('csmath.paths-connectivity.exit-edges', bi('Сколько рёбер нужно связному графу с 40 вершинами как минимум?', 'At least how many edges does a connected graph with 40 vertices need?'), { type: 'number', value: '39', exact: true, mistakes: [{ id: 'n', answer: '40', why: bi('Каждое ребро сливает не больше двух частей; из 40 частей в одну это делают 39 рёбер.', 'Each edge merges at most two parts; going from 40 parts to one takes 39 edges.') }, { id: 'all', answer: '780', why: bi('780 — число всех пар вершин. Столько рёбер у графа, где соединены все со всеми, а для связности хватает 39.', '780 is the number of all pairs of vertices. That is the graph where all are joined to all; 39 edges suffice for connectedness.') }] }, { concepts: ['csmath.connectivity'] }),
    ]),
  ],
};

export const EULER: Lesson = {
  id: 'csmath.euler-hamilton',
  block: 'csmath',
  title: bi('Эйлеровы и гамильтоновы пути', 'Euler and Hamilton paths'),
  summary: bi(
    'Вы гуляете по мостам Кёнигсберга, застреваете и строите восьмой мост. Затем вы доказываете критерий Эйлера: прогулка по всем рёбрам по одному разу есть, когда граф связен и нечётных вершин ноль или две. Для прогулки по всем вершинам такого простого признака нет, и вы узнаёте почему.',
    'You walk the bridges of Königsberg, get stuck and build an eighth bridge. Then you prove Euler’s criterion: a walk over every edge once exists when the graph is connected and has zero or two odd vertices. A walk through every vertex has no such simple test, and you learn why.',
  ),
  introduces: ['csmath.euler-path', 'csmath.hamilton-path'],
  uses: ['csmath.graph', 'csmath.degree', 'csmath.path', 'csmath.connectivity', 'csmath.handshake-lemma', 'csmath.sat', 'csmath.contradiction-proof'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, GR.euler),
  sections: [
    text(
      'hook',
      'В городе Кёнигсберге река делила сушу на четыре части: северный и южный берег, остров и восточную часть между рукавами реки, — и их соединяли семь мостов. Горожане спрашивали себя, можно ли обойти город, пройдя по каждому мосту ровно один раз. Модель ниже рисует город как граф и отправляет прогулку.',
      'In the town of Königsberg the river split the land into four parts: the north and south banks, the island and the eastern land between the arms of the river, and seven bridges joined them. The townspeople asked whether one could walk around the town crossing every bridge exactly once. The model below draws the town as a graph and sends out a walk.',
      'hook',
    ),
    model(
      'bridges',
      'csmath.m10.konigsberg',
      bi(
        'Модель сама проигрывает прогулку с острова: на каждом шаге проходит один мост, и пройденные мосты становятся зелёными. После пятого моста прогулка застревает, и два моста остаются непройденными; последний шаг считает суши, на которые ведёт нечётное число мостов. Включите отмеченный переключатель «Построить восьмой мост между северным и южным берегом» и посмотрите, что изменится. Потом выберите в «С какой суши начать» другую сушу: модель спросит, пройдёт ли прогулка все мосты.',
        'The model plays a walk from the island by itself: at each step it crosses one bridge, and crossed bridges turn green. After the fifth bridge the walk gets stuck, and two bridges stay uncrossed; the last step counts the lands with an odd number of bridges. Turn on the marked switch “Build an eighth bridge between the north and south banks” and see what changes. Then choose another land in “Which land to start from”: the model asks whether the walk will cross all the bridges.',
      ),
    ),
    text(
      'what',
      'Эйлер заметил, что форма берегов и длина мостов не важны: суша — вершина, мост — ребро. У Кёнигсберга получился мультиграф, где между островом и каждым берегом по два ребра. **[[csmath.euler-path|Эйлеров путь]]** — маршрут, который проходит каждое ребро графа ровно один раз; если он кончается там же, где начался, его называют эйлеровым циклом. (Вершины в эйлеровом пути могут повторяться, так что это маршрут, а не путь в смысле прошлого урока; название сложилось исторически.)\n\nТеорема Эйлера. В связном мультиграфе эйлеров цикл есть тогда и только тогда, когда степени всех вершин чётны, а эйлеров путь есть тогда и только тогда, когда вершин нечётной степени ноль или две. Во втором случае путь начинается в одной нечётной вершине и кончается в другой.\n\nВ Кёнигсберге степени 3, 3, 5 и 3: нечётных вершин четыре, и обойти мосты нельзя. Восьмой мост между берегами делает берега чётными, нечётными остаются остров и восток, и прогулка с одного из них проходит все мосты.',
      'Euler noticed that the shape of the banks and the length of the bridges do not matter: a land is a vertex, a bridge an edge. Königsberg became a multigraph with two edges between the island and each bank. An **[[csmath.euler-path|Euler path]]** is a walk that crosses every edge of the graph exactly once; if it ends where it began, it is called an Euler cycle. (Vertices may repeat in an Euler path, so it is a walk, not a path in the sense of the last lesson; the name is historical.)\n\nEuler’s theorem. A connected multigraph has an Euler cycle if and only if all its degrees are even, and an Euler path if and only if it has zero or two vertices of odd degree. In the second case the path starts at one odd vertex and ends at the other.\n\nIn Königsberg the degrees are 3, 3, 5 and 3: there are four odd vertices, and the bridges cannot be walked. The eighth bridge between the banks makes the banks even, the island and the east stay odd, and a walk from one of them crosses every bridge.',
    ),
    proof('nec', EULER_NEC.steps, bi('Необходимость: нечётных вершин ноль или две', 'Necessity: zero or two odd vertices'), bi('Запишите шагами доказательство того, что у графа с эйлеровым путём нечётных вершин ноль или две. Идея: проходя через вершину, путь тратит два её ребра.', 'Write in steps the proof that a graph with an Euler path has zero or two odd vertices. The idea: passing through a vertex, the path uses two of its edges.')),
    text(
      'suf',
      'Обратное утверждение труднее: нужно не просто сосчитать, а построить прогулку. Модель строила её по правилу Флёри: никогда не идти по мосту, после которого непройденные мосты окажутся отрезанными, если есть другой выбор. Поломка в модели отключает это правило, и прогулка застревает даже при восьми мостах. Доказательство ниже обходится без такого правила: оно берёт самый длинный замкнутый маршрут и показывает, что он проходит все рёбра.',
      'The converse is harder: one must build a walk, not just count. The model built it by Fleury’s rule: never cross a bridge after which the uncrossed bridges are cut off, if there is another choice. The break in the model turns this rule off, and the walk gets stuck even with eight bridges. The proof below does without such a rule: it takes the longest closed walk and shows that it covers every edge.',
    ),
    proof('suf-proof', EULER_SUF.blocks, bi('Достаточность: эйлеров цикл существует', 'Sufficiency: an Euler cycle exists'), bi('Соберите из блоков доказательство того, что у связного графа с чётными степенями есть эйлеров цикл. Один блок лишний.', 'Assemble from blocks the proof that a connected graph with even degrees has an Euler cycle. One block is extra.')),
    task({ id: 'euler-fix', title: bi('Сколько рёбер добавить', 'How many edges to add'), prompt: bi('Связный граф имеет степени вершин {degs}. Какое наименьшее число новых рёбер нужно провести (можно между вершинами, уже соединёнными ребром), чтобы в графе появился эйлеров цикл?', 'A connected graph has the degrees {degs}. What is the smallest number of new edges (also between vertices already joined by an edge) that gives the graph an Euler cycle?'), gen: G.eulerFix }),
    text(
      'hamilton',
      '**[[csmath.hamilton-path|Гамильтонов путь]]** проходит каждую вершину ровно один раз; гамильтонов цикл к тому же возвращается в начало. Задача похожа на эйлерову, но устроена иначе. Для эйлерова пути хватило подсчёта степеней, и проверка занимает мгновение даже для графа с миллионом вершин. Для гамильтонова пути простого признака не известно. Задача о гамильтоновом пути так же трудна, как [[csmath.sat|задача выполнимости]] из уроков логики: если бы для одной из них нашёлся быстрый алгоритм, он нашёлся бы и для другой, а его не могут найти больше пятидесяти лет.\n\nЕсть только достаточные признаки. Например, теорема Дирака: если в графе n ≥ 3 вершин и степень каждой хотя бы n/2, гамильтонов цикл есть. Обратное неверно: у цикла из ста вершин степени равны 2, а гамильтонов цикл — он сам.',
      'A **[[csmath.hamilton-path|Hamilton path]]** passes every vertex exactly once; a Hamilton cycle also returns to its start. The problem looks like Euler’s, but it is different. For an Euler path a count of degrees was enough, and the check takes an instant even for a graph with a million vertices. For a Hamilton path no simple test is known. The Hamilton path problem is as hard as the [[csmath.sat|satisfiability problem]] from the logic lessons: a fast algorithm for one of them would give one for the other, and none has been found in more than fifty years.\n\nThere are only sufficient conditions. For instance, Dirac’s theorem: if a graph has n ≥ 3 vertices and each has degree at least n/2, it has a Hamilton cycle. The converse is false: in a cycle of a hundred vertices all degrees are 2, and the Hamilton cycle is the cycle itself.',
    ),
    ...history(
      'history',
      bi('Как Эйлер решил задачу о мостах', 'How Euler solved the bridge problem'),
      bi('Эйлер написал работу о мостах в 1735 году, а напечатана она в 1741-м; её считают первой работой по теории графов.', 'Euler wrote his paper on the bridges in 1735, and it was printed in 1741; it is considered the first paper in graph theory.'),
      bi(
        'Леонард Эйлер работал в Петербургской академии наук, когда занялся задачей о кёнигсбергских мостах. В 1735 году он написал работу «Решение задачи, относящейся к геометрии положения». Напечатали её в восьмом томе «Комментариев» академии в 1741 году, поэтому в книгах встречаются обе даты, а иногда и 1736 год. Эйлер не рисовал графов: он обозначил части суши буквами и записывал прогулку строкой букв. Прогулка по семи мостам — строка из восьми букв, и Эйлер посчитал, сколько раз в ней должна встретиться каждая буква. Для суши с пятью мостами — три раза, для суши с тремя — два раза, а всего выходило больше восьми. Работу считают первой в теории графов и в топологии, которую Эйлер называл геометрией положения.',
        'Leonhard Euler was working at the St Petersburg Academy of Sciences when he took up the problem of the bridges of Königsberg. In 1735 he wrote the paper “The solution of a problem relating to the geometry of position”. It was printed in the eighth volume of the Academy’s Commentarii in 1741, so books give both dates, and sometimes 1736 as well. Euler drew no graphs: he named the parts of land with letters and wrote a walk as a string of letters. A walk over seven bridges is a string of eight letters, and Euler counted how many times each letter must appear in it. For a land with five bridges it is three times, for a land with three bridges twice, and the total came out more than eight. The paper is considered the first in graph theory and in topology, which Euler called the geometry of position.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.euler-hamilton.exit-draw',
        bi('Можно ли нарисовать конверт — квадрат с двумя диагоналями — не отрывая карандаш и не проводя линию дважды?', 'Can an envelope, a square with both diagonals, be drawn without lifting the pencil or tracing a line twice?'),
        options(
          [bi('Нет', 'No'), bi('Каждый угол — вершина степени 3 (две стороны и диагональ), нечётных вершин четыре, а для эйлерова пути их должно быть не больше двух. Центр, где диагонали пересекаются, — вершина степени 4.', 'Each corner is a vertex of degree 3 (two sides and a diagonal), so there are four odd vertices, and an Euler path allows at most two. The centre where the diagonals cross is a vertex of degree 4.')],
          [bi('Да, если начать в углу', 'Yes, if you start at a corner'), bi('Начало не спасает: нечётных вершин четыре, и две из них останутся концами незаконченных линий.', 'The start does not help: there are four odd vertices, and two of them remain ends of unfinished lines.')],
          [bi('Да, если начать в центре', 'Yes, if you start at the centre'), bi('Центр — вершина степени 4, чётная; начинать надо в нечётной, а их четыре, поэтому пути нет вовсе.', 'The centre is a vertex of degree 4, even; one must start at an odd vertex, and there are four, so no path exists at all.')],
        ),
        { concepts: ['csmath.euler-path'] },
      ),
      mcq(
        'csmath.euler-hamilton.exit-ham',
        bi('Чем задача о гамильтоновом пути отличается от задачи об эйлеровом?', 'How does the Hamilton path problem differ from the Euler path problem?'),
        options(
          [bi('Для неё не известно простого признака', 'No simple test for it is known'), bi('Эйлеров путь проверяется подсчётом степеней, а для гамильтонова пути быстрого способа проверки не известно.', 'An Euler path is checked by counting degrees, while no fast check for a Hamilton path is known.')],
          [bi('Она решается тем же подсчётом степеней', 'It is solved by the same count of degrees'), bi('Нет: у цикла все степени равны 2, а у двух отдельных треугольников тоже, но гамильтонов цикл есть только у первого графа.', 'No: in a cycle all degrees are 2, and in two separate triangles too, but only the first graph has a Hamilton cycle.')],
          [bi('Гамильтонов путь есть в любом связном графе', 'Every connected graph has a Hamilton path'), bi('Нет: у звезды, где центр соединён с тремя листьями, гамильтонова пути нет — в центр пришлось бы зайти дважды.', 'No: a star whose centre is joined to three leaves has no Hamilton path; the centre would have to be visited twice.')],
        ),
        { concepts: ['csmath.hamilton-path'] },
      ),
    ]),
  ],
};

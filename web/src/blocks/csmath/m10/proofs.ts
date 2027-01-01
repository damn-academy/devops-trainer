// Proofs of module 10: the handshake lemma (lesson 10.1), Euler's criterion
// in both directions (10.3), the edges of a tree and its leaves (10.4), the
// cut lemma behind the greedy choice (10.4), the stability of Gale–Shapley
// and its optimality for the proposers (10.6), the two planar bounds (10.7),
// the existence of a topological order (10.8), the Hamiltonian path of a
// tournament for the exam, and three «find the error» problems: a graph
// without isolated vertices that is not connected, an even graph without an
// Euler cycle, and a greedy colouring that is not optimal.

import { bi } from '../../../core/i18n';
import type { FindErrorProblem } from '../../../engine/proofsteps/finderror';
import type { ProofCase } from '../shared';
import { both } from '../m05/prove';

const P = (x: string) => `csmath-m10-${x}`;

const GRAPH = { id: 'graph', text: bi('у каждого ребра графа два конца — две разные вершины', 'every edge of a graph has two ends, two different vertices') };
const DEGREE = { id: 'degree', text: bi('степень вершины — число рёбер, у которых она конец', 'the degree of a vertex is the number of edges it is an end of') };
const TREE = { id: 'tree', text: bi('дерево — связный граф без циклов', 'a tree is a connected graph without cycles') };
const CONNECTED = { id: 'connected', text: bi('граф связен, если между любыми двумя вершинами есть путь', 'a graph is connected if there is a path between any two vertices') };
const PARITY = { id: 'parity', text: bi('сумма k нечётных чисел чётна тогда и только тогда, когда k чётно', 'a sum of k odd numbers is even if and only if k is even') };
const INDUCTION = { id: 'induction', text: bi('принцип индукции: если утверждение верно при n = 1 и из n следует n + 1, оно верно при всех n ≥ 1', 'the principle of induction: if a claim holds for n = 1 and n implies n + 1, it holds for all n ≥ 1') };
const PIGEON = { id: 'pigeon', text: bi('принцип Дирихле: если предметов больше, чем ящиков, в каком-то ящике окажутся хотя бы два предмета', 'the pigeonhole principle: if there are more objects than boxes, some box holds at least two objects') };
const LEAF = { id: 'leaf', text: bi('у дерева, в котором больше одной вершины, есть лист — вершина степени 1', 'a tree with more than one vertex has a leaf, a vertex of degree 1') };
const TREE_N1 = { id: 'tree-n1', text: bi('связный граф с n вершинами и n − 1 ребром — дерево', 'a connected graph with n vertices and n − 1 edges is a tree') };
const EULER_F = { id: 'euler', text: bi('формула Эйлера: у связного графа, нарисованного на плоскости без пересечений, V − E + F = 2', 'Euler’s formula: a connected graph drawn in the plane without crossings has V − E + F = 2') };
const HOLD = { id: 'hold', text: bi('в алгоритме Гейла — Шепли больница меняет того, кого держит, только на более желанного', 'in the Gale–Shapley algorithm a hospital changes whom it holds only for someone it wants more') };
const DOWN = { id: 'down', text: bi('в алгоритме Гейла — Шепли выпускник делает предложения по своему списку сверху вниз', 'in the Gale–Shapley algorithm a graduate proposes down his list from the top') };

// ── the handshake lemma ──

export const HANDSHAKE = both(P('handshake'), bi('В любом графе сумма степеней вершин равна 2E, где E — число рёбер, и поэтому вершин нечётной степени чётное число.', 'In every graph the sum of the degrees of the vertices equals 2E, where E is the number of edges, and so the number of vertices of odd degree is even.'), [
  { id: 'pairs', text: bi('Посчитаем пары (вершина v, ребро e), в которых v — конец e.', 'Count the pairs (vertex v, edge e) in which v is an end of e.') },
  { id: 'by-edge', text: bi('Каждое ребро даёт две такие пары, по одной на каждый конец, поэтому пар 2E.', 'Each edge gives two such pairs, one per end, so there are 2E pairs.'), need: ['pairs'], by: 'def', ref: 'graph' },
  { id: 'by-vertex', text: bi('Вершина v входит в deg(v) таких пар, поэтому пар deg(v₁) + deg(v₂) + … + deg(vₙ).', 'A vertex v lies in deg(v) such pairs, so there are deg(v₁) + deg(v₂) + … + deg(vₙ) pairs.'), need: ['pairs'], by: 'def', ref: 'degree' },
  { id: 'sum', text: bi('Оба числа считают одни и те же пары, поэтому сумма степеней равна 2E.', 'Both numbers count the same pairs, so the sum of degrees equals 2E.'), need: ['by-edge', 'by-vertex'], by: 'algebra' },
  { id: 'odd-sum', text: bi('Сумма степеней нечётных вершин равна 2E минус сумма степеней чётных вершин, то есть чётному числу.', 'The sum of the degrees of the odd vertices equals 2E minus the sum of the degrees of the even vertices, that is, an even number.'), need: ['sum'], by: 'algebra' },
  { id: 'g', text: bi('Сумма нечётных степеней чётна, поэтому нечётных вершин чётное число.', 'The sum of the odd degrees is even, so the number of odd vertices is even.'), need: ['odd-sum'], by: 'rule', ref: 'parity' },
], [
  { id: 'x-one', text: bi('Каждое ребро прибавляет единицу к степени одной вершины, поэтому сумма степеней равна E.', 'Each edge adds one to the degree of one vertex, so the sum of degrees equals E.'), why: bi('у ребра два конца, и оно прибавляет единицу к степени обоих.', 'an edge has two ends and adds one to the degree of both.') },
], { defs: [GRAPH, DEGREE], rules: [PARITY] });

// ── Euler: necessity ──

export const EULER_NEC = both(P('euler-nec'), bi('Если в графе есть эйлеров путь, то вершин нечётной степени в нём ноль или две.', 'If a graph has an Euler path, it has zero or two vertices of odd degree.'), [
  { id: 'walk', text: bi('Пусть путь проходит каждое ребро по одному разу, начинаясь в вершине s и кончаясь в вершине t.', 'Let the walk cross every edge once, starting at a vertex s and ending at a vertex t.') },
  { id: 'inner', text: bi('Каждый раз, когда путь проходит через вершину, он входит в неё по одному ребру и выходит по другому, тратя два её ребра.', 'Each time the walk passes through a vertex it enters along one edge and leaves along another, using two of its edges.'), need: ['walk'], by: 'step' },
  { id: 'even', text: bi('Все рёбра вершины, отличной от s и t, тратятся такими парами, поэтому её степень чётна.', 'All edges of a vertex other than s and t are used in such pairs, so its degree is even.'), need: ['inner'], by: 'def', ref: 'degree' },
  { id: 'ends', text: bi('У s лишнее ребро — первое ребро пути, у t — последнее; если s = t, эти два ребра составляют ещё одну пару.', 'The vertex s has an extra edge, the first edge of the walk, and t has the last one; if s = t, these two edges form one more pair.'), need: ['inner'], by: 'step' },
  { id: 'g', text: bi('Значит, нечётными могут быть только s и t: при s ≠ t нечётных вершин две, при s = t — ни одной.', 'So only s and t can be odd: with s ≠ t there are two odd vertices, with s = t there are none.'), need: ['even', 'ends'], by: 'step' },
], [
  { id: 'x-all', text: bi('Путь проходит каждую вершину ровно один раз, поэтому все степени равны 2.', 'The walk passes every vertex exactly once, so all degrees are 2.'), why: bi('эйлеров путь проходит по одному разу каждое ребро, а через вершину может пройти много раз.', 'an Euler path crosses every edge once, and it may pass through a vertex many times.') },
], { defs: [DEGREE] });

// ── Euler: sufficiency for a cycle ──

export const EULER_SUF = both(P('euler-suf'), bi('Если граф связен и степени всех вершин чётны, в нём есть эйлеров цикл.', 'If a graph is connected and all degrees are even, it has an Euler cycle.'), [
  { id: 'w', text: bi('Возьмём самый длинный замкнутый маршрут W, который не проходит ни одно ребро дважды.', 'Take the longest closed walk W that crosses no edge twice.') },
  { id: 'stuck', text: bi('Маршрут по неиспользованным рёбрам из вершины u может застрять только в u: входя в другую вершину, он израсходовал нечётное число её свободных рёбер, а их было чётное число, так что одно ещё свободно.', 'A walk along unused edges from a vertex u can get stuck only at u: entering another vertex it has used an odd number of its free edges, and there was an even number of them, so one is still free.'), need: ['w'], by: 'def', ref: 'degree' },
  { id: 'loop', text: bi('Поэтому из любой вершины, у которой остались неиспользованные рёбра, можно пройти по ним замкнутый маршрут.', 'So from any vertex that still has unused edges, a closed walk along them can be made.'), need: ['stuck'], by: 'step' },
  { id: 'touch', text: bi('Если W прошёл не все рёбра, то по связности у какой-то вершины u маршрута W есть неиспользованное ребро.', 'If W has not crossed every edge, then by connectedness some vertex u of W has an unused edge.'), need: ['w'], by: 'def', ref: 'connected' },
  { id: 'glue', text: bi('Вклеим в W в вершине u замкнутый маршрут по неиспользованным рёбрам: получится более длинный замкнутый маршрут без повторных рёбер.', 'Splice into W at the vertex u a closed walk along unused edges: this gives a longer closed walk without repeated edges.'), need: ['loop', 'touch'], by: 'step' },
  { id: 'g', text: bi('Это противоречит выбору W, поэтому W прошёл все рёбра и является эйлеровым циклом.', 'This contradicts the choice of W, so W has crossed every edge and is an Euler cycle.'), need: ['w', 'glue'], by: 'step' },
], [
  { id: 'x-greedy', text: bi('Будем идти по неиспользованным рёбрам, пока можем: так обойдём все рёбра.', 'Walk along unused edges as long as possible: this covers every edge.'), why: bi('такой маршрут может вернуться в начало раньше, чем пройдёт все рёбра; поэтому нужен шаг со вклеиванием.', 'such a walk may come back to the start before covering every edge; that is why the splicing step is needed.') },
], { defs: [DEGREE, CONNECTED] });

// ── a tree with n vertices has n − 1 edges ──

export const TREE_EDGES = both(P('tree-edges'), bi('У любого дерева с n вершинами n − 1 ребро.', 'Every tree with n vertices has n − 1 edges.'), [
  { id: 'base', text: bi('При n = 1 у дерева одна вершина и ни одного ребра, а 0 = 1 − 1.', 'For n = 1 the tree has one vertex and no edges, and 0 = 1 − 1.') },
  { id: 'ih', text: bi('Предположим, что у любого дерева с n вершинами n − 1 ребро.', 'Assume that every tree with n vertices has n − 1 edges.') },
  { id: 'take', text: bi('Возьмём любое дерево T с n + 1 вершиной.', 'Take any tree T with n + 1 vertices.') },
  { id: 'leaf', text: bi('В T больше одной вершины, поэтому у него есть лист v — вершина степени 1.', 'T has more than one vertex, so it has a leaf v, a vertex of degree 1.'), need: ['take'], by: 'lemma', ref: 'leaf' },
  { id: 'cut', text: bi('Уберём v вместе с её единственным ребром. Получится граф T′ с n вершинами; он связен, потому что через лист не идёт ни один путь между другими вершинами, и в нём нет циклов, так что T′ — дерево.', 'Remove v with its only edge. This gives a graph T′ with n vertices; it is connected, because no path between other vertices goes through a leaf, and it has no cycles, so T′ is a tree.'), need: ['leaf'], by: 'def', ref: 'tree' },
  { id: 'count', text: bi('По предположению у T′ n − 1 ребро, а у T на одно больше: n = (n + 1) − 1.', 'By the assumption T′ has n − 1 edges, and T has one more: n = (n + 1) − 1.'), need: ['cut', 'ih'], by: 'ih' },
  { id: 'g', text: bi('По принципу индукции у любого дерева с n вершинами n − 1 ребро.', 'By the principle of induction every tree with n vertices has n − 1 edges.'), need: ['base', 'count'], by: 'rule', ref: 'induction' },
], [
  { id: 'x-grow', text: bi('Добавим к дереву с n вершинами новую вершину и одно ребро: получится дерево с n + 1 вершиной и n рёбрами.', 'Add a new vertex and one edge to a tree with n vertices: this gives a tree with n + 1 vertices and n edges.'), why: bi('так доказано только для деревьев, которые построены этим способом; шаг индукции должен начинаться с любого дерева с n + 1 вершиной.', 'this proves it only for the trees built this way; the induction step must start from any tree with n + 1 vertices.') },
], { defs: [TREE], lemmas: [LEAF], rules: [INDUCTION], ih: 'ih' });

// ── a tree with at least two vertices has at least two leaves ──

export const TREE_LEAVES = both(P('tree-leaves'), bi('У дерева, в котором хотя бы две вершины, есть хотя бы два листа.', 'A tree with at least two vertices has at least two leaves.'), [
  { id: 'take', text: bi('Пусть T — дерево, в котором хотя бы две вершины.', 'Let T be a tree with at least two vertices.') },
  { id: 'path', text: bi('Возьмём в T самый длинный путь v₀, v₁, …, vₖ; в T есть ребро, поэтому k ≥ 1.', 'Take the longest path v₀, v₁, …, vₖ in T; T has an edge, so k ≥ 1.'), need: ['take'], by: 'def', ref: 'tree' },
  { id: 'out', text: bi('Если бы у v₀ был сосед вне пути, путь можно было бы продлить через него, а он самый длинный.', 'If v₀ had a neighbour off the path, the path could be extended through it, but it is the longest.'), need: ['path'], by: 'step' },
  { id: 'in', text: bi('Если бы v₀ была соединена с vᵢ, где i ≥ 2, получился бы цикл v₀, v₁, …, vᵢ, v₀, а в дереве циклов нет.', 'If v₀ were joined to vᵢ with i ≥ 2, there would be a cycle v₀, v₁, …, vᵢ, v₀, and a tree has no cycles.'), need: ['path'], by: 'def', ref: 'tree' },
  { id: 'v0', text: bi('Значит, у v₀ единственный сосед v₁, и v₀ — лист.', 'So v₀ has the single neighbour v₁, and v₀ is a leaf.'), need: ['out', 'in'], by: 'step' },
  { id: 'g', text: bi('Те же рассуждения с другого конца показывают, что vₖ — лист, а vₖ ≠ v₀, поэтому листьев хотя бы два.', 'The same argument from the other end shows that vₖ is a leaf, and vₖ ≠ v₀, so there are at least two leaves.'), need: ['v0'], by: 'step' },
], [
  { id: 'x-count', text: bi('У дерева n − 1 ребро, поэтому листьев n − 1.', 'A tree has n − 1 edges, so it has n − 1 leaves.'), why: bi('число рёбер не говорит о числе листьев: у пути из n вершин листьев два.', 'the number of edges says nothing about the number of leaves: a path of n vertices has two leaves.') },
], { defs: [TREE] });

// ── the cut lemma ──

export const CUT = both(P('cut'), bi('Лемма о разрезе. Пусть рёбра F входят в минимальное остовное дерево T, вершины разбиты на две части S и V ∖ S, ни одно ребро F не соединяет эти части, а e — самое дешёвое ребро между ними и e не входит в T. Тогда F вместе с e входит в некоторое минимальное остовное дерево.', 'The cut lemma. Let the edges F lie in a minimum spanning tree T, let the vertices be split into two parts S and V ∖ S, let no edge of F join the parts, and let e be the cheapest edge between them, not in T. Then F together with e lies in some minimum spanning tree.'), [
  { id: 'given', text: bi('Дано: F входит в минимальное остовное дерево T, рёбра F не соединяют S с V ∖ S, e — самое дешёвое ребро между частями, e не входит в T.', 'Given: F lies in a minimum spanning tree T, no edge of F joins S with V ∖ S, e is the cheapest edge between the parts, and e is not in T.') },
  { id: 'cycle', text: bi('Концы e в дереве T уже соединены путём, поэтому в T вместе с e есть цикл, проходящий через e.', 'The ends of e are already joined by a path in the tree T, so T together with e has a cycle through e.'), need: ['given'], by: 'def', ref: 'tree' },
  { id: 'f', text: bi('Цикл переходит из S в V ∖ S по ребру e и должен вернуться, поэтому в нём есть ещё одно ребро f между частями.', 'The cycle goes from S to V ∖ S along e and must come back, so it has another edge f between the parts.'), need: ['cycle'], by: 'step' },
  { id: 'cheap', text: bi('Ребро f соединяет части, поэтому f не из F, а вес e не больше веса f.', 'The edge f joins the parts, so f is not in F, and the weight of e is at most the weight of f.'), need: ['given', 'f'], by: 'step' },
  { id: 'swap', text: bi('T′ = T + e − f связно, потому что f лежит на цикле, и в нём n − 1 ребро, так что T′ — остовное дерево.', 'T′ = T + e − f is connected, because f lies on the cycle, and it has n − 1 edges, so T′ is a spanning tree.'), need: ['f'], by: 'lemma', ref: 'tree-n1' },
  { id: 'g', text: bi('Вес T′ не больше веса T, поэтому T′ — тоже минимальное остовное дерево, и в нём лежат F и e.', 'The weight of T′ is at most the weight of T, so T′ is a minimum spanning tree too, and it holds F and e.'), need: ['cheap', 'swap'], by: 'step' },
], [
  { id: 'x-any', text: bi('Удалим из T любое ребро и добавим e: вес не вырастет.', 'Remove any edge from T and add e: the weight does not grow.'), why: bi('удалённое ребро должно лежать на цикле через e, иначе дерево распадётся; и вес e не больше только у рёбер разреза.', 'the removed edge must lie on the cycle through e, or the tree falls apart; and e is no heavier only than the edges of the cut.') },
], { defs: [TREE], lemmas: [TREE_N1] });

// ── Gale–Shapley: stability ──

export const GS_STABLE = both(P('gs-stable'), bi('Алгоритм Гейла — Шепли, в котором предложения делают выпускники, даёт устойчивое распределение: в нём нет блокирующей пары.', 'The Gale–Shapley algorithm with the graduates proposing gives a stable matching: it has no blocking pair.'), [
  { id: 'pair', text: bi('Пусть выпускник x и больница y в итоге не распределены друг к другу; покажем, что они не блокирующая пара.', 'Let a graduate x and a hospital y not be matched to each other in the end; we show they are not a blocking pair.') },
  { id: 'never', text: bi('Если x не делал предложения y, то он получил больницу выше y в своём списке.', 'If x never proposed to y, he got a hospital above y in his list.'), need: ['pair'], by: 'rule', ref: 'down' },
  { id: 'did', text: bi('Если x делал предложение y, то y ему отказала, сразу или позже, ради выпускника, которого хочет больше.', 'If x proposed to y, then y refused him, at once or later, for a graduate it wants more.'), need: ['pair'], by: 'step' },
  { id: 'better', text: bi('После этого y меняла выпускника только на более желанного, поэтому её итоговый выпускник лучше x.', 'After that y changed graduates only for more wanted ones, so its final graduate is better than x.'), need: ['did'], by: 'rule', ref: 'hold' },
  { id: 'g', text: bi('В обоих случаях один из двоих предпочитает свою пару, поэтому x и y не блокирующая пара, и распределение устойчиво.', 'In both cases one of the two prefers its own partner, so x and y are not a blocking pair, and the matching is stable.'), need: ['never', 'better'], by: 'step' },
], [
  { id: 'x-first', text: bi('Каждая больница получает первого выпускника своего списка.', 'Every hospital gets the first graduate of its list.'), why: bi('это неверно: больница держит лучшее из пришедших предложений, а её первый выпускник мог ей и не предложить.', 'this is false: a hospital holds the best of the offers it received, and its first graduate may never have proposed to it.') },
], { rules: [DOWN, HOLD] });

// ── Gale–Shapley: optimal for the proposers ──

export const GS_OPTIMAL = both(P('gs-optimal'), bi('В алгоритме Гейла — Шепли каждый выпускник получает лучшую больницу из тех, что достаются ему хотя бы в одном устойчивом распределении.', 'In the Gale–Shapley algorithm every graduate gets the best hospital among those he gets in at least one stable matching.'), [
  { id: 'def', text: bi('Назовём больницу достижимой для выпускника, если есть устойчивое распределение, где он её получает. Пусть кто-то получил отказ от достижимой больницы; возьмём первый такой отказ: y отказывает x ради x′.', 'Call a hospital reachable for a graduate if some stable matching gives it to him. Suppose someone was refused by a reachable hospital; take the first such refusal: y refuses x for x′.') },
  { id: 'm', text: bi('Есть устойчивое распределение M, в котором x получает y; пусть x′ получает в M больницу y′.', 'There is a stable matching M in which x gets y; let x′ get the hospital y′ in M.'), need: ['def'], by: 'step' },
  { id: 'prefers', text: bi('До этого момента x′ не получал отказов от достижимых больниц, поэтому y стоит в его списке выше y′.', 'Until this moment x′ had no refusal from a reachable hospital, so y stands above y′ in his list.'), need: ['def', 'm'], by: 'rule', ref: 'down' },
  { id: 'block', text: bi('Больница y предпочла x′ выпускнику x, поэтому в M пара x′ и y блокирующая.', 'The hospital y preferred x′ to x, so in M the pair x′ and y is blocking.'), need: ['def', 'prefers'], by: 'step' },
  { id: 'g', text: bi('Это противоречит устойчивости M, поэтому отказов от достижимых больниц не бывает, и каждый выпускник получает лучшую достижимую.', 'This contradicts the stability of M, so there are no refusals from reachable hospitals, and every graduate gets the best reachable one.'), need: ['m', 'block'], by: 'step' },
], [
  { id: 'x-top', text: bi('Каждый выпускник получает первую больницу своего списка.', 'Every graduate gets the first hospital of his list.'), why: bi('нет: двое могут поставить первой одну и ту же больницу, и один из них её не получит.', 'no: two may put the same hospital first, and one of them will not get it.') },
], { rules: [DOWN, HOLD] });

// ── planar bounds ──

const planar = (id: string, k: 3 | 4) => both(P(id), k === 3
  ? bi('У связного планарного графа с V ≥ 3 вершинами и E рёбрами E ≤ 3V − 6.', 'A connected planar graph with V ≥ 3 vertices and E edges has E ≤ 3V − 6.')
  : bi('У связного планарного графа без треугольников с V ≥ 3 вершинами E ≤ 2V − 4.', 'A connected planar graph without triangles with V ≥ 3 vertices has E ≤ 2V − 4.'), [
  { id: 'draw', text: bi('Нарисуем граф на плоскости без пересечений; пусть у рисунка F граней.', 'Draw the graph in the plane without crossings; let the drawing have F faces.') },
  { id: 'face', text: k === 3
    ? bi('Граница каждой грани содержит хотя бы три ребра: кратных рёбер и петель в графе нет, а вершин хотя бы три.', 'The boundary of each face has at least three edges: the graph has no repeated edges or loops, and at least three vertices.')
    : bi('Граница каждой грани содержит хотя бы четыре ребра: треугольников в графе нет, а кратных рёбер и петель тоже нет.', 'The boundary of each face has at least four edges: the graph has no triangles, and no repeated edges or loops either.'), need: ['draw'], by: 'step' },
  { id: 'edge', text: bi('Каждое ребро лежит на границе не больше чем двух граней.', 'Each edge lies on the boundary of at most two faces.'), need: ['draw'], by: 'step' },
  { id: 'count', text: bi(`Посчитаем пары (грань, ребро её границы): их не меньше ${k}F и не больше 2E, поэтому ${k}F ≤ 2E.`, `Count the pairs (face, edge of its boundary): there are at least ${k}F and at most 2E of them, so ${k}F ≤ 2E.`), need: ['face', 'edge'], by: 'step' },
  { id: 'euler', text: bi('По формуле Эйлера F = 2 − V + E.', 'By Euler’s formula F = 2 − V + E.'), need: ['draw'], by: 'lemma', ref: 'euler' },
  { id: 'g', text: k === 3 ? bi('Подставим: 3(2 − V + E) ≤ 2E, откуда E ≤ 3V − 6.', 'Substitute: 3(2 − V + E) ≤ 2E, whence E ≤ 3V − 6.') : bi('Подставим: 4(2 − V + E) ≤ 2E, откуда E ≤ 2V − 4.', 'Substitute: 4(2 − V + E) ≤ 2E, whence E ≤ 2V − 4.'), need: ['count', 'euler'], by: 'algebra' },
], [
  { id: 'x-two', text: bi('Каждое ребро лежит на границе ровно двух граней, поэтому пар ровно 2E, и все грани — треугольники.', 'Each edge lies on the boundary of exactly two faces, so there are exactly 2E pairs, and all faces are triangles.'), why: bi('ребро может граничить с одной гранью с обеих сторон, например висячее ребро; и из подсчёта не следует, что все грани — треугольники.', 'an edge may border one face on both sides, a dangling edge for instance; and the count does not imply that all faces are triangles.') },
], { lemmas: [EULER_F] });

export const PLANAR3 = planar('planar3', 3);
export const PLANAR4 = planar('planar4', 4);

// ── topological order ──

export const TOPO = both(P('topo'), bi('Если в конечном ориентированном графе нет ориентированных циклов, у него есть топологический порядок.', 'If a finite directed graph has no directed cycles, it has a topological order.'), [
  { id: 'g0', text: bi('Пусть в орграфе G с n вершинами нет ориентированных циклов; при n = 1 порядок из одной вершины годится.', 'Let a digraph G with n vertices have no directed cycles; for n = 1 the order of one vertex will do.') },
  { id: 'ih', text: bi('Предположим, что у каждого орграфа без циклов с n − 1 вершиной есть топологический порядок.', 'Assume that every digraph without cycles with n − 1 vertices has a topological order.') },
  { id: 'source', text: bi('В G есть вершина s без входящих рёбер: иначе, идя от вершины назад по входящим рёбрам, за n шагов мы прошли бы n + 1 вершину, одна повторилась бы, и нашёлся бы цикл.', 'G has a vertex s with no incoming edge: otherwise, walking back along incoming edges from a vertex, in n steps we would pass n + 1 vertices, one would repeat, and there would be a cycle.'), need: ['g0'], by: 'rule', ref: 'pigeon' },
  { id: 'rest', text: bi('Если убрать s, в оставшемся графе с n − 1 вершиной циклов тоже нет.', 'If s is removed, the remaining graph with n − 1 vertices has no cycles either.'), need: ['g0', 'source'], by: 'step' },
  { id: 'put', text: bi('Поставим s первой, а за ней — топологический порядок оставшегося графа: рёбра из s идут вперёд, потому что s первая, а остальные рёбра идут вперёд по предположению.', 'Put s first and after it a topological order of the remaining graph: the edges from s point forward because s is first, and the other edges point forward by the assumption.'), need: ['source', 'rest', 'ih'], by: 'ih' },
  { id: 'g', text: bi('По принципу индукции у каждого конечного орграфа без циклов есть топологический порядок.', 'By the principle of induction every finite digraph without cycles has a topological order.'), need: ['g0', 'put'], by: 'rule', ref: 'induction' },
], [
  { id: 'x-any', text: bi('Поставим вершины в порядке их номеров: тогда рёбра идут вперёд.', 'Put the vertices in the order of their numbers: then the edges point forward.'), why: bi('номера никак не связаны с рёбрами: ребро может идти из вершины 5 в вершину 2.', 'the numbers have nothing to do with the edges: an edge may go from vertex 5 to vertex 2.') },
], { rules: [PIGEON, INDUCTION], ih: 'ih' });

// ── a tournament has a Hamiltonian path (beyond the lessons) ──

export const TOURNAMENT = both(P('tournament'), bi('Турнир — ориентированный граф, в котором между любыми двумя вершинами ровно одна стрелка. В каждом турнире есть путь по стрелкам, проходящий все вершины по одному разу.', 'A tournament is a directed graph with exactly one arrow between any two vertices. Every tournament has a path along the arrows that passes every vertex once.'), [
  { id: 'base', text: bi('В турнире на одной вершине путь из этой вершины годится.', 'In a tournament on one vertex the path of that vertex will do.') },
  { id: 'ih', text: bi('Предположим, что в каждом турнире на n вершинах такой путь есть.', 'Assume that every tournament on n vertices has such a path.') },
  { id: 'take', text: bi('Возьмём турнир на n + 1 вершинах, отложим вершину v и найдём путь u₁ → u₂ → … → uₙ по остальным вершинам.', 'Take a tournament on n + 1 vertices, set a vertex v aside and find a path u₁ → u₂ → … → uₙ through the other vertices.'), need: ['ih'], by: 'ih' },
  { id: 'front', text: bi('Если v → u₁, подходит путь v → u₁ → … → uₙ.', 'If v → u₁, the path v → u₁ → … → uₙ will do.'), need: ['take'], by: 'step' },
  { id: 'back', text: bi('Если uₙ → v, подходит путь u₁ → … → uₙ → v.', 'If uₙ → v, the path u₁ → … → uₙ → v will do.'), need: ['take'], by: 'step' },
  { id: 'mid', text: bi('Иначе u₁ → v и v → uₙ; возьмём первое i, при котором v → uᵢ. Тогда uᵢ₋₁ → v, и подходит путь u₁ → … → uᵢ₋₁ → v → uᵢ → … → uₙ.', 'Otherwise u₁ → v and v → uₙ; take the first i with v → uᵢ. Then uᵢ₋₁ → v, and the path u₁ → … → uᵢ₋₁ → v → uᵢ → … → uₙ will do.'), need: ['take'], by: 'step' },
  { id: 'g', text: bi('По принципу индукции в каждом турнире есть путь по стрелкам через все вершины.', 'By the principle of induction every tournament has a path along the arrows through all vertices.'), need: ['base', 'front', 'back', 'mid'], by: 'rule', ref: 'induction' },
], [
  { id: 'x-deg', text: bi('Начнём с вершины, из которой выходит больше всего стрелок, и будем идти в любую непройденную.', 'Start at the vertex with the most outgoing arrows and keep going to any unvisited vertex.'), why: bi('такая прогулка может упереться в вершину, из которой нет стрелок в непройденные вершины.', 'such a walk may reach a vertex with no arrows to unvisited vertices.') },
], { rules: [INDUCTION], ih: 'ih' });

// ── find the error ──

export const FIND_CONNECTED: FindErrorProblem = {
  id: P('find-connected'),
  claim: bi('«Теорема»: если у каждой вершины графа степень хотя бы 1, граф связен. «Доказательство».', '“Theorem”: if every vertex of a graph has degree at least 1, the graph is connected. “Proof”.'),
  steps: [
    bi('Возьмём любые две вершины u и v.', 'Take any two vertices u and v.'),
    bi('Степень каждой из них хотя бы 1, поэтому у u есть сосед и у v есть сосед.', 'Each has degree at least 1, so u has a neighbour and v has a neighbour.'),
    bi('Значит, от u по рёбрам можно дойти до v, и граф связен.', 'So one can walk from u to v along edges, and the graph is connected.'),
  ],
  wrong: 2,
  reasons: [
    { id: 'gap', text: bi('Из того, что у u и у v есть соседи, путь между ними не следует. Контрпример: два отдельных ребра A–B и C–D.', 'Having neighbours does not give a path between u and v. A counterexample: two separate edges A–B and C–D.'), correct: true },
    { id: 'pick', text: bi('Нельзя брать любые две вершины.', 'One cannot take any two vertices.'), why: bi('можно: связность и требует пути между любыми двумя вершинами.', 'one can: connectedness asks for a path between any two vertices.') },
    { id: 'deg', text: bi('Из степени 1 не следует, что сосед есть.', 'Degree 1 does not give a neighbour.'), why: bi('следует: степень — число рёбер, а у ребра второй конец и есть сосед.', 'it does: the degree is the number of edges, and the other end of an edge is a neighbour.') },
  ],
  keys: { ru: [['отдельн', 'рёбр'], ['следу'], ['контрпример']], en: [['separate', 'edges'], ['follow'], ['counterexample']] },
  explain: bi('Шаг 3 перескакивает от «у каждой вершины есть сосед» к «между любыми двумя есть путь». Граф из двух рёбер A–B и C–D: у всех вершин степень 1, а пути из A в C нет.', 'Step 3 jumps from “every vertex has a neighbour” to “there is a path between any two”. The graph of two edges A–B and C–D: every vertex has degree 1, but there is no path from A to C.'),
};
export const FIND_CONNECTED_CASE: ProofCase = { mode: 'finderror', problem: FIND_CONNECTED, right: [{ step: 2, reason: 'gap' }, { step: 2, text: 'два отдельных ребра A–B и C–D' }], wrong: [{ step: 0, reason: 'pick' }, { step: 1, reason: 'deg' }] };

export const FIND_EULER: FindErrorProblem = {
  id: P('find-euler'),
  claim: bi('«Теорема»: если степени всех вершин графа чётны, в нём есть эйлеров цикл. «Доказательство».', '“Theorem”: if all degrees of a graph are even, it has an Euler cycle. “Proof”.'),
  steps: [
    bi('Начнём в любой вершине и пойдём по рёбрам, не проходя ни одно дважды.', 'Start at any vertex and walk along edges, crossing none twice.'),
    bi('Входя в вершину, мы всегда можем из неё выйти, потому что её степень чётна; застрять можно только в начале.', 'Entering a vertex we can always leave it, because its degree is even; we can only get stuck at the start.'),
    bi('Вклеивая новые замкнутые маршруты в вершинах с неиспользованными рёбрами, обойдём все рёбра графа.', 'Splicing new closed walks at vertices with unused edges, we cover all edges of the graph.'),
  ],
  wrong: 2,
  reasons: [
    { id: 'conn', text: bi('До неиспользованного ребра маршрут может и не дойти: нужна связность. Контрпример: два отдельных треугольника.', 'The walk may never reach an unused edge: connectedness is needed. A counterexample: two separate triangles.'), correct: true },
    { id: 'start', text: bi('Застрять можно не только в начале.', 'One can get stuck elsewhere than at the start.'), why: bi('нельзя: в другой вершине после входа всегда остаётся свободное ребро, ведь их чётное число.', 'one cannot: in another vertex a free edge always remains after entering, since there is an even number of them.') },
    { id: 'any', text: bi('Начинать можно не с любой вершины.', 'One cannot start at any vertex.'), why: bi('можно: при чётных степенях эйлеров цикл, если он есть, проходит через все вершины с рёбрами.', 'one can: with even degrees an Euler cycle, if there is one, passes every vertex with edges.') },
  ],
  keys: { ru: [['связн'], ['два', 'треугольник'], ['отдельн']], en: [['connected'], ['two', 'triangles'], ['separate']] },
  explain: bi('Шаг 3 вклеивает маршруты только в вершинах, до которых уже дошёл маршрут. Если граф состоит из двух отдельных треугольников, у всех вершин степень 2, но рёбра второго треугольника недостижимы. В теореме Эйлера нужна связность.', 'Step 3 splices walks only at vertices the walk has already reached. If the graph is two separate triangles, every degree is 2, but the edges of the second triangle are out of reach. Euler’s theorem needs connectedness.'),
};
export const FIND_EULER_CASE: ProofCase = { mode: 'finderror', problem: FIND_EULER, right: [{ step: 2, reason: 'conn' }, { step: 2, text: 'нужна связность: два отдельных треугольника' }], wrong: [{ step: 1, reason: 'start' }, { step: 0, reason: 'any' }] };

export const FIND_GREEDY: FindErrorProblem = {
  id: P('find-greedy'),
  claim: bi('«Теорема»: жадная раскраска всегда использует наименьшее возможное число цветов. «Доказательство».', '“Theorem”: a greedy colouring always uses the smallest possible number of colours. “Proof”.'),
  steps: [
    bi('Жадная раскраска даёт каждой вершине наименьший цвет, которого нет у её уже раскрашенных соседей.', 'A greedy colouring gives every vertex the smallest colour that its already coloured neighbours do not have.'),
    bi('Новый цвет она берёт, только когда все меньшие цвета заняты соседями.', 'It takes a new colour only when all smaller colours are taken by neighbours.'),
    bi('Значит, без каждого нового цвета обойтись нельзя, и цветов использовано наименьшее возможное число.', 'So no new colour can be avoided, and the number of colours used is the smallest possible.'),
  ],
  wrong: 2,
  reasons: [
    { id: 'order', text: bi('Новый цвет нужен только при этом порядке и уже выбранных цветах соседей; при другом порядке их может хватить меньше. Контрпример — граф экзаменов из урока: по номерам четыре дня, по рядам два.', 'A new colour is needed only for this order and the colours already chosen for the neighbours; another order may need fewer. A counterexample is the exam graph of the lesson: four days by number, two by rows.'), correct: true },
    { id: 'small', text: bi('Жадная раскраска даёт не наименьший свободный цвет.', 'A greedy colouring does not give the smallest free colour.'), why: bi('даёт: так она и устроена.', 'it does: that is how it works.') },
    { id: 'proper', text: bi('Жадная раскраска может дать соседям одинаковый цвет.', 'A greedy colouring may give neighbours the same colour.'), why: bi('не может: цвет выбирается среди тех, которых у соседей нет.', 'it cannot: the colour is chosen among those the neighbours do not have.') },
  ],
  keys: { ru: [['порядк'], ['другом', 'порядке'], ['экзамен']], en: [['order'], ['another', 'order'], ['exam']] },
  explain: bi('Шаг 3 путает «нужен при этом порядке» с «нужен при любой раскраске». Цвета соседей зависят от того, в каком порядке их красили: в графе экзаменов из урока жадная раскраска по номерам берёт четыре цвета, а по рядам два.', 'Step 3 confuses “needed for this order” with “needed in every colouring”. The colours of the neighbours depend on the order in which they were coloured: in the exam graph of the lesson the greedy colouring by number takes four colours, by rows two.'),
};
export const FIND_GREEDY_CASE: ProofCase = { mode: 'finderror', problem: FIND_GREEDY, right: [{ step: 2, reason: 'order' }, { step: 2, text: 'при другом порядке хватит меньше цветов' }], wrong: [{ step: 0, reason: 'small' }, { step: 1, reason: 'proper' }] };

export const M10_PROOFS: ProofCase[] = [
  HANDSHAKE.blocks, HANDSHAKE.steps, EULER_NEC.blocks, EULER_NEC.steps, EULER_SUF.blocks, EULER_SUF.steps,
  TREE_EDGES.blocks, TREE_EDGES.steps, TREE_LEAVES.blocks, TREE_LEAVES.steps, CUT.blocks, CUT.steps,
  GS_STABLE.blocks, GS_STABLE.steps, GS_OPTIMAL.blocks, GS_OPTIMAL.steps, PLANAR3.blocks, PLANAR3.steps, PLANAR4.blocks, PLANAR4.steps,
  TOPO.blocks, TOPO.steps, TOURNAMENT.blocks, TOURNAMENT.steps,
  FIND_CONNECTED_CASE, FIND_EULER_CASE, FIND_GREEDY_CASE,
];

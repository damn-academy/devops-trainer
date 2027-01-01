// The exam of module 10 (plan §5, module 10). Critical: a topological order
// of a new graph checked by its edges (25) and a proof about trees in steps
// (pool of two: n − 1 edges or two leaves, 25). Then the weight of a minimum
// spanning tree (15), the number of edges that give an Euler cycle (15) and
// the beyond task, a Hamiltonian path in every tournament assembled from
// blocks (20). Every task is tagged with its course goal (plan §9) in
// M10_EXAM_GOALS.

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import { HANDBOOK } from '../handbook';
import { examTab, math, mathTask, proofTask } from '../shared';
import * as X from './problems/exam-gen';
import { TOURNAMENT, TREE_EDGES, TREE_LEAVES } from './proofs';

const E = (x: string) => `csmath.exam.m10.${x}`;

const TOPO = mathTask(E('topo'), math(E('topo-q'), bi('Стрелки показывают, какой шаг развёртывания должен закончиться раньше другого: {list}. Запишите все восемь шагов A–H через запятую в порядке, в котором их можно выполнить, чтобы каждая стрелка шла слева направо.', 'The arrows show which deployment step must finish before another: {list}. Write all eight steps A–H separated by commas in an order in which they can be run, so that every arrow points left to right.'), X.examTopo, { concepts: ['csmath.topological-sort', 'csmath.dag'] }), { weight: 25, critical: true });

const MST = mathTask(E('mst'), math(E('mst-q'), bi('Шесть площадок A–F нужно связать оптоволокном; цена прокладки по каждой трассе: {list}. Сколько стоит самая дешёвая сеть, по которой связаны все площадки?', 'Six sites A–F must be joined by fibre; the price of laying each route: {list}. How much does the cheapest network joining all sites cost?'), X.examMst, { concepts: ['csmath.mst'] }), { weight: 15 });

const EULER = mathTask(E('euler'), math(E('euler-q'), bi('Связный граф имеет степени вершин {degs}. Какое наименьшее число новых рёбер нужно провести (можно между вершинами, уже соединёнными ребром), чтобы в графе появился эйлеров цикл?', 'A connected graph has the degrees {degs}. What is the smallest number of new edges (also between vertices already joined by an edge) that gives the graph an Euler cycle?'), X.examEuler, { concepts: ['csmath.euler-path', 'csmath.handshake-lemma'] }), { weight: 15 });

const PROOF = [
  proofTask(E('proof-edges'), TREE_EDGES.steps, bi('У дерева n − 1 ребро', 'A tree has n − 1 edges'), bi('В редакторе «У дерева n − 1 ребро» докажите шагами индукцией по n, что у любого дерева с n вершинами n − 1 ребро.', 'In the editor “A tree has n − 1 edges” prove in steps by induction on n that every tree with n vertices has n − 1 edges.'), { weight: 25, critical: true, pool: 'tree', concepts: ['csmath.tree', 'csmath.induction'] }),
  proofTask(E('proof-leaves'), TREE_LEAVES.steps, bi('У дерева хотя бы два листа', 'A tree has at least two leaves'), bi('В редакторе «У дерева хотя бы два листа» докажите шагами, что у дерева, где хотя бы две вершины, есть хотя бы два листа.', 'In the editor “A tree has at least two leaves” prove in steps that a tree with at least two vertices has at least two leaves.'), { weight: 25, critical: true, pool: 'tree', concepts: ['csmath.tree', 'csmath.path'] }),
];

const BEYOND = proofTask(E('beyond'), TOURNAMENT.blocks, bi('Путь через весь турнир', 'A path through the whole tournament'), bi('В уроках такого не было. В турнире каждые две команды сыграли между собой один раз без ничьих, и стрелка идёт от победителя к проигравшему. В редакторе «Путь через весь турнир» соберите из блоков доказательство того, что команды можно выстроить в ряд так, что каждая обыграла следующую.', 'There was nothing like this in the lessons. In a tournament every two teams played once with no draws, and an arrow goes from the winner to the loser. In the editor “A path through the whole tournament” assemble from blocks the proof that the teams can be lined up so that each beat the next.'), { weight: 20, beyond: true, concepts: ['csmath.digraph', 'csmath.hamilton-path', 'csmath.induction'] });

const WORKS = [...PROOF, BEYOND];

export const M10_EXAM: Exam = {
  id: 'csmath.exam.m10',
  block: 'csmath',
  title: bi('Экзамен модуля «Графы»', 'Exam of the module «Graphs»'),
  intro: bi(
    'В экзамене пять заданий. Два из них критические, и без них экзамен не засчитывается даже при высоком балле: порядок по стрелкам в новом графе и доказательство о деревьях шагами. Остальные задания — вес минимального остовного дерева, число рёбер, которые дают эйлеров цикл, и задание за пределами уроков: доказательство о турнирах из блоков. Доказательства решаются во вкладке экзамена. Справочник курса открыт всё время экзамена.',
    'The exam has five tasks. Two of them are critical, and without them the exam does not count even with a high score: an order by the arrows in a new graph and a proof about trees in steps. The other tasks are the weight of a minimum spanning tree, the number of edges that give an Euler cycle and a task beyond the lessons: a proof about tournaments from blocks. The proofs are solved in the exam tab. The course handbook is open for the whole exam.',
  ),
  minutes: 50,
  pass: 0.7,
  allowedDocs: [HANDBOOK],
  inTab: examTab(WORKS),
  tasks: [TOPO, ...PROOF.map((w) => w.task), MST, EULER, BEYOND.task],
  explain: [
    {
      id: E('explain-cycle'),
      prompt: bi('Почему у ориентированного графа с циклом нет топологического порядка?', 'Why does a directed graph with a cycle have no topological order?'),
      keyPoints: [
        bi('В топологическом порядке каждая стрелка идёт слева направо.', 'In a topological order every arrow points left to right.'),
        bi('Возьмём вершину цикла, которая стоит в ряду левее всех остальных вершин цикла.', 'Take the vertex of the cycle that stands left of all other vertices of the cycle.'),
        bi('В неё входит стрелка от предыдущей вершины цикла, а та стоит правее, поэтому эта стрелка идёт справа налево.', 'An arrow enters it from the previous vertex of the cycle, which stands to its right, so that arrow points right to left.'),
      ],
    },
    {
      id: E('explain-greedy'),
      prompt: bi('Почему алгоритм Краскала может пропустить дешёвое ребро и всё равно построить минимальное остовное дерево?', 'Why may Kruskal’s algorithm skip a cheap edge and still build a minimum spanning tree?'),
      keyPoints: [
        bi('Ребро пропускают, только если его концы уже соединены взятыми рёбрами, то есть оно замкнуло бы цикл.', 'An edge is skipped only if its ends are already joined by taken edges, that is, it would close a cycle.'),
        bi('Такое ребро ничего не добавляет к связности, а дерево с циклом перестало бы быть деревом.', 'Such an edge adds nothing to connectivity, and a tree with a cycle would no longer be a tree.'),
        bi('Каждое взятое ребро — самое дешёвое между компонентой одного из концов и остальными вершинами, и по лемме о разрезе оно входит в некоторое минимальное дерево.', 'Each taken edge is the cheapest between the component of one of its ends and the other vertices, and by the cut lemma it lies in some minimum tree.'),
      ],
    },
  ],
};

export const M10_EXAMS: Exam[] = [M10_EXAM];

/** The course goal (plan §9) of every exam task: 7 — graphs, 2 — proofs. */
export const M10_EXAM_GOALS: Record<string, number> = {
  [E('topo')]: 7,
  [E('proof-edges')]: 2,
  [E('proof-leaves')]: 2,
  [E('mst')]: 7,
  [E('euler')]: 7,
  [E('beyond')]: 7,
};

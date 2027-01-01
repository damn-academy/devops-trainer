// The exam of part 3 «Счёт и связи» (modules 8–10, plan §7). Each
// task joins skills of several modules. Critical: closed walks in a complete
// graph counted through a recurrence (25) and the ways to split players into
// pairs (20). Then the comparisons of merge sort on the edges of a complete
// graph before Kruskal's algorithm (15), a proof in steps from a pool of two
// (20), the cables of a cube network (10) and the beyond task, the spanning
// trees of a complete graph through the Prüfer code (10).

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import { HANDBOOK } from '../handbook';
import { examTab, math, mathTask, proofTask } from '../shared';
import { FIB_SUM } from '../m09/proofs';
import { HANDSHAKE } from '../m10/proofs';
import * as X from './problems/part3';

const E = (x: string) => `csmath.exam.part3.${x}`;

const WALKS = mathTask(E('walks'), math(E('walks-q'), bi('Пакет пересылают между {m} узлами сети, и каждые два узла соединены каналом, то есть сеть — полный граф на {m} вершинах. На каждом шаге пакет уходит из текущего узла в любой другой. Сколько разных маршрутов длиной {kRu} начинаются в узле A и заканчиваются снова в A? Подсказка: маршрут возвращается в A на последнем шаге, только если на предпоследнем шаге он был в любом узле, кроме A; из этого получается рекуррентное соотношение.', 'A packet is forwarded between {m} nodes of a network, and every two nodes are joined by a link, so the network is the complete graph on {m} vertices. At every step the packet leaves its current node for any other node. How many different walks of {kEn} start at node A and end at A again? Hint: a walk returns to A at the last step only if at the step before it was at any node except A; this gives a recurrence.'), X.walks, { concepts: ['csmath.recurrence', 'csmath.path', 'csmath.adjacency-matrix'] }), { weight: 25, critical: true });

const PAIRS = mathTask(E('pairs'), math(E('pairs-q'), bi('На шахматный турнир пришли {N} игроков, и для первого тура их нужно разбить на пары. Сколько существует разных разбиений? Порядок пар и порядок игроков внутри пары не важны. На языке графов это число паросочетаний полного графа на {N} вершинах, в которые входят все вершины.', '{N} players came to a chess tournament, and for the first round they must be split into pairs. How many different splits are there? The order of the pairs and the order of the players within a pair do not matter. In the language of graphs this is the number of matchings of the complete graph on {N} vertices that cover all vertices.'), X.pairs, { concepts: ['csmath.product-rule', 'csmath.permutation', 'csmath.matching'] }), { weight: 20, critical: true });

const KRUSKAL = mathTask(E('kruskal-sort'), math(E('kruskal-sort-q'), bi('Алгоритм Краскала ищет минимальное остовное дерево полного графа на {n} вершинах и первым делом сортирует все рёбра графа по весу сортировкой слиянием. Сколько сравнений сделает эта сортировка в худшем случае?', 'Kruskal’s algorithm looks for a minimum spanning tree of the complete graph on {n} vertices and first sorts all edges of the graph by weight with merge sort. How many comparisons does this sort make in the worst case?'), X.kruskalSort, { concepts: ['csmath.combination', 'csmath.divide-and-conquer-recurrence', 'csmath.mst'] }), { weight: 15 });

const PROOF = [
  proofTask(E('proof-handshake'), HANDSHAKE.steps, bi('Лемма о рукопожатиях', 'The handshake lemma'), bi('В редакторе «Лемма о рукопожатиях» докажите, что в любом графе сумма степеней вершин равна удвоенному числу рёбер и поэтому вершин нечётной степени чётное число. Это доказательство считает одни и те же пары двумя способами, как комбинаторные доказательства. Запишите его шагами; у каждого шага выберите обоснование и шаги, на которые он опирается.', 'In the editor “The handshake lemma”, prove that in every graph the sum of the degrees equals twice the number of edges, and so the number of vertices of odd degree is even. This proof counts the same pairs in two ways, like combinatorial proofs. Write it in steps; for every step choose the justification and the steps it rests on.'), { weight: 20, pool: 'proof', concepts: ['csmath.handshake-lemma', 'csmath.combinatorial-proof'] }),
  proofTask(E('proof-fib'), FIB_SUM.steps, bi('Сумма чисел Фибоначчи', 'The sum of Fibonacci numbers'), bi('В редакторе «Сумма чисел Фибоначчи» докажите по индукции, что F₁ + F₂ + … + Fₙ = Fₙ₊₂ − 1. Числа Фибоначчи считают, например, замощения дорожки плитками длины 1 и 2. Запишите доказательство шагами; у каждого шага выберите обоснование и шаги, на которые он опирается.', 'In the editor “The sum of Fibonacci numbers”, prove by induction that F₁ + F₂ + … + Fₙ = Fₙ₊₂ − 1. Fibonacci numbers count, for example, the tilings of a path with tiles of length 1 and 2. Write the proof in steps; for every step choose the justification and the steps it rests on.'), { weight: 20, pool: 'proof', concepts: ['csmath.recurrence', 'csmath.induction'] }),
];

const CUBE = mathTask(E('cube'), math(E('cube-q'), bi('В кластере {N} серверов, и адреса серверов — все строки длиной {kRu}. Два сервера соединены кабелем, если их адреса отличаются ровно в одном бите. Сколько кабелей в кластере?', 'A cluster has {N} servers, and the server addresses are all strings of {kEn}. Two servers are joined by a cable if their addresses differ in exactly one bit. How many cables does the cluster have?'), X.cube, { concepts: ['csmath.product-rule', 'csmath.degree', 'csmath.handshake-lemma'] }), { weight: 10 });

const BEYOND = mathTask(E('beyond'), math(E('beyond-q'), bi('В уроках такого не было. Вершины полного графа пронумерованы числами от 1 до {n}. Сколько у него разных остовных деревьев? Два дерева разные, если у них разные наборы рёбер. Подсказка: каждому такому дереву взаимно однозначно соответствует последовательность из {n2} номеров вершин, в которой номера могут повторяться (её называют кодом Прюфера), поэтому достаточно посчитать такие последовательности.', 'The lessons had no such task. The vertices of a complete graph are numbered from 1 to {n}. How many different spanning trees does it have? Two trees are different if their sets of edges differ. Hint: every such tree corresponds one to one to a sequence of {n2} vertex numbers in which numbers may repeat (it is called the Prüfer code), so it is enough to count such sequences.'), X.cayley, { concepts: ['csmath.spanning-tree', 'csmath.bijective-proof', 'csmath.product-rule'] }), { weight: 10, beyond: true });

export const PART3_EXAM: Exam = {
  id: 'csmath.exam.part3',
  block: 'csmath',
  title: bi('Экзамен части 3. Счёт и связи', 'Part 3 exam. Counting and connections'),
  intro: bi(
    'Экзамен проверяет часть 3 целиком, модули 8–10, и каждое задание соединяет навыки нескольких модулей. Два задания критические, и без них экзамен не засчитывается даже при высоком балле: число замкнутых маршрутов в полном графе, которое находят через рекуррентное соотношение, и число способов разбить игроков на пары. Остальные задания — сортировка рёбер перед алгоритмом Краскала, доказательство шагами, кабели кластера и задание, которого не было в уроках. Считать удобно в Python, справочник курса открыт.',
    'The exam checks part 3 as a whole, modules 8–10, and every task joins skills of several modules. Two tasks are critical, and without them the exam does not count even with a high score: the number of closed walks in a complete graph, found through a recurrence, and the number of ways to split players into pairs. The other tasks are sorting the edges before Kruskal’s algorithm, a proof in steps, the cables of a cluster and a task the lessons did not have. It is convenient to compute in Python, and the course handbook is open.',
  ),
  minutes: 75,
  pass: 0.7,
  allowedDocs: [HANDBOOK],
  inTab: examTab(PROOF),
  tasks: [WALKS, PAIRS, KRUSKAL, ...PROOF.map((w) => w.task), CUBE, BEYOND],
  explain: [
    {
      id: E('explain-kruskal'),
      prompt: bi('Оцените время работы алгоритма Краскала на полном графе с n вершинами: сколько в нём рёбер, сколько стоит их сортировка и какая часть работы главная.', 'Estimate the running time of Kruskal’s algorithm on the complete graph with n vertices: how many edges it has, what sorting them costs and which part of the work dominates.'),
      keyPoints: [
        bi('В полном графе C(n, 2) = n(n − 1)/2 рёбер, то есть Θ(n²).', 'A complete graph has C(n, 2) = n(n − 1)/2 edges, that is Θ(n²).'),
        bi('Сортировка слиянием E рёбер делает Θ(E log E) сравнений, а log E меньше log(n²) = 2 log n, поэтому log E = Θ(log n).', 'Merge sort of E edges makes Θ(E log E) comparisons, and log E is less than log(n²) = 2 log n, so log E = Θ(log n).'),
        bi('Поэтому сортировка стоит Θ(n² log n) и занимает главную часть работы; проверка циклов при добавлении рёбер обходится дешевле.', 'So the sort costs Θ(n² log n) and takes the main part of the work; checking for cycles while adding edges is cheaper.'),
      ],
    },
  ],
};

export const PART3_GOALS: Record<string, number> = {
  [E('walks')]: 5,
  [E('pairs')]: 5,
  [E('kruskal-sort')]: 5,
  [E('proof-handshake')]: 2,
  [E('proof-fib')]: 2,
  [E('cube')]: 4,
  [E('beyond')]: 4,
};

export const PART3_EXAMS: Exam[] = [PART3_EXAM];

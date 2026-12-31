// Module 15, lesson 1 «Сетка под 45°». The circle packing of module 14 gives
// the best base, but its reference points are awkward to find on real paper.
// Box pleating trades a little paper for a grid: every crease on grid lines
// and 45° diagonals, flaps as squares, the Chebyshev distance instead of the
// Euclidean one. Living model: fold.design in mode grid on the lizard tree.

import type { Lesson, QuizItem } from '../../../core/types';
import { bi, design, mcq, note, options, quiz, src, text } from '../m14/kit';
import { M15_SOURCES as S } from './sources';

export const BP_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m15-chebyshev',
    bi(
      'На сетке два листовых узла ящерицы стоят в клетках (2, 2) и (10, 5), а путь между ними по дереву равен 6 единицам. При каком наибольшем масштабе m их квадраты ещё не перекрываются, если клетка сетки — единица?',
      'On the grid, two leaf nodes of the lizard sit at cells (2, 2) and (10, 5), and the path between them along the tree is 6 units. What is the largest scale m at which their squares still do not overlap, if a grid cell is one unit?',
    ),
    options(
      [bi('m = 8/6 ≈ 1,33', 'm = 8/6 ≈ 1.33'), bi('В box pleating расстояние меряют наибольшей из разностей по осям: max(8, 3) = 8, и условие 8 ≥ 6·m даёт m ≤ 4/3.', 'Box pleating measures distance by the larger of the differences along the axes: max(8, 3) = 8, and the condition 8 ≥ 6·m gives m ≤ 4/3.')],
      [bi('m = √73/6 ≈ 1,42', 'm = √73/6 ≈ 1.42'), bi('Так считали бы для кругов, по обычному расстоянию. Квадраты касаются раньше кругов, потому что в box pleating расстояние — наибольшая из разностей по осям.', 'That is the calculation for circles, with the ordinary distance. Squares touch before circles do, because in box pleating the distance is the larger of the axis differences.')],
      [bi('m = 11/6 ≈ 1,83', 'm = 11/6 ≈ 1.83'), bi('Сумма разностей 8 + 3 — это расстояние «по кварталам», и с ним квадраты наложились бы друг на друга.', 'The sum of differences 8 + 3 is the “city block” distance, and with it the squares would overlap.')],
    ),
    ['origami.box-pleating'],
  ),
];

export const boxPleatingLesson: Lesson = {
  id: 'origami.box-pleating',
  block: 'origami',
  title: bi('Сетка под 45°', 'A grid at 45°'),
  summary: bi(
    'Box pleating проектирует модель на квадратной сетке: все сгибы идут по линиям сетки и диагоналям клеток, клапан длины L занимает квадрат с полустороной L, а опорные точки находятся делением стороны на равные части. Бумаги уходит чуть больше, чем при упаковке кругов, зато схема сгибов регулярная, и её легко сложить.',
    'Box pleating designs a model on a square grid: every crease runs along grid lines and cell diagonals, a flap of length L takes a square of half-side L, and reference points are found by dividing the edge into equal parts. It uses a little more paper than circle packing, but the crease pattern is regular and easy to fold.',
  ),
  introduces: ['origami.box-pleating'],
  uses: ['origami.tree', 'origami.circle-packing', 'origami.scale-of-base', 'origami.flap', 'origami.crease-pattern'],
  tier: 'core',
  minutes: 30,
  sources: src([S.ods2, S.creasePatterns, S.bpStudioApp]),
  sections: [
    text(
      'hook',
      'В прошлом модуле вы упаковали круги для ящерицы и получили [[origami.crease-pattern|схему сгибов]], или развёртку, в которой лапы выходят идеально. Потом вы взяли настоящий квадрат и поняли, что одна из опорных точек лежит на расстоянии 0,3827 стороны от угла, другая — на 0,2071, и ни одна не находится простым сгибом пополам. Можно часами искать эти точки последовательностями сгибов, а можно с самого начала проектировать так, чтобы все точки оказались на делениях стороны на 8, 16 или 32 части. Второй путь и называется box pleating.',
      'In the previous module you packed circles for the lizard and got a [[origami.crease-pattern|crease pattern]] in which the legs come out perfectly. Then you took a real square and found that one reference point lies 0.3827 of the side from the corner, another 0.2071, and neither can be found by folding in half. You can spend hours finding such points with sequences of folds, or you can design from the start so that every point falls on a division of the edge into 8, 16 or 32 parts. The second way is called box pleating.',
      'hook',
    ),
    text(
      'idea',
      'В [[origami.box-pleating|box pleating]] лист заранее делят сгибами на квадратную сетку, например 16 × 16 клеток, и разрешают сгибам идти только по линиям этой сетки и по диагоналям её клеток, то есть под углами 0°, 45° и 90°. Из этого запрета следует всё остальное. [[origami.flap|Клапан]], который в упаковке кругов занимал круг радиуса L, здесь занимает квадрат с полустороной L. Причина в том, как клапан складывается: точки бумаги, которые после складывания окажутся на одинаковом расстоянии от кончика клапана, лежат на линиях, параллельных оси базы, а в сеточном проекте такие линии могут идти только по сетке. Вместо концентрических окружностей вокруг кончика получаются концентрические квадраты, и внешний из них, со стороной 2L, отмечает всю бумагу клапана.\n\nПоэтому и условие неперекрытия меняется. Для кругов два листовых узла должны стоять друг от друга не ближе, чем m, умноженное на длину пути между ними по дереву. Для квадратов расстояние меряют наибольшей из разностей по осям: если узлы отстоят на 8 клеток по горизонтали и на 3 по вертикали, расстояние между ними равно 8. Математики называют такую меру расстоянием Чебышёва, и именно её сравнивают с m·d.',
      'In [[origami.box-pleating|box pleating]] the sheet is first divided by creases into a square grid, for example 16 × 16 cells, and creases may run only along the grid lines and along the diagonals of its cells, that is at 0°, 45° and 90°. Everything else follows from that restriction. A [[origami.flap|flap]] that took a circle of radius L in circle packing takes here a square of half-side L. The reason lies in how the flap folds: the points of the paper that end up at the same distance from the tip of the flap lie on lines parallel to the axis of the base, and in a grid design such lines can run only along the grid. Instead of concentric circles around the tip you get concentric squares, and the outermost of them, with side 2L, marks all the paper of the flap.\n\nSo the non-overlap condition changes too. For circles, two leaf nodes must stand no closer than m times the length of the path between them along the tree. For squares the distance is measured by the larger of the differences along the axes: if the nodes are 8 cells apart horizontally and 3 vertically, the distance between them is 8. Mathematicians call this measure the Chebyshev distance, and it is what is compared with m·d.',
    ),
    text(
      'price',
      'Квадрат больше вписанного в него круга, поэтому сеточный проект почти всегда даёт базу чуть меньшего масштаба, чем лучшая упаковка кругов для того же дерева. Взамен вы получаете три выгоды. Опорные точки находятся делением стороны пополам несколько раз, без вычислений. Схема сгибов состоит из повторяющихся кусков, которые складываются одинаково, поэтому её можно сложить целиком, не держа в голове геометрию. Наконец, клапаны выходят ровными полосами, которые легко сузить и разделить на пальцы.',
      'A square is larger than the circle inscribed in it, so a grid design almost always gives a base of slightly smaller scale than the best circle packing of the same tree. In return you get three advantages. Reference points are found by halving the edge several times, without calculation. The crease pattern consists of repeating pieces that fold the same way, so it can be folded as a whole without keeping the geometry in your head. Finally, the flaps come out as straight strips that are easy to narrow and to split into toes.',
    ),
    text(
      'history',
      'Складывать по сетке под 45° начали задолго до компьютерных программ. Английский мастер Нил Элайас в 1960-е и 1970-е годы записывал свои фигуры в виде схем сгибов, и многие из них построены на квадратной сетке; его соотечественник Макс Халм развил этот подход в сложных сеточных моделях. Роберт Ланг в книге «Origami Design Secrets» соединил сетку с теорией дерева из прошлого модуля и показал, как строить сеточную базу для любого дерева, а во втором издании книги 2011 года добавил главы о сложных приёмах box pleating.',
      'Folding on a 45° grid began long before computer programs. The English folder Neal Elias recorded his figures as crease patterns in the 1960s and 1970s, and many of them are built on a square grid; his compatriot Max Hulme developed the approach in complex grid models. Robert Lang, in his book “Origami Design Secrets”, joined the grid with the tree theory of the previous module and showed how to build a grid base for any tree, and in the second edition of 2011 he added chapters on advanced box-pleating techniques.',
    ),
    ...design(
      'look-grid',
      { mode: 'grid', preset: 'lizard', grid: 16 },
      bi(
        'Ниже та же ящерица, что в прошлом модуле, но на сетке 16 × 16. Каждый клапан нарисован квадратом, а не кругом. Перетащите листовые узлы и посмотрите, когда квадраты начинают перекрываться и как меняется масштаб базы. Затем сравните его с масштабом, который вы получили для кругов.',
        'Below is the same lizard as in the previous module, but on a 16 × 16 grid. Every flap is drawn as a square rather than a circle. Drag the leaf nodes and watch when the squares begin to overlap and how the scale of the base changes. Then compare it with the scale you got for circles.',
      ),
      bi(
        'Узлы перетаскиваются мышью или пальцем и прилипают к пересечениям сетки. Красная заливка показывает пару квадратов, которые наложились. Справа выводится масштаб базы m и длина каждого клапана в долях стороны листа. Кнопка «Подобрать» расставляет узлы сама, чтобы масштаб получился наибольшим.',
        'Drag the nodes with the mouse or a finger; they snap to grid intersections. A red fill marks a pair of squares that overlap. The panel on the right shows the scale of the base m and the length of every flap as a fraction of the sheet side. The “Fit” button places the nodes itself to get the largest scale.',
      ),
    ),
    text(
      'after-look',
      'Вы, скорее всего, заметили, что лапы выгоднее всего ставить в углы и на края листа: квадрат у края наполовину выходит за бумагу, и эта половина ничего не стоит. Подробно о том, почему так получается и как устроены клапаны на сетке, говорит урок «Клапаны-полосы и уголки». А сначала мы посмотрим на соседку сетки 45°, систему углов 22,5°, к которой принадлежит журавль.',
      'You have probably noticed that legs are cheapest in the corners and on the edges of the sheet: a square at the edge half sticks out beyond the paper, and that half costs nothing. Why this happens and how flaps on a grid are built is the subject of the lesson «Strip flaps and corners». First, though, we look at the neighbour of the 45° grid, the system of 22.5° angles to which the crane belongs.',
    ),
    quiz('quiz', 'origami.q.m15-chebyshev'),
    note(
      'summary',
      'В box pleating сгибы идут только по сетке и диагоналям её клеток. Клапан длины L занимает квадрат с полустороной L, а два листовых узла не перекрываются, пока наибольшая из разностей их координат не меньше m, умноженного на путь между ними по дереву. Бумаги уходит немного больше, чем при упаковке кругов, зато опорные точки находятся делением стороны, а узор складывается предсказуемо.',
      'In box pleating creases run only along the grid and the diagonals of its cells. A flap of length L takes a square of half-side L, and two leaf nodes do not overlap as long as the larger difference of their coordinates is at least m times the path between them along the tree. It uses a little more paper than circle packing, but reference points are found by dividing the edge, and the pattern folds predictably.',
    ),
  ],
};

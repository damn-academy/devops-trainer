// The lizard of module 14: a base designed by the tree method. Six flaps
// (head, two front legs, two hind legs, a long tail) on a star tree; the
// four triangles of the packing fold as rabbit-ear molecules.

import { bi } from '../../../../core/i18n';
import { L, P } from '../../../../engine/fold/refs';
import { foldUnfold } from '../../../../engine/fold/ops';
import type { ModelDef } from '../../../../engine/fold/types';
import { assigned, collapseDesign, pre } from './kit';
import { lizardLayout, lizardPattern } from './patterns';

const { x } = lizardLayout();

export const LIZARD_CODE = 'MMMVVMMMVMMVVVMVVVVMMVMMMVMVVV';

export const designLizard: ModelDef = {
  id: 'origami.model.design-lizard',
  title: bi('Ящерица курса', 'The course lizard'),
  blurb: bi(
    'База с шестью клапанами, спроектированная методом дерева: голова, четыре лапы и длинный хвост из одного квадрата без разрезов.',
    'A six-flap base designed by the tree method: a head, four legs and a long tail from one uncut square.',
  ),
  origin: {
    kind: 'course',
    note: bi('Спроектирована в курсе damn.academy методом дерева.', 'Designed in the damn.academy course by the tree method.'),
    sources: ['lang-ods', 'treemaker'],
  },
  designNote: bi(
    `Дерево — звезда из шести рёбер: голова 0,137, передние лапы 0,332, задние 0,199 и хвост 0,801 стороны листа. Голова стоит в левом нижнем углу, хвост в правом верхнем, задние лапы в двух других углах, передние на краях рядом с головой, в ${(x * 100).toFixed(1).replace('.', ',')}% стороны от угла. Все стороны четырёх треугольников упаковки — активные пути, поэтому каждый треугольник складывается заячьим ухом, а линии шарниров соседних треугольников продолжают друг друга.`,
    `The tree is a star of six edges: head 0.137, front legs 0.332, hind legs 0.199 and tail 0.801 of the side of the sheet. The head stands in the bottom-left corner, the tail in the top-right one, the hind legs in the other two corners and the front legs on the edges next to the head, ${(x * 100).toFixed(1)}% of the side from the corner. Every side of the four triangles of the packing is an active path, so each triangle folds as a rabbit-ear molecule and the hinge lines of neighbouring triangles continue each other.`,
  ),
  catalog: {
    category: 'design',
    tags: ['lizard', 'reptile', 'tree-method', 'base'],
    occasions: ['children'],
    sheets: 1,
    techniques: ['origami.circle-packing', 'origami.active-path', 'origami.molecule', 'origami.uniaxial-base'],
    hidden: true,
  },
  paper: { shape: 'square', sizeCm: [20, 35], front: 'paper.crimson', back: 'paper.white', kinds: ['kami', 'washi'] },
  difficulty: 4,
  minutes: 40,
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br') })],
      say: bi(
        'Положите квадрат белой стороной вверх. Сложите его пополам по диагонали, совместив правый нижний угол с левым верхним, и разверните. Эта диагональ пройдёт от головы к кончику хвоста.',
        'Lay the square white side up. Fold it in half along the diagonal, bringing the bottom-right corner onto the top-left one, and unfold. This diagonal will run from the head to the tip of the tail.',
      ),
      check: bi('Складка идёт точно из угла в угол.', 'The crease runs exactly from corner to corner.'),
    },
    {
      do: [pre([x, 0], [1, 1], [1, 0])],
      say: bi(
        'Отметьте на нижнем и на левом краях точку на 15/32 стороны от левого нижнего угла: это кончики передних лап. Сложите и разверните лист по линии от отметки на нижнем краю к правому верхнему углу.',
        'Mark a point on the bottom and on the left edge 15/32 of the side from the bottom-left corner: these are the tips of the front legs. Fold and unfold the sheet along the line from the mark on the bottom edge to the top-right corner.',
      ),
      check: bi('Складка начинается точно в отметке и приходит точно в угол.', 'The crease starts exactly at the mark and arrives exactly at the corner.'),
    },
    {
      do: [pre([0, x], [1, 1], [0, 1])],
      say: bi(
        'Повторите то же с другой стороны: складка от отметки на левом краю к правому верхнему углу.',
        'Repeat the same on the other side: a crease from the mark on the left edge to the top-right corner.',
      ),
      check: bi('Лист разделён на четыре треугольника, симметричных относительно диагонали.', 'The sheet is divided into four triangles, symmetric about the diagonal.'),
    },
    {
      do: [collapseDesign(assigned(lizardPattern(), LIZARD_CODE))],
      say: bi(
        'Наметьте складку, соединяющую обе отметки. В каждом треугольнике наметьте биссектрисы углов до их общей точки и перпендикуляры из неё к сторонам, затем сложите базу целиком по узору: каждый треугольник собирается заячьим ухом, и все шесть клапанов ложатся вдоль одной оси.',
        'Crease the line joining both marks. In each triangle crease the angle bisectors up to their common point and the perpendiculars from it to the sides, then collapse the base along the whole pattern: each triangle gathers as a rabbit ear, and all six flaps lie along one axis.',
      ),
      check: bi('Самый длинный клапан — хвост, самый короткий — голова; передние лапы длиннее задних.', 'The longest flap is the tail, the shortest the head; the front legs are longer than the hind ones.'),
    },
  ],
  final: { view: { yaw: 20, pitch: 30 } },
  // The outline is the triangle below. The kernel's outline also reports a
  // zero-area crack inside it, 0.02 from the edge, where two rabbit-ear flaps
  // meet (requests.md, P10 item 12), hence the tolerance.
  expect: { flat: { silhouette: [[0.1374, 0], [0.1374, 0.2453], [-0.6633, 0]], tol: 0.025 } },
};

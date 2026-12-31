// The sea turtle: nine flaps from the corners, the side middles and the
// centre. Long front flippers, head and tail from the side middles; short
// hind flippers from the bottom corners; the remaining three short flaps
// are folded under the shell.

import { bi } from '../../../../core/i18n';
import { L, P } from '../../../../engine/fold/refs';
import { foldUnfold } from '../../../../engine/fold/ops';
import type { ModelDef } from '../../../../engine/fold/types';
import { assigned, collapseDesign, pre } from './kit';
import { turtlePattern } from './patterns';

export const TURTLE_CODE = 'MVMMVMMVVMVMVVVMVMVMMVMMVMMMMVMMVVVVVVMVMVMMMVMVMMVVVVMVMVMVMVMM';

export const designSeaTurtle: ModelDef = {
  id: 'origami.model.design-sea-turtle',
  title: bi('Морская черепаха', 'Sea turtle'),
  blurb: bi(
    'Черепаха складывается из девяти клапанов, которые выходят из углов, середин сторон и центра листа. Из них получаются длинные передние ласты, голова, хвост и короткие задние ласты.',
    'A turtle folded from nine flaps that come from the corners, the side middles and the centre of the sheet. They become long front flippers, a head, a tail and short hind flippers.',
  ),
  origin: {
    kind: 'course',
    note: bi('Спроектирована в курсе damn.academy методом дерева.', 'Designed in the damn.academy course by the tree method.'),
    sources: ['lang-ods'],
  },
  designNote: bi(
    'Дерево черепахи представляет собой звезду из девяти рёбер. Клапаны из середин сторон длиной √2/4 ≈ 0,354 становятся передними ластами, головой и хвостом. Из пяти клапанов длиной ½ − √2/4 ≈ 0,146, которые выходят из углов и из центра, два становятся задними ластами, а три лишних клапана прячутся под панцирь. Каждый из восьми треугольников упаковки складывается «заячьим ухом».',
    'The turtle’s tree is a star of nine edges. The flaps from the side middles, √2/4 ≈ 0.354 long, become the front flippers, the head and the tail. Of the five flaps from the corners and the centre, ½ − √2/4 ≈ 0.146 long, two become the hind flippers and the other three hide under the shell. Each of the eight triangles of the packing folds as a rabbit ear.',
  ),
  catalog: {
    category: 'design',
    tags: ['turtle', 'sea', 'reptile', 'tree-method', 'base'],
    occasions: ['children'],
    sheets: 1,
    techniques: ['origami.circle-packing', 'origami.active-path', 'origami.molecule', 'origami.uniaxial-base'],
    hidden: true,
  },
  paper: { shape: 'square', sizeCm: [20, 35], front: 'paper.crimson', back: 'paper.white', kinds: ['kami', 'washi'] },
  difficulty: 4,
  minutes: 45,
  steps: [
    {
      do: [foldUnfold({ line: L.through(P.mid('left'), P.mid('right')), moving: P.corner('bl') })],
      say: bi('Положите квадрат белой стороной вверх, сложите пополам снизу вверх и разверните.', 'Lay the square white side up, fold it in half bottom to top and unfold.'),
      check: bi('Линия сгиба соединяет середины левого и правого краёв.', 'The crease joins the middles of the left and right edges.'),
    },
    {
      do: [foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('bl') })],
      say: bi('Сложите лист пополам слева направо и разверните.', 'Fold the sheet in half left to right and unfold.'),
      check: bi('Две линии сгиба делят лист на четыре равных квадрата.', 'The two creases divide the sheet into four equal squares.'),
    },
    {
      do: [pre([0.5, 0], [0, 0.5], [0, 0]), pre([0.5, 0], [1, 0.5], [1, 0]), pre([0.5, 1], [1, 0.5], [1, 1]), pre([0.5, 1], [0, 0.5], [0, 1])],
      say: bi(
        'Согните каждый угол к центру листа и разверните. Четыре новых сгиба образуют ромб, вершины которого лежат на серединах сторон.',
        'Fold each corner to the centre of the sheet and unfold. The four new creases form a diamond whose corners lie at the middles of the sides.',
      ),
      check: bi('Ромб касается каждой стороны в её середине.', 'The diamond touches each side at its middle.'),
    },
    {
      do: [collapseDesign(assigned(turtlePattern(), TURTLE_CODE))],
      say: bi(
        'В каждом из восьми треугольников наметьте биссектрисы углов до их общей точки и перпендикуляры из неё к сторонам, затем сложите базовую форму по всем намеченным сгибам. Четыре длинных клапана выходят из середин сторон, а пять коротких выходят из углов и центра.',
        'In each of the eight triangles crease the angle bisectors up to their common point and the perpendiculars from it to the sides, then collapse the base along all the creases. Four long flaps come from the side middles, and five short ones come from the corners and the centre.',
      ),
      check: bi('Длинные клапаны примерно в два с половиной раза длиннее коротких.', 'The long flaps are about two and a half times longer than the short ones.'),
    },
  ],
  final: { view: { yaw: 20, pitch: 30 } },
  expect: { flat: { silhouette: [[0.1464, 0], [0.1464, 0.1464], [-0.2071, 0]], tol: 0.01 } },
};

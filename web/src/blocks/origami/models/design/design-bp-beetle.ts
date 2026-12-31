// The box-pleated beetle of module 15: nine equal flaps on a 4 × 4 grid.

import { bi } from '../../../../core/i18n';
import { L, P } from '../../../../engine/fold/refs';
import { foldUnfold } from '../../../../engine/fold/ops';
import type { ModelDef } from '../../../../engine/fold/types';
import { assigned, collapseDesign, pre } from './kit';
import { bpBeetlePattern } from './patterns';

export const BP_BEETLE_CODE = 'VMVVMVMMVVVMVMVVVVVVVMMVMMVVMVMVVMMVMMMM';

export const designBpBeetle: ModelDef = {
  id: 'origami.model.design-bp-beetle',
  title: bi('Сеточный жук', 'Box-pleated beetle'),
  blurb: bi(
    'Жук складывается из девяти клапанов одной длины, размеченных по сетке 4 × 4, и из этих клапанов получаются шесть лап, голова, брюшко и надкрылья.',
    'A beetle folded from nine flaps of equal length laid out on a 4 × 4 grid; the flaps become six legs, a head, an abdomen and wing cases.',
  ),
  origin: {
    kind: 'course',
    note: bi('Спроектирован в курсе damn.academy методом box pleating.', 'Designed in the damn.academy course by box pleating.'),
    sources: ['lang-ods', 'box-pleating-studio'],
  },
  designNote: bi(
    'В метрике квадратов каждому клапану отведён квадрат вокруг его кончика: клапанам в углах достаются четверти таких квадратов, клапанам на серединах сторон половины, а центральному клапану целый квадрат, и сторона каждого квадрата равна половине листа. Передние лапы стоят в верхних углах, средние на серединах боковых краёв, задние в нижних углах, голова в середине верхнего края, брюшко в середине нижнего, а центральный клапан ложится на спину надкрыльями. Линии сгиба идут по сетке 4 × 4 и по диагоналям под 45°.',
    'Every flap is a square around its tip in the square metric: quarter squares in the corners, halves at the side middles and a whole square in the centre, each with a side of half the sheet. The front legs stand in the top corners, the middle legs at the middles of the side edges, the hind legs in the bottom corners, the head at the middle of the top edge and the abdomen at the middle of the bottom one, while the centre flap lies on the back as wing cases. The creases follow the 4 × 4 grid and the 45° diagonals.',
  ),
  catalog: {
    category: 'design',
    tags: ['beetle', 'insect', 'box-pleating', 'base'],
    occasions: ['children'],
    sheets: 1,
    techniques: ['origami.box-pleating', 'origami.uniaxial-base'],
    hidden: true,
  },
  paper: { shape: 'square', sizeCm: [20, 35], front: 'paper.crimson', back: 'paper.white', kinds: ['kami'] },
  difficulty: 4,
  minutes: 40,
  steps: [
    {
      do: [foldUnfold({ line: L.through(P.mid('left'), P.mid('right')), moving: P.corner('bl') }), foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('bl') })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам снизу вверх и разверните, затем слева направо и разверните.', 'Lay the square white side up. Fold it in half bottom to top and unfold, then left to right and unfold.'),
      check: bi('Лист разделён на четыре равных квадрата.', 'The sheet is divided into four equal squares.'),
    },
    {
      do: [pre([0, 0.25], [1, 0.25], [0, 0]), pre([0, 0.75], [1, 0.75], [0, 1]), pre([0.25, 0], [0.25, 1], [0, 0]), pre([0.75, 0], [0.75, 1], [1, 0])],
      say: bi(
        'Сложите каждый край листа к параллельной ему средней линии сгиба и разверните. Линии сгиба разделят лист на сетку 4 × 4.',
        'Fold each edge of the sheet to the midline parallel to it and unfold. The creases divide the sheet into a 4 × 4 grid.',
      ),
      check: bi('Линии сгиба делят лист на шестнадцать одинаковых клеток.', 'All sixteen cells are the same size.'),
    },
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br') }), foldUnfold({ line: L.diag('b'), moving: P.corner('bl') }), pre([0.5, 0], [0, 0.5], [0, 0]), pre([0.5, 0], [1, 0.5], [1, 0]), pre([0.5, 1], [1, 0.5], [1, 1]), pre([0.5, 1], [0, 0.5], [0, 1])],
      say: bi(
        'Наметьте обе диагонали: сложите лист по каждой из них и разверните. Затем согните каждый угол к центру листа и разверните. Все новые линии сгиба проходят через узлы сетки.',
        'Precrease both diagonals, then fold each corner to the centre of the sheet and unfold. All the new creases pass through the grid points.',
      ),
      check: bi('Четыре сгиба от углов образуют ромб, вершины которого лежат на серединах сторон листа.', 'The four creases from the corners form a diamond whose corners lie at the middles of the sides.'),
    },
    {
      do: [collapseDesign(assigned(bpBeetlePattern(), BP_BEETLE_CODE))],
      say: bi(
        'Сложите базовую форму целиком по намеченным сгибам. Бумага каждого клапана собирается вокруг его кончика, и все девять клапанов ложатся вдоль одной оси.',
        'Collapse the whole base along the existing creases. The paper of each flap gathers around its tip, and all nine flaps lie along one axis.',
      ),
      check: bi('Все девять клапанов получились одной длины, в четверть стороны листа.', 'All nine flaps have the same length, a quarter of the side of the sheet.'),
    },
  ],
  final: { view: { yaw: 20, pitch: 30 } },
  expect: { flat: { silhouette: [[0, 0], [0.25, 0], [0.25, 0.25]], tol: 0.01 } },
};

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
    'Девять клапанов одной длины на сетке 4 × 4: шесть лап, голова, брюшко и надкрылья.',
    'Nine flaps of one length on a 4 × 4 grid: six legs, a head, an abdomen and wing cases.',
  ),
  origin: {
    kind: 'course',
    note: bi('Спроектирован в курсе damn.academy методом box pleating.', 'Designed in the damn.academy course by box pleating.'),
    sources: ['lang-ods-2011', 'bp-studio'],
  },
  designNote: bi(
    'Каждый клапан — квадрат вокруг своего кончика в метрике квадратов: четверти квадратов в углах, половины на серединах сторон и целый квадрат в центре, все со стороной в половину листа. Передние лапы стоят в верхних углах, средние на серединах боковых краёв, задние в нижних углах, голова в середине верхнего края, брюшко в середине нижнего, а центральный клапан ложится на спину надкрыльями. Складки идут по сетке 4 × 4 и по диагоналям под 45°.',
    'Every flap is a square around its tip in the square metric: quarter squares in the corners, halves at the side middles and a whole square in the centre, each with a side of half the sheet. The front legs stand in the top corners, the middle legs at the middles of the side edges, the hind legs in the bottom corners, the head at the middle of the top edge and the abdomen at the middle of the bottom one, while the centre flap lies on the back as wing cases. The creases follow the 4 × 4 grid and the 45° diagonals.',
  ),
  catalog: {
    category: 'design',
    tags: ['beetle', 'insect', 'box-pleating', 'base'],
    occasions: ['children'],
    sheets: 1,
    techniques: ['origami.box-pleating', 'origami.bp-flaps', 'origami.uniaxial-base'],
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
        'Подогните каждый край к средней линии и разверните. Получится сетка 4 × 4.',
        'Fold each edge to the midline and unfold. This gives a 4 × 4 grid.',
      ),
      check: bi('Все шестнадцать клеток одного размера.', 'All sixteen cells are the same size.'),
    },
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br') }), foldUnfold({ line: L.diag('b'), moving: P.corner('bl') }), pre([0.5, 0], [0, 0.5], [0, 0]), pre([0.5, 0], [1, 0.5], [1, 0]), pre([0.5, 1], [1, 0.5], [1, 1]), pre([0.5, 1], [0, 0.5], [0, 1])],
      say: bi(
        'Сложите и разверните обе диагонали, затем загните каждый угол к центру и разверните. Диагональные складки проходят через узлы сетки.',
        'Fold and unfold both diagonals, then fold each corner to the centre and unfold. The diagonal creases pass through the grid points.',
      ),
      check: bi('Ромб из складок касается сторон в их серединах.', 'The diamond of creases touches the sides at their middles.'),
    },
    {
      do: [collapseDesign(assigned(bpBeetlePattern(), BP_BEETLE_CODE))],
      say: bi(
        'Сложите базу целиком по уже намеченным складкам: каждый квадрат клапана собирается вокруг своего кончика, и девять клапанов ложатся вдоль одной оси.',
        'Collapse the whole base along the creases already in place: each flap square gathers around its tip, and the nine flaps lie along one axis.',
      ),
      check: bi('Все девять клапанов одной длины, в четверть стороны листа.', 'All nine flaps have the same length, a quarter of the side of the sheet.'),
    },
  ],
  final: { view: { yaw: 20, pitch: 30 } },
  expect: { flat: { silhouette: [[0, 0], [0.25, 0], [0.25, 0.25]], tol: 0.01 } },
};

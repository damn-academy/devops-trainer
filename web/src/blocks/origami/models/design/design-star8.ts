// The eight-pointed star base of module 14: eight equal flaps from the
// corners and the side middles at scale 0.25, folded by the universal
// molecule of the whole square.

import { bi } from '../../../../core/i18n';
import { L, P } from '../../../../engine/fold/refs';
import { foldUnfold } from '../../../../engine/fold/ops';
import type { ModelDef } from '../../../../engine/fold/types';
import { assigned, collapseDesign } from './kit';
import { star8Pattern } from './patterns';

export const STAR8_CODE = 'VVVVMMVVVVVMMMMMMVVVMVVMVMMVVMMVMVVMVMMVMVVM';

export const designStar8: ModelDef = {
  id: 'origami.model.design-star8',
  title: bi('Восьмилучевая база', 'Eight-flap star base'),
  blurb: bi(
    'Восемь одинаковых клапанов из углов и середин сторон: база, на которой видно, во что обходится каждый лишний клапан.',
    'Eight equal flaps from the corners and the side middles: a base that shows what every extra flap costs.',
  ),
  origin: {
    kind: 'course',
    note: bi('Спроектирована в курсе damn.academy методом дерева и универсальной молекулой.', 'Designed in the damn.academy course by the tree method and the universal molecule.'),
    sources: ['lang-ods-2003', 'lang-algorithm-1996'],
  },
  designNote: bi(
    'Дерево — звезда из восьми рёбер одной длины, кончики стоят в углах и серединах сторон, масштаб 0,25. Активный многоугольник — весь квадрат. Его стороны сдвигаются внутрь на ½ − √2/4 ≈ 0,146, середины соседних сторон становятся активными, четыре угловых треугольника складываются заячьими ушами с общей точкой биссектрис в (¼, ¼), а внутренний квадрат стягивается в центр. Все складки идут под углами, кратными 22,5°.',
    'The tree is a star of eight equal edges, the tips stand in the corners and the side middles, scale 0.25. The active polygon is the whole square. Its sides move in by ½ − √2/4 ≈ 0.146, the middles of neighbouring sides become active, the four corner triangles fold as rabbit ears whose bisectors meet at (¼, ¼), and the inner square shrinks to the centre. Every crease runs at a multiple of 22.5°.',
  ),
  catalog: {
    category: 'design',
    tags: ['star', 'base', 'tree-method', '22-5'],
    occasions: ['new-year'],
    sheets: 1,
    techniques: ['origami.circle-packing', 'origami.active-path', 'origami.molecule', 'origami.uniaxial-base'],
    hidden: true,
  },
  paper: { shape: 'square', sizeCm: [20, 35], front: 'paper.crimson', back: 'paper.white', kinds: ['kami'] },
  difficulty: 4,
  minutes: 35,
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br') }), foldUnfold({ line: L.diag('b'), moving: P.corner('bl') })],
      say: bi(
        'Положите квадрат белой стороной вверх. Сложите и разверните обе диагонали.',
        'Lay the square white side up. Fold and unfold both diagonals.',
      ),
      check: bi('Диагонали пересекаются в центре листа.', 'The diagonals cross in the centre of the sheet.'),
    },
    {
      do: [foldUnfold({ line: L.through(P.mid('left'), P.mid('right')), moving: P.corner('bl') }), foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('bl') })],
      say: bi('Сложите лист пополам снизу вверх и разверните, затем слева направо и разверните.', 'Fold the sheet in half bottom to top and unfold, then left to right and unfold.'),
      check: bi('Восемь складок расходятся из центра через равные углы в 45°.', 'Eight creases radiate from the centre at equal angles of 45°.'),
    },
    {
      do: [collapseDesign(assigned(star8Pattern(), STAR8_CODE))],
      say: bi(
        'Наметьте ромб, вершины которого лежат на средних линиях на 0,146 стороны от краёв, и в каждом угловом треугольнике биссектрисы до точки (¼, ¼) с перпендикулярами из неё к краям. Затем сложите базу целиком: восемь клапанов собираются вокруг одной оси.',
        'Crease the diamond whose vertices lie on the midlines 0.146 of the side from the edges, and in each corner triangle the bisectors up to the point (¼, ¼) with the perpendiculars from it to the edges. Then collapse the whole base: eight flaps gather around one axis.',
      ),
      check: bi('Все восемь клапанов одной длины.', 'All eight flaps have the same length.'),
    },
  ],
  final: { view: { yaw: 20, pitch: 30 } },
  expect: { flat: { silhouette: [[0, 0], [0.25, 0], [0.25, 0.3964], [0, 0.1464]], tol: 0.01 } },
};

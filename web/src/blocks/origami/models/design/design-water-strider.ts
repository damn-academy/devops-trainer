// The water strider: four long legs from the corners and a short head from
// the centre. The smallest tree-method base with an inner flap: the centre
// tip forces four triangles, each folded as a rabbit ear.

import { bi } from '../../../../core/i18n';
import { L, P } from '../../../../engine/fold/refs';
import { foldUnfold } from '../../../../engine/fold/ops';
import type { ModelDef } from '../../../../engine/fold/types';
import { assigned, collapseDesign } from './kit';
import { striderPattern } from './patterns';

export const STRIDER_CODE = 'VVMMVMMVVVMVMMMVMVVMMVMVMVMMMVMV';

export const designWaterStrider: ModelDef = {
  id: 'origami.model.design-water-strider',
  title: bi('Водомерка', 'Water strider'),
  blurb: bi(
    'Четыре длинные лапы из углов и короткая голова из середины листа: самая простая база метода дерева с внутренним клапаном.',
    'Four long legs from the corners and a short head from the middle of the sheet: the simplest tree-method base with an inner flap.',
  ),
  origin: {
    kind: 'course',
    note: bi('Спроектирована в курсе damn.academy методом дерева.', 'Designed in the damn.academy course by the tree method.'),
    sources: ['lang-ods-2003'],
  },
  designNote: bi(
    'Дерево — звезда из пяти рёбер: четыре лапы длиной в половину стороны и голова длиной √½ − ½ ≈ 0,207. Кончики лап стоят в углах, кончик головы в центре; расстояние от угла до центра равно сумме длин лапы и головы, поэтому все стороны четырёх треугольников активны и каждый треугольник складывается заячьим ухом.',
    'The tree is a star of five edges: four legs half a side long and a head √½ − ½ ≈ 0.207 long. The leg tips stand in the corners and the head tip in the centre; the distance from a corner to the centre equals the leg plus the head, so every side of the four triangles is active and each triangle folds as a rabbit ear.',
  ),
  catalog: {
    category: 'design',
    tags: ['insect', 'water-strider', 'tree-method', 'base'],
    occasions: ['children'],
    sheets: 1,
    techniques: ['origami.circle-packing', 'origami.active-path', 'origami.molecule', 'origami.uniaxial-base'],
    hidden: true,
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.crimson', back: 'paper.white', kinds: ['kami'] },
  difficulty: 3,
  minutes: 25,
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br') })],
      say: bi(
        'Положите квадрат белой стороной вверх, сложите пополам по диагонали из левого нижнего угла в правый верхний и разверните.',
        'Lay the square white side up, fold it in half along the diagonal from the bottom-left corner to the top-right one and unfold.',
      ),
      check: bi('Складка идёт точно из угла в угол.', 'The crease runs exactly from corner to corner.'),
    },
    {
      do: [foldUnfold({ line: L.diag('b'), moving: P.corner('bl') })],
      say: bi('Так же сложите и разверните вторую диагональ.', 'Fold and unfold the other diagonal the same way.'),
      check: bi('Диагонали пересекаются в центре листа: там будет кончик головы.', 'The diagonals cross in the centre of the sheet: the tip of the head will be there.'),
    },
    {
      do: [collapseDesign(assigned(striderPattern(), STRIDER_CODE))],
      say: bi(
        'В каждом из четырёх треугольников наметьте биссектрисы углов до их общей точки и перпендикуляры из неё к сторонам. Затем сложите базу по узору: каждый треугольник собирается заячьим ухом, четыре длинных клапана ложатся вдоль оси, а короткий клапан из центра оказывается между ними.',
        'In each of the four triangles crease the angle bisectors up to their common point and the perpendiculars from it to the sides. Then collapse the base along the pattern: each triangle gathers as a rabbit ear, the four long flaps lie along the axis, and the short flap from the centre ends up between them.',
      ),
      check: bi('Четыре клапана одной длины, пятый в два с половиной раза короче.', 'Four flaps have one length, the fifth is two and a half times shorter.'),
    },
  ],
  final: { view: { yaw: 20, pitch: 30 } },
  expect: { flat: { silhouette: [[0, 0], [0.5, 0], [0.5, 0.2071]], tol: 0.01 } },
};

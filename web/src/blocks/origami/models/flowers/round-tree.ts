import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, pleat, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const roundTree: ModelDef = {
  id: 'origami.model.round-tree',
  title: bi('Дерево', 'Tree'),
  blurb: bi('Дерево с круглой зелёной кроной на коричневом стволе.', 'A tree with a round green crown on a brown trunk.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['tree', 'forest', 'colour-change'], occasions: ['children'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.pleat', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.green', back: 'paper.brown', kinds: ['kami'], start: 'colour-up' },
  difficulty: 2,
  minutes: 10,
  designNote: bi(
    'Ствол получается из двух нижних углов: их загибают вверх по косым линиям из середины нижнего края, и коричневая изнанка ложится узким клином. Складка-молния поперёк листа сдвигает нижнюю часть назад, поэтому под кроной появляется выемка, а ствол выходит из-под кроны более узким. Боковые края отгибаются назад, и ствол сужается настолько, что не спорит с кроной. Углы кроны срезаются сгибами горой, и крона становится круглой. Ровный ствол с плоским низом и выемка под кроной отличают дерево от жёлудя. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'The trunk comes from the two bottom corners: they are folded up along slanting lines from the middle of the bottom edge, and the brown back of the paper lies as a narrow wedge. A pleat across the sheet shifts the lower part behind, so a notch appears under the crown, and the trunk comes out from under the crown narrower than it. The side edges are folded behind, and the trunk narrows to a width that does not compete with the crown. Mountain folds trim the corners of the crown, and the crown becomes round. A straight trunk with a flat bottom and the notch under the crown tell the tree apart from an acorn. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  steps: [
    {
      do: [
        valley({ line: O1(P.mid('bottom'), P.paper(0, 0.75)), moving: P.corner('bl') }),
        valley({ line: O1(P.mid('bottom'), P.paper(1, 0.75)), moving: P.corner('br') }),
      ],
      say: bi('Положите квадрат зелёной стороной вверх. Загните оба нижних угла вверх по линиям, которые идут от середины нижнего края к точкам на боковых краях на четверти высоты от верха.', 'Lay the square green side up. Fold both bottom corners up along lines that run from the middle of the bottom edge to points on the side edges a quarter of the height from the top.'),
      check: bi('Снизу лист заострён, а на нём лежат два коричневых треугольника, которые сходятся посередине.', 'The bottom of the sheet is pointed, and two brown triangles meeting in the middle lie on it.'),
    },
    {
      do: [pleat({ moving: P.now(0.5, 0.1), lineA: L.now([0, 0.4], [1, 0.4]), lineB: L.now([0, 0.62], [1, 0.62]), layers: 'all' })],
      say: bi('Заложите поперёк листа складку-молнию через все слои: согните долиной, поверх листа, по линии чуть ниже середины высоты, а затем согните горой, назад, под лист, по линии повыше, чтобы нижняя часть ушла за верхнюю.', 'Make a pleat across the sheet through all layers: a valley fold along a line just below half the height and a mountain fold along a line higher up, so that the lower part goes behind the upper one.'),
      check: bi('Нижняя часть стала короче, а на месте складки-молнии поперёк модели видна горизонтальная линия.', 'The lower part is now shorter, and a horizontal line runs across the model where the pleat is.'),
    },
    {
      do: [mountain({ line: L.now([0, 0.5], [1, 0.5]), moving: P.now(0.5, 0.45), layers: 'all' })],
      say: bi('Отогните назад через все слои острый нижний конец по горизонтальной линии, чтобы у ствола появился плоский низ.', 'Mountain-fold the pointed bottom end behind through all layers along a horizontal line so that the trunk gets a flat bottom.'),
      check: bi('Снизу модели виден коричневый край с плоским низом.', 'A brown part with a flat bottom shows at the bottom of the model.'),
    },
    {
      do: [
        mountain({ line: L.now([0.15, 0], [0.15, 1]), moving: P.now(0.02, 0.8), layers: 'all' }),
        mountain({ line: L.now([0.85, 0], [0.85, 1]), moving: P.now(0.98, 0.8), layers: 'all' }),
      ],
      say: bi('Отогните назад левый и правый края узкими полосами, примерно на седьмую часть ширины.', 'Mountain-fold the left and right edges behind as narrow strips, about one seventh of the width.'),
      check: bi('Модель стала уже, а ствол внизу сузился.', 'The model is now narrower, and the trunk at the bottom has narrowed.'),
    },
    {
      do: [
        mountain({ line: L.now([0.15, 0.86], [0.29, 1]), moving: P.now(0.16, 0.99), layers: 'all' }),
        mountain({ line: L.now([0.85, 0.86], [0.71, 1]), moving: P.now(0.84, 0.99), layers: 'all' }),
      ],
      say: bi('Отогните назад оба верхних угла кроны.', 'Mountain-fold both top corners of the crown behind.'),
      check: bi('Верх кроны скруглился.', 'The top of the crown is now rounded.'),
    },
    {
      do: [
        mountain({ line: L.now([0.15, 0.76], [0.29, 0.62]), moving: P.now(0.16, 0.63), layers: 'all' }),
        mountain({ line: L.now([0.85, 0.76], [0.71, 0.62]), moving: P.now(0.84, 0.63), layers: 'all' }),
      ],
      say: bi('Отогните назад оба нижних угла кроны над складкой-молнией.', 'Mountain-fold both bottom corners of the crown above the pleat behind.'),
      check: bi('Дерево стоит, как на рисунке готовой модели: круглая зелёная крона и коричневый ствол с плоским низом.', 'The tree stands as in the picture of the finished model: a round green crown and a brown trunk with a flat bottom.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0.1500, 0.7600], [0.1500, 0.8600], [0.2900, 1.0000], [0.7100, 1.0000], [0.8500, 0.8600], [0.8500, 0.7600], [0.7100, 0.6200], [0.6200, 0.6200], [0.5400, 0.5000], [0.4600, 0.5000], [0.3800, 0.6200], [0.2900, 0.6200]], tol: 0.01 },
  },
};

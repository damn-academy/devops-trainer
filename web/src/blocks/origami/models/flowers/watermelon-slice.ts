import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

export const watermelonSlice: ModelDef = {
  id: 'origami.model.watermelon-slice',
  title: bi('Долька арбуза', 'Watermelon slice'),
  blurb: bi('Треугольная красная долька арбуза с зелёной коркой внизу.', 'A triangular red slice of watermelon with a green rind at the bottom.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['fruit', 'summer', 'colour-change'], occasions: ['children', 'table'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.red', back: 'paper.green', kinds: ['kami'] },
  difficulty: 1,
  minutes: 4,
  designNote: bi(
    'Долька арбуза заменила колосок. Колосок в первом проходе был золотым ромбом с перекладиной, и зритель видел в нём меч или воздушного змея; узнаваемый колос требует множества мелких зёрен, которые на одном листе без разрезов не складываются. Долька арбуза узнаётся с первого взгляда по треугольной красной мякоти и зелёной корке, и её можно сложить за два шага. Верхняя часть листа загибается вниз и закрывает зелёную сторону красной, а внизу остаётся полоса изнанки, которая становится коркой. Бока отгибаются назад по линиям, которые сходятся к одной вершине, и получается долька. Базу моделей Гилада Аарони (giladorigami.com) автоматически проверить не удалось, потому что сайт отклоняет запросы программ; последовательность собрана из стандартных приёмов (смена цвета, горные складки), и сверку по названию «Watermelon» нужно повторить вручную в браузере.',
    'The watermelon slice replaced the ear of wheat. In the first pass the ear of wheat was a gold diamond with a crossbar, and viewers saw a sword or a kite in it; a recognisable ear needs many small grains, which cannot be folded from one sheet without cuts. A watermelon slice is recognised at first sight by its triangular red flesh and green rind, and it can be folded in two steps. The upper part of the sheet is folded down and covers the green side with red, while a band of the back stays at the bottom and becomes the rind. The sides are folded behind along lines that meet at one top point, and the result is a slice. The Gilad Aharoni database (giladorigami.com) could not be checked automatically, because the site refuses requests from programs; the sequence is built from standard moves (colour change, mountain folds), and the comparison by the title «Watermelon» has to be repeated by hand in a browser.',
  ),
  steps: [
    {
      do: [valley({ line: L.now([0, 0.56], [1, 0.56]), moving: P.now(0.5, 0.99), layers: 'all' })],
      say: bi('Положите квадрат зелёной стороной вверх и загните верхний край вниз так, чтобы между ним и нижним краем осталась узкая зелёная полоса.', 'Lay the square green side up and fold the top edge down so that a narrow green band remains between it and the bottom edge.'),
      check: bi('Сверху лежит красный прямоугольник, а под ним видна зелёная полоса шириной примерно в восьмую часть листа.', 'A red rectangle lies on top, and below it a green band about one eighth of the sheet wide shows.'),
      mistakes: [{ do: [valley({ line: L.now([0, 0.5], [1, 0.5]), moving: P.now(0.5, 0.99), layers: 'all' })], why: bi('Край доведён до самого низа, и зелёной полосы не осталось: у дольки не будет корки. Разверните лист и загните край чуть выше нижнего.', 'The edge was brought all the way to the bottom, and no green band is left, so the slice will have no rind. Unfold the sheet and fold the edge to just above the bottom one.') }],
    },
    {
      do: [
        mountain({ line: L.now([0.5, 0.56], [-0.005, 0]), moving: P.now(0.02, 0.4), layers: 'all' }),
        mountain({ line: L.now([0.5, 0.56], [1.005, 0]), moving: P.now(0.98, 0.4), layers: 'all' }),
      ],
      say: bi('Отогните назад левый и правый края по косым линиям, которые идут от середины верхнего сгиба точно к нижним углам.', 'Mountain-fold the left and right edges behind along slanting lines that run from the middle of the top fold exactly to the bottom corners.'),
      check: bi('Долька лежит, как на картинке результата: красный треугольник с вершиной наверху и зелёной коркой вдоль основания.', 'The slice lies as in the result picture: a red triangle with its point at the top and a green rind along the base.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0.0000, 0.0055], [0.5000, 0.5600], [1.0000, 0.0055], [1.0000, 0.0000], [0.0000, 0.0000]], tol: 0.01 },
  },
};

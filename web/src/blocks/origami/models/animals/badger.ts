// Badger (badger): pass 3 of the animals category. A badger's head seen from
// the front, folded from the kite base with its sharp point down as the nose:
// each black flap of the kite has its inner part folded back out, so the white
// inside of the flap lies beside the white middle of the sheet as one wide
// middle stripe, and two narrow black stripes run from the nose up along the
// sides of the face.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { KITE, courseOrigin, designNote2, square } from './_kit';

/** The nose: the sharp point of the kite after it is turned point down. */
const NOSE: [number, number] = [0.5, -0.2071];

export const badger: ModelDef = {
  id: 'origami.model.badger',
  title: bi('Барсук', 'Badger'),
  blurb: bi(
    'Морда барсука анфас: длинная клиновидная голова, широкая белая полоса посередине, две узкие чёрные полосы, которые сходятся у чёрного носа, и белый лоб.',
    'A badger’s face seen from the front: a long wedge-shaped head, a wide white stripe down the middle, two narrow black stripes that meet at the black nose, and a white forehead.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['badger', 'face', 'forest', 'stripes'], occasions: ['children'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.black', ['kami'], [15, 25], 'paper.white'),
  difficulty: 2,
  minutes: 10,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории. Во втором проходе голова барсука складывалась из треугольника, и слепая проверка прочитала её как морду панды: чёрные места выходили короткими пятнами вокруг глаз, а не полосами. Теперь голова складывается из воздушного змея острым углом вниз, потому что у барсука длинная клиновидная морда, а полосы сходятся у носа. Внутреннюю часть каждого чёрного клапана отгибают обратно наружу по линии из острого угла: белая изнанка клапана ложится рядом с белой серединой листа, и от клапана остаётся узкая чёрная полоса вдоль края морды. Верхний угол отогнут назад и даёт белый лоб, а кончик носа поднят и показывает чёрную сторону бумаги. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'Designed for the course in the third pass over the category. In the second pass the badger’s head was folded from a triangle, and the blind check read it as a panda’s face: the black came out as short patches round the eyes rather than as stripes. The head now folds from the kite base with its sharp point down, because a badger has a long wedge-shaped face and its stripes meet at the nose. The inner part of each black flap is folded back out along a line from the sharp point: the white inside of the flap lies beside the white middle of the sheet, and what remains of the flap is a narrow black stripe along the edge of the face. The top corner is folded behind and gives the white forehead, and the tip of the nose is lifted to show the black side of the paper. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    ...KITE,
    {
      do: [rotate({ deg: 45 })],
      say: bi(
        'Поверните змея острым углом вниз: острый угол станет носом, а широкий конец наверху станет лбом.',
        'Turn the kite with its sharp point down: the sharp point becomes the nose, and the wide end at the top becomes the forehead.',
      ),
      check: bi('Ось змея стоит отвесно, а два чёрных клапана сходятся на ней снизу доверху.', 'The axis of the kite stands upright, and the two black flaps meet on it from bottom to top.'),
    },
    {
      do: [
        valley({ line: L.now(NOSE, [0.373, 0.793]), moving: P.now(0.49, 0.6), layers: { top: 1 } }),
        valley({ line: L.now(NOSE, [0.627, 0.793]), moving: P.now(0.51, 0.6), layers: { top: 1 } }),
      ],
      say: bi(
        'Отогните внутреннюю часть каждого чёрного клапана обратно наружу по линии, которая идёт из нижнего угла чуть наискосок вверх. Белая изнанка клапана ляжет рядом с белой серединой листа, и посередине морды получится широкая белая полоса, а от клапанов останутся две узкие чёрные полосы вдоль краёв.',
        'Fold the inner part of each black flap back out along a line that runs from the bottom corner slightly slanting upward. The white inside of the flap lies beside the white middle of the sheet, so that a wide white stripe forms down the middle of the face, and what remains of the flaps are two narrow black stripes along the edges.',
      ),
      check: bi(
        'Две чёрные полосы одинаковой ширины начинаются в нижнем углу и расходятся вверх, а между ними лежит белая полоса.',
        'Two black stripes of the same width start at the bottom corner and spread upward, with a white stripe between them.',
      ),
    },
    {
      do: [mountain({ line: L.now([0, 0.95], [1, 0.95]), moving: P.now(0.5, 1.2), layers: 'all' })],
      say: bi(
        'Отогните верхний угол назад через все слои по линии немного выше концов чёрных полос: верх головы станет плоским белым лбом.',
        'Fold the top corner behind through all layers along a line a little above the ends of the black stripes: the top of the head becomes a flat white forehead.',
      ),
      check: bi('Верх головы прямой, а над концами полос осталась белая кайма.', 'The top of the head is straight, and a white border is left above the ends of the stripes.'),
    },
    {
      do: [
        mountain({ line: L.now([0.33, 0.95], [0.165, 0.872]), moving: P.now(0.25, 0.94), layers: 'all' }),
        mountain({ line: L.now([0.67, 0.95], [0.835, 0.872]), moving: P.now(0.75, 0.94), layers: 'all' }),
      ],
      say: bi('Отогните назад оба верхних угла лба, чтобы голова стала округлой сверху.', 'Fold both top corners of the forehead behind, so that the head becomes rounded at the top.'),
      check: bi('Оба угла срезаны одинаково, и верх головы похож на низкую дугу.', 'Both corners are cut off by the same amount, and the top of the head looks like a low arch.'),
    },
    {
      do: [valley({ line: L.now([0, -0.1], [1, -0.1]), moving: P.now(0.5, -0.2), layers: 'all' })],
      say: bi('Поднимите самый кончик нижнего угла через все слои: он покажет чёрную сторону бумаги и станет носом.', 'Lift the very tip of the bottom corner through all layers: it shows the black side of the paper and becomes the nose.'),
      check: bi('Внизу морды, там, где сходятся полосы, виден маленький чёрный треугольник носа.', 'At the bottom of the face, where the stripes meet, a small black triangle of the nose shows.'),
    },
  ],
  expect: { flat: { silhouette: [[0.33, 0.95], [0.1648, 0.8719], [0.0858, 0.7929], [0.4556, -0.1], [0.5444, -0.1], [0.9142, 0.7929], [0.8352, 0.8719], [0.67, 0.95]] } },
};

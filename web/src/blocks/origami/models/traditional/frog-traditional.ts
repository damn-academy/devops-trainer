// The traditional frog from the frog base. The lower part of every face is
// narrowed to the spine, two faces at a time with page turns between them; the
// four narrow flaps at the bottom (the edges' midpoints) become the legs: the
// front pair is reverse folded out to the sides, the back pair out and down, the
// front legs get knees (outside reverse folds that raise their ends) and the
// back legs feet, and the top of the body folds behind as the head. The leg
// pairs are the ones whose reverse folds keep the white side hidden. The sequence follows the usual diagrams of the model (origami.me's
// "Traditional Origami Frog" was used as a reference).
//
// Frame after the frog base: the spine is the vertical x = SP, the side corners
// lie at height 1/4, the bottom point (the four edge midpoints) at height B and
// the top point (the centre and the corners) at height TOP.

import { bi } from '../../../../core/i18n';
import type { ModelDef, Op } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, turnOver, use, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const SP = 0.25 + (1 - Math.SQRT1_2) / 2;
const B = (Math.SQRT2 - 1) / 4;
// A lower edge meets the spine at 45° at the bottom point, so the narrowing crease halves that angle.
const T8 = Math.tan(Math.PI / 8);
// The legs, by the edge midpoint at each tip.
const LEG = { a: P.paper(0.5, 0), b: P.paper(0, 0.5), c: P.paper(1, 0.5), d: P.paper(0.5, 1) };

/** Fold a lower edge of the top layer to the spine, the left one (sg = −1) or the right one (sg = 1). */
const narrow = (sg: -1 | 1): Op => valley({ line: L.now([SP, B], [SP + sg * T8 * 0.2, B + 0.2]), moving: P.now(SP + sg * 0.09, 0.23), layers: { top: 1 } });
/** Turn one page about the spine, picked above the narrowed part: from the left (dx < 0) or from the right. */
const page = (dx: number): Op => valley({ line: L.now([SP, -2], [SP, 2]), moving: P.now(SP + dx, 0.45), layers: 'page' });
/** An inside reverse fold of a leg along the line through (SP, y0) that rises at `deg` degrees to the right (sx = 1) or to the left. */
const legUp = (leg: keyof typeof LEG, y0: number, deg: number, sx: 1 | -1): Op => {
  const r = (deg * Math.PI) / 180;
  const d: [number, number] = [Math.cos(r) * sx, Math.sin(r)];
  return insideReverse({ line: L.now([SP - d[0], y0 - d[1]], [SP + d[0], y0 + d[1]]), moving: LEG[leg] });
};
const across = (leg: keyof typeof LEG, a: [number, number], b: [number, number], outside = false): Op => (outside ? outsideReverse : insideReverse)({ line: L.now(a, b), moving: LEG[leg] });

const narrowBoth: [string, string] = ['Сложите нижние края верхнего слоя к средней линии, сначала левый, потом правый.', 'Fold the lower edges of the top layer to the middle line, first the left one, then the right one.'];

export const frogTraditional: ModelDef = {
  id: 'origami.model.frog-traditional',
  title: bi('Лягушка', 'Frog'),
  blurb: bi(
    'Классическая лягушка из базовой формы «лягушка»: четыре тонкие лапы, согнутые в коленях, и голова, загнутая назад.',
    'The classic frog from the frog base: four thin legs bent at the knees and a head folded behind.',
  ),
  origin: traditional(
    'Традиционная модель, которую складывают из базовой формы «лягушка». Последовательность повторяет обычные схемы этой модели; для сверки использована схема «Traditional Origami Frog» на сайте origami.me.',
    'A traditional model folded from the frog base. The sequence follows the usual diagrams of the model; the “Traditional Origami Frog” diagram on origami.me was used as a reference.',
    ['origami-me-frog'],
  ),
  catalog: { category: 'traditional', tags: ['frog', 'animal', 'frog-base'], occasions: ['children'], sheets: 1, bases: ['origami.base.frog'], techniques: ['origami.valley', 'origami.mountain', 'origami.turn-over', 'origami.inside-reverse', 'origami.outside-reverse'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.green', back: 'paper.white', kinds: ['kami'] },
  difficulty: 3,
  minutes: 30,
  steps: [
    use('origami.base.frog'),
    st([narrow(-1), narrow(1)], narrowBoth, ['Нижняя часть передней грани сузилась, и её края сошлись на средней линии.', 'The lower part of the front face is narrow, and its edges meet on the middle line.']),
    st(
      [page(-0.05), page(-0.05)],
      ['Переложите две страницы слева направо, и сверху окажется грань, нижняя часть которой ещё широкая.', 'Turn two pages from left to right: a face whose lower part is still wide comes to the top.'],
      ['Сверху лежит грань с широкой нижней частью.', 'A face with a wide lower part lies on top.'],
    ),
    st([narrow(-1), narrow(1)], ['Сузьте и эту грань, сложив нижние края к средней линии.', 'Narrow this face too by folding its lower edges to the middle line.'], ['На этой стороне сужены уже две грани.', 'Two faces on this side are narrow now.']),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.'], ['Сверху лежит грань, нижняя часть которой ещё широкая.', 'A face whose lower part is still wide lies on top.']),
    st([narrow(-1), narrow(1)], narrowBoth, ['Нижняя часть и этой грани сузилась.', 'The lower part of this face is narrow too.']),
    st(
      [page(0.05), page(0.05)],
      ['Переложите две страницы справа налево, и сверху окажется последняя широкая грань.', 'Turn two pages from right to left: the last wide face comes to the top.'],
      ['Сверху лежит последняя грань с широкой нижней частью.', 'The last face with a wide lower part lies on top.'],
    ),
    st(
      [narrow(-1), narrow(1)],
      ['Сузьте последнюю грань.', 'Narrow the last face.'],
      ['Внизу получились четыре тонких клапана, которые сходятся в нижней точке: из них выйдут лапы.', 'Four thin flaps meet at the bottom point: they will become the legs.'],
    ),
    st(
      [legUp('a', 0.25, 40, 1), legUp('c', 0.25, 40, -1)],
      [
        'Вогните два передних тонких клапана внутрь обратной складкой, один влево, другой вправо, и они станут передними лапами.',
        'Inside-reverse fold the two front thin flaps, one to the left and the other to the right, and they become the front legs.',
      ],
      ['По бокам от середины корпуса торчат две передние лапы.', 'Two front legs stick out on both sides of the middle of the body.'],
    ),
    st(
      [legUp('b', 0.2, 65, 1), legUp('d', 0.2, 65, -1)],
      ['Вогните оставшиеся два клапана обратной складкой наружу и вниз, и они станут задними лапами.', 'Inside-reverse fold the other two flaps outward and down, and they become the back legs.'],
      ['Внизу в стороны расходятся две задние лапы.', 'Two back legs spread out at the bottom.'],
    ),
    st(
      [across('a', [0.08243, 0.46094], [0.51002, 0.04003], true), across('c', [0.27898, 0.0427], [0.71176, 0.45827], true)],
      ['Согните передние лапы в коленях наружной обратной складкой, чтобы их концы приподнялись.', 'Bend the front legs at the knees with an outside reverse fold, so that their ends turn up.'],
      ['Концы передних лап приподнялись над локтями.', 'The ends of the front legs are raised above the elbows.'],
    ),
    st(
      [across('b', [0.48185, 0.42781], [0.20597, -0.105]), across('d', [0.58693, -0.105], [0.31104, 0.42781])],
      ['Загните концы задних лап обратной складкой, и у лягушки появятся ступни.', 'Reverse fold the ends of the back legs, and they become the feet.'],
      ['Концы задних лап отогнуты и стали ступнями.', 'The ends of the back legs are bent and have become feet.'],
    ),
    st(
      mountain({ line: L.now([-1, 0.4], [2, 0.4]), moving: P.now(SP, 0.55), layers: 'all' }),
      ['Загните верх корпуса назад по горизонтальной линии, и он станет головой лягушки.', 'Fold the top of the body behind along a horizontal line, and it becomes the frog’s head.'],
      ['Лягушка готова: у неё плоская голова, две передние лапы расставлены по бокам, а две задние упираются ступнями внизу.', 'The frog is finished: it has a flat head, two front legs spread at the sides, and two back legs stand on their feet at the bottom.'],
    ),
  ],
  final: { view: { yaw: 0, pitch: 20 } },
  // The flat frog: the head folded behind at the top, the front legs out at the sides with their ends
  // raised, and the back legs down at the bottom with their feet bent out.
  expect: { flat: { silhouette: [[0.3121,0.4], [0.2929,0.3536], [0.331,0.2615], [0.2869,0.2693], [0.2706,0.2941], [0.275,0.2714], [0.3051,0.2417], [0.3514,0.2122], [0.3668,0.1751], [0.3389,0.1517], [0.3336,0.1415], [0.3371,0.1305], [0.3382,0.1429], [0.3753,0.1546], [0.3957,0.1983], [0.3964,0.1964], [0.3972,0.1983], [0.4176,0.1546], [0.4547,0.1429], [0.4558,0.1305], [0.4593,0.1415], [0.454,0.1517], [0.4261,0.1751], [0.4619,0.2615], [0.517,0.2713], [0.525,0.2789], [0.5221,0.2947], [0.519,0.2802], [0.4738,0.2903], [0.5,0.3536], [0.4808,0.4]], tol: 0.01 } },
};

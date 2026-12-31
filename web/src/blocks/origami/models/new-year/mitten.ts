// Mitten, a course design. Package P2. Checked by the P2 reference simulator.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const mitten: ModelDef = {
  id: 'origami.model.mitten',
  title: bi('Варежка', 'Mitten'),
  blurb: bi('Варежка с большим пальцем из одного квадрата; пару таких варежек вешают на ёлку или на открытку.', 'A mitten with a thumb from one square; a pair of them goes on the tree or on a card.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['mitten', 'winter', 'ornament'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.precrease', 'origami.turn-over'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.blue', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  designNote: bi('Варежка начинается с полосы с клапанами встык; нижний угол правого клапана отгибается наружу через боковой край и становится большим пальцем, а потом низ полосы вместе с пальцем складывается вверх, и палец оказывается на середине боковой стороны. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): в ней есть варежки Акико Яманаси и Джейн Розмарин. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу.', 'The mitten starts as a strip with flaps meeting edge to edge; the lower corner of the right flap is folded out past the side edge and becomes the thumb, and then the bottom of the strip is folded up together with the thumb, which brings the thumb to the middle of the side. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists mittens by Yamanashi Akiko and Jane Rosemarin. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('bl'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам, совместив левый край с правым, и разверните.', 'Lay the square white side up. Fold it in half, bringing the left edge to the right edge, and unfold it.'),
      check: bi('Посередине квадрата осталась вертикальная складка.', 'A vertical crease is left down the middle of the square.'),
    },
    {
      do: [valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left') }), valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right') })],
      say: bi('Сложите левый и правый края к средней линии. Получится цветная вертикальная полоса.', 'Fold the left and right edges to the centre crease. You get a coloured vertical strip.'),
      check: bi('Клапаны встречаются встык посередине, а полоса вдвое уже квадрата.', 'The flaps meet edge to edge in the middle, and the strip is half as wide as the square.'),
    },
    {
      do: [valley({ line: O1(P.frac('right', 3, 5), P.frac('bottom', 4, 5)), moving: P.corner('br') })],
      say: bi('Отогните нижний угол правого клапана наружу. Линия сгиба идёт от точки на внутреннем крае клапана, чуть выше середины высоты, к точке на нижнем крае, немного левее правой стороны полосы. Угол выйдет за правую сторону и станет большим пальцем.', 'Fold the lower corner of the right flap outwards. The fold line runs from a point on the inner edge of the flap a little above half the height to a point on the bottom edge a little left of the right side of the strip. The corner sticks out past the right side and becomes the thumb.'),
      check: bi('Справа внизу из полосы торчит треугольный большой палец.', 'A triangular thumb sticks out of the strip at the lower right.'),
      mistakes: [{ do: [valley({ line: O1(P.frac('right', 3, 5), P.frac('bottom', 4, 5)), moving: P.corner('br'), layers: 'all' })], why: bi('Сложены все слои, и вместе с пальцем отогнулся низ полосы. Разверните и отогните только правый клапан: под ним остаётся основа.', 'All layers were folded, and the bottom of the strip came up with the thumb. Unfold it and fold only the right flap, leaving the layer under it in place.') }],
    },
    {
      do: [valley({ line: L.through(P.paper(0.05, 0.4), P.paper(0.2, 0.4)), moving: P.now(0.4, 0.1) })],
      say: bi('Сложите низ полосы вверх вместе с пальцем по горизонтальной линии на двух пятых высоты. Палец переедет вверх и окажется на боковой стороне варежки, а сгиб станет её ровным нижним краем.', 'Fold the bottom of the strip up together with the thumb along a horizontal line two fifths of the way up. The thumb moves up onto the side of the mitten, and the fold becomes its straight bottom edge.'),
      check: bi('Внизу варежки ровный сгиб, а большой палец торчит вправо примерно на середине высоты.', 'The bottom of the mitten is a straight fold, and the thumb sticks out to the right at about half the height.'),
      mistakes: [{ do: [mountain({ line: L.through(P.paper(0.05, 0.4), P.paper(0.2, 0.4)), moving: P.now(0.4, 0.1) })], why: bi('Низ загнут назад, а не вперёд, и палец спрятался за варежкой. Разверните низ и сложите его вперёд, чтобы палец остался снаружи.', 'The bottom was folded behind instead of to the front, and the thumb went behind the mitten. Unfold the bottom and fold it to the front so that the thumb stays outside.') }],
    },
    {
      do: [mountain({ line: L.through(P.paper(0.25, 0.92), P.paper(0.17, 1)), moving: P.now(0.27, 0.98) }), mountain({ line: L.through(P.paper(0.75, 0.92), P.paper(0.83, 1)), moving: P.now(0.73, 0.98) })],
      say: bi('Отогните назад два маленьких верхних уголка, чтобы закруглить кончик варежки.', 'Fold the two small top corners behind to round off the tip of the mitten.'),
      check: bi('Верх варежки скруглён, а большой палец торчит вправо.', 'The top of the mitten is rounded, and the thumb sticks out to the right.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.25, 0.92], [0.33, 1], [0.67, 1], [0.75, 0.92], [0.75, 0.7625], [0.86, 0.68], [0.75, 0.5333], [0.75, 0.4], [0.25, 0.4]], tol: 0.01 },
  },
};

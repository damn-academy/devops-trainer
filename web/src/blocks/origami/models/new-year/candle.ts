// Candle, a course design (colour change from flap corners folded outwards). Package P2. Checked by the P2 reference simulator.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const candle: ModelDef = {
  id: 'origami.model.candle',
  title: bi('Свеча', 'Candle'),
  blurb: bi('Свеча с белым пламенем: пламя получается из изнанки, которая открывается, когда уголки клапанов отгибают наружу.', 'A candle with a white flame: the flame is the reverse side of the paper, which shows when the corners of the flaps are folded outwards.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['candle', 'decoration', 'colour-change'],
    occasions: ['new-year', 'table'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 4,
  designNote: bi('Свеча сложена как полоса с клапанами встык; верхние уголки клапанов отгибаются наружу и открывают белую изнанку, а верхние углы столбика отгибаются назад и сужают белое пятно в острый язычок пламени. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): в ней есть свечи Таико Нивы, Норико Нагаты, Джона Монтролла и Ханнеке ван дер Круит. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу.', 'The candle is folded as a strip with flaps meeting edge to edge; the upper corners of the flaps are folded outwards to show the white reverse side, and the top corners of the column are folded behind to narrow the white patch to a pointed flame. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists candles by Niwa Taiko, Nagata Noriko, John Montroll and Hanneke van der Kruit. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('bl'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам, совместив левый край с правым, и разверните.', 'Lay the square white side up. Fold it in half, bringing the left edge to the right edge, and unfold it.'),
      check: bi('Посередине квадрата осталась вертикальная складка.', 'A vertical crease is left down the middle of the square.'),
    },
    {
      do: [valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left') }), valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right') })],
      say: bi('Сложите левый и правый края к средней линии. Получится цветной столбик свечи.', 'Fold the left and right edges to the centre crease. This gives the coloured column of the candle.'),
      check: bi('Клапаны встречаются встык посередине, и столбик целиком цветной.', 'The flaps meet edge to edge in the middle, and the column is coloured all over.'),
    },
    {
      do: [valley({ line: L.through(P.paper(0, 0.85), P.paper(0.15, 1)), moving: P.now(0.49, 0.99) }), valley({ line: L.through(P.paper(1, 0.85), P.paper(0.85, 1)), moving: P.now(0.51, 0.99) })],
      say: bi('Отогните наружу верхние внутренние уголки обоих клапанов: каждый сгиб идёт от средней линии чуть ниже верха к верхнему краю, отступив от середины на столько же. Под уголками откроется белая середина, и отогнутые уголки тоже белые.', 'Fold the upper inner corners of both flaps outwards: each fold runs from the centre crease a little below the top to the top edge, the same distance from the middle. The white middle shows under the corners, and the folded corners are white too.'),
      check: bi('Наверху столбика посередине белый прямоугольник, а по бокам от него цветные края.', 'At the top of the column there is a white rectangle in the middle, with coloured edges on either side.'),
      mistakes: [{ do: [valley({ line: L.through(P.paper(0, 0.85), P.paper(0.15, 1)), moving: P.now(0.49, 0.99) }), valley({ line: L.through(P.paper(1, 0.75), P.paper(0.75, 1)), moving: P.now(0.51, 0.99) })], why: bi('Правый уголок отогнут сильнее левого, и белое пятно вышло кривым, а с ним выйдет кривым и пламя. Разверните уголок и отогните его на ту же глубину, что и левый.', 'The right corner was folded further than the left one, so the white patch is lopsided, and the flame will be lopsided too. Unfold the corner and fold it to the same depth as the left one.') }],
    },
    {
      do: [mountain({ line: L.through(P.paper(0.25, 0.75), P.paper(0.5, 1)), moving: P.now(0.27, 0.99) }), mountain({ line: L.through(P.paper(0.75, 0.75), P.paper(0.5, 1)), moving: P.now(0.73, 0.99) })],
      say: bi('Отогните назад оба верхних угла столбика по линиям под сорок пять градусов, которые проходят через нижние углы белого прямоугольника и сходятся в середине верхнего края. Белый прямоугольник станет острым язычком пламени.', 'Fold both top corners of the column behind along lines at forty-five degrees that pass through the lower corners of the white rectangle and meet at the middle of the top edge. The white rectangle becomes a pointed tongue of flame.'),
      check: bi('Свеча заканчивается сверху белым острым пламенем, а ниже идёт цветной столбик.', 'At the top the candle ends in a pointed white flame, with the coloured column below it.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.25, 0.75], [0.5, 1], [0.75, 0.75], [0.75, 0], [0.25, 0]], tol: 0.01 },
    layersAt: [{ at: [0.4, 0.3], count: 2 }],
  },
};

// Candle, a course design (colour change from a strip folded behind). Package P2. Checked by the P2 reference simulator.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const candle: ModelDef = {
  id: 'origami.model.candle',
  title: bi('Свеча', 'Candle'),
  blurb: bi('Свеча с белым пламенем: цвет пламени получается из полосы, которую в начале отгибают назад.', 'A candle with a white flame: the colour of the flame comes from the strip folded behind at the start.'),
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
  designNote: bi('Свеча сложена как полоса с клапанами встык, но перед этим верх квадрата отгибается назад; клапаны забирают эту полосу с собой, и её изнанка становится белым пламенем, а верхние углы сужают пламя в острый язычок. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): в ней есть свечи Таико Нивы, Норико Нагаты, Джона Монтролла и Ханнеке ван дер Круит. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу.', 'The candle is folded as a strip with flaps meeting edge to edge, but first the top of the square is folded behind; the flaps take that strip with them, its reverse side becomes the white flame, and the top corners narrow the flame to a point. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists candles by Niwa Taiko, Nagata Noriko, John Montroll and Hanneke van der Kruit. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('bl'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам, совместив левый край с правым, и разверните.', 'Lay the square white side up. Fold it in half, bringing the left edge to the right edge, and unfold it.'),
      check: bi('Посередине квадрата осталась вертикальная складка.', 'A vertical crease is left down the middle of the square.'),
    },
    {
      do: [mountain({ line: O2(P.mid('top'), P.center()), moving: P.mid('top') })],
      say: bi('Отогните верхний край назад так, чтобы он лёг на уровень центра квадрата. Сзади окажется полоса цветной стороной наружу.', 'Fold the top edge behind so that it comes down level with the centre of the square. A strip lies at the back with its coloured side out.'),
      check: bi('Спереди квадрат стал на четверть ниже и по-прежнему белый.', 'From the front the square is a quarter shorter and still white.'),
    },
    {
      do: [valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left') }), valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right') })],
      say: bi('Сложите левый и правый края к средней линии. Клапаны цветные внизу, а сверху на них выходит белая изнанка той полосы, которую вы отогнули назад.', 'Fold the left and right edges to the centre crease. The flaps are coloured at the bottom, and at the top the white back of the strip you folded behind shows on them.'),
      check: bi('Получилась узкая полоса: снизу цветная, сверху белая, а клапаны встречаются посередине.', 'You have a narrow strip, coloured at the bottom and white at the top, with the flaps meeting in the middle.'),
      mistakes: [{ do: [mountain({ line: O2(P.mid('left'), P.center()), moving: P.mid('left') }), valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right') })], why: bi('Левый край отогнут назад, а не вперёд, и белого пламени слева не будет. Разверните его и сложите вперёд, как правый.', 'The left edge was folded behind instead of to the front, so there will be no white flame on the left. Unfold it and fold it to the front like the right one.') }],
    },
    {
      do: [valley({ line: O1(P.paper(0.75, 0.5), P.paper(0.5, 0.75)), moving: P.now(0.73, 0.73) })],
      say: bi('Сложите правый верхний угол полосы к средней линии по складке от середины высоты правой стороны к середине верхнего края.', 'Fold the upper right corner of the strip to the centre crease along a line from the middle of the height of the right side to the middle of the top edge.'),
      check: bi('Справа белый верх стал наклонным, и его край лежит на средней линии.', 'On the right the white top is now slanted, and its edge lies on the centre crease.'),
    },
    {
      do: [valley({ line: O1(P.paper(0.25, 0.5), P.paper(0.5, 0.75)), moving: P.now(0.27, 0.73) })],
      say: bi('Сложите оба верхних угла полосы к средней линии: каждая складка идёт от середины высоты боковой стороны к середине верхнего края. Белый верх становится острым язычком пламени.', 'Fold both top corners of the strip to the centre crease: each fold runs from the middle of the height of the side to the middle of the top edge. The white top becomes a pointed tongue of flame.'),
      check: bi('Сверху свеча заканчивается белым острым пламенем, а ниже идёт цветной столбик.', 'At the top the candle ends in a pointed white flame, with the coloured column below it.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.25, 0], [0.25, 0.5], [0.5, 0.75], [0.75, 0.5], [0.75, 0]], tol: 0.01 },
    layersAt: [{ at: [0.4, 0.3], count: 2 }],
  },
};

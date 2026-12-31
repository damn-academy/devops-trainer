// The fox face: a triangle, both side corners folded down to the bottom
// corner, then folded back up as ears; seen from the other side. Traditional;
// the earliest known publication is a Japanese kindergarten book of 1878
// (Public Paperfolding History Project).
//
// The corners fold down along the paper lines y = 0.5 and x = 0.5. Each flap
// then folds up along a crease from the centre line at frame (0.5, 0.25) to
// the flap's raw edge at frame (0.1648, 0.128) (paper (0.3232, 0.6768) and
// (0, 0.526) on the left flap's top layer), so its tip rises to frame
// (0.2062, 0.6002). The crease must end on the raw edge: ending on the
// flap's hinge would drag the head along.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, turnOver, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

export const simpleFox: ModelDef = {
  id: 'origami.model.simple-fox',
  title: bi('Лисичка из треугольника', 'Simple fox face'),
  blurb: bi('Острая морда с ушами торчком, в которой углы сначала опускаются вниз, а потом поднимаются обратно уже ушами.', 'A pointed face with pricked ears: the corners go down and come back up as ears.'),
  origin: traditional(
    'Традиционная модель без известного автора. Самая ранняя известная публикация — японская книга для детских садов 1878 года.',
    'A traditional model with no known author. The earliest known publication is a Japanese kindergarten book of 1878.',
    ['pphp-fox-face'],
  ),
  catalog: { category: 'traditional', tags: ['fox', 'animal', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.turn-over'] },
  paper: { shape: 'square', sizeCm: [10, 20], front: 'paper.orange', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    st(rotate({ deg: 45 }), ['Положите квадрат белой стороной вверх и поверните его углом к себе.', 'Lay the square white side up and turn it with a corner towards you.']),
    st(
      valley({ line: L.diag('b'), moving: P.corner('tr') }),
      ['Опустите верхний угол на нижний и сложите лист пополам.', 'Bring the top corner down onto the bottom corner and fold the sheet in half.'],
      ['Треугольник смотрит вершиной вниз, и длинный сгиб лежит сверху.', 'The triangle points down, with the long fold along the top.'],
    ),
    st(
      valley({ line: L.through(P.mid('left'), P.center()), moving: P.corner('tl') }),
      ['Опустите левый угол на нижний угол.', 'Fold the left corner down onto the bottom corner.'],
      ['Сгиб идёт вертикально от середины верхнего края, и левый угол лежит точно на нижнем.', 'The fold runs straight down from the middle of the top edge, and the left corner lies exactly on the bottom one.'],
    ),
    st(
      valley({ line: L.through(P.mid('bottom'), P.center()), moving: P.corner('br') }),
      ['Так же опустите правый угол на нижний.', 'Fold the right corner down onto the bottom corner in the same way.'],
      ['Получился квадрат, поставленный на угол, с вертикальной щелью посередине.', 'You have a square standing on a corner, with a vertical slit down the middle.'],
    ),
    st(
      valley({ line: L.through(P.paper(0.3232, 0.6768), P.paper(0, 0.526)), moving: P.corner('tl') }),
      ['Поднимите кончик левого клапана вверх и наружу, чтобы он вышел за верхний угол квадрата: это ухо.', 'Fold the tip of the left flap up and outwards so that it rises above the top corner of the square: this is an ear.'],
      ['Ухо торчит вверх и наклонено влево, а сгиб идёт от середины к нижнему открытому краю клапана.', 'The ear points up and leans to the left, and the fold runs from the middle to the lower open edge of the flap.'],
      [[valley({ line: L.through(P.paper(0.25, 0.75), P.paper(0, 0.5)), moving: P.corner('tl') }), 'Клапан сложен по горизонтали, и кончик лёг точно на верхний угол квадрата, не выходя за него. Сгиб должен идти наклонно, от середины вниз к краю клапана.', 'The flap was folded straight across, and its tip landed exactly on the top corner of the square instead of rising above it. The fold must slant from the middle down to the flap’s edge.']],
    ),
    st(
      valley({ line: L.through(P.paper(0.6768, 0.3232), P.paper(0.526, 0)), moving: P.corner('br') }),
      ['Так же поднимите правый клапан вторым ухом.', 'Fold the right flap up into the second ear in the same way.'],
      ['Два уха одинаковые и смотрят в разные стороны.', 'The two ears match and point to opposite sides.'],
    ),
    st(turnOver(), ['Переверните модель, и с этой стороны будет видна морда лисы с острым носом внизу.', 'Turn the model over: this side shows the fox face with its pointed nose at the bottom.']),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: {
    flat: {
      silhouette: [[0.5, -0.2071], [0.1464, 0.1464], [0.1684, 0.1684], [0.2062, 0.6002], [0.3859, 0.3859], [0.5, 0.5], [0.6141, 0.3859], [0.7938, 0.6002], [0.8316, 0.1684], [0.8536, 0.1464]],
      tol: 0.01,
    },
  },
};

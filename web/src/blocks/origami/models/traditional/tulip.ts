// The flat tulip head: a triangle with both side corners folded up past the
// top edge so that they cross. Traditional (Gilad database, "Tulip").
//
// The triangle is the paper half x + y ≤ 1 with the bottom corner at paper
// (0, 0). Each side corner folds up along a crease from that bottom corner
// at 30° to its side: the creases end on the top edge at the paper points
// (0.366, 0.634) and (0.634, 0.366). A corner then lands 15° past the vertical
// on the other side, at (0.759, 0.759) and (0.241, 0.759) of the frame.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const K = 1 / (0.5 + Math.sqrt(3) / 2);
const A = 0.5 * K;
const B = (Math.sqrt(3) / 2) * K;

export const tulip: ModelDef = {
  id: 'origami.model.tulip',
  title: bi('Тюльпан', 'Tulip'),
  blurb: bi('Плоская головка тюльпана из треугольника: два лепестка заходят друг за друга, и цветок готов за три складки.', 'A flat tulip head from a triangle: two petals cross each other, and the flower is done in three folds.'),
  origin: traditional('Традиционная модель без известного автора.', 'A traditional model with no known author.', []),
  catalog: { category: 'traditional', tags: ['flower', 'tulip', 'spring', 'first'], occasions: ['children', 'birthday'], sheets: 1, techniques: ['origami.valley'] },
  paper: { shape: 'square', sizeCm: [7.5, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 10,
  steps: [
    st(rotate({ deg: 45 }), ['Положите квадрат белой стороной вверх и поверните его углом к себе.', 'Lay the square white side up and turn it with a corner towards you.']),
    st(
      valley({ line: L.diag('b'), moving: P.corner('tr') }),
      ['Опустите верхний угол на нижний и сложите лист пополам.', 'Bring the top corner down onto the bottom corner and fold the sheet in half.'],
      ['Получился треугольник вершиной вниз, длинный сгиб лежит сверху.', 'You have a triangle pointing down, with the long fold along the top.'],
    ),
    st(
      valley({ line: L.through(P.corner('bl'), P.paper(A, B)), moving: P.corner('tl') }),
      ['Поднимите левый угол вверх так, чтобы он вышел за верхний край правее середины.', 'Fold the left corner up so that it rises above the top edge, to the right of the middle.'],
      ['Сгиб начинается в нижнем углу, а лепесток наклонён вправо.', 'The fold starts at the bottom corner, and the petal leans to the right.'],
      [[valley({ line: L.through(P.corner('bl'), P.paper(0.5, 0.5)), moving: P.corner('tl') }), 'Сгиб прошёл по середине, и угол лёг на правый угол: получился узкий треугольник, а не лепесток. Сгиб должен идти левее середины.', 'The fold ran along the middle, and the corner landed on the right corner: you have a narrow triangle, not a petal. The fold must run left of the middle.']],
    ),
    st(
      valley({ line: L.through(P.corner('bl'), P.paper(B, A)), moving: P.corner('br') }),
      ['Так же поднимите правый угол, чтобы он лёг поверх левого и наклонился влево.', 'Fold the right corner up in the same way, over the left one, leaning to the left.'],
      ['Два лепестка заходят друг за друга, и вверху между ними видна выемка.', 'The two petals cross each other, with a notch between them at the top.'],
    ),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: {
    flat: { silhouette: [[0.5, -0.2071], [0.7588, 0.7588], [0.5, 0.6094], [0.2412, 0.7588]], tol: 0.01 },
  },
};

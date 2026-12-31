// The dog face: a triangle with both side corners folded down as ears and
// the tip of the front layer folded up as the nose. Traditional (Gilad
// database, "Dog face").
//
// The triangle is the paper half x + y ≤ 1 under the other half, bottom corner
// at paper (0, 0). An ear crease runs from the top edge at paper (0.401, 0.599)
// (frame x = 0.36) down to the left side at paper (0, 0.7449), so the left
// corner hangs down to frame (−0.0045, 0.0656); the right ear mirrors it.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

export const dogFace: ModelDef = {
  id: 'origami.model.dog-face',
  title: bi('Морда собаки', 'Dog face'),
  blurb: bi('Морда с висячими ушами из треугольника, на которой потом можно нарисовать глаза и нос.', 'A face with floppy ears from a triangle: draw the eyes and the nose afterwards.'),
  origin: traditional('Традиционная модель без известного автора.', 'A traditional model with no known author.', []),
  catalog: { category: 'traditional', tags: ['dog', 'animal', 'face', 'first'], occasions: ['children'], sheets: 1, techniques: ['origami.valley'] },
  paper: { shape: 'square', sizeCm: [10, 20], front: 'paper.brown', back: 'paper.white', kinds: ['kami'] },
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
      valley({ line: L.through(P.paper(0.401, 0.599), P.paper(0, 0.7449)), moving: P.corner('tl') }),
      ['Опустите левый угол вниз, чтобы получилось висячее ухо: сгиб идёт от верхнего края чуть левее середины к левой стороне.', 'Fold the left corner down into a floppy ear: the fold runs from the top edge, a little left of the middle, to the left side.'],
      ['Ухо свисает вниз и немного выступает за левый край морды.', 'The ear hangs down and sticks out a little past the left edge of the face.'],
      [[valley({ line: L.through(P.paper(0.25, 0.75), P.paper(0, 0.5)), moving: P.corner('tl') }), 'Сгиб начался слишком близко к углу, и ухо вышло маленьким и торчит внутрь. Начните сгиб ближе к середине верхнего края.', 'The fold started too close to the corner, and the ear came out small and points inwards. Start the fold nearer the middle of the top edge.']],
    ),
    st(
      valley({ line: L.through(P.paper(0.599, 0.401), P.paper(0.7449, 0)), moving: P.corner('br') }),
      ['Так же опустите правый угол.', 'Fold the right corner down in the same way.'],
      ['Оба уха одинаковые и свисают по сторонам.', 'Both ears match and hang at the sides.'],
    ),
    st(
      valley({ line: L.through(P.paper(0.88, 1), P.paper(1, 0.88)), moving: P.corner('tr') }),
      ['Поднимите кончик переднего слоя внизу, и получится нос.', 'Fold up the tip of the front layer at the bottom: this is the nose.'],
      ['Нижний кончик переднего слоя загнут вверх, а задний слой остался на месте.', 'The tip of the front layer is folded up, and the back layer stays in place.'],
    ),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: {
    flat: { silhouette: [[-0.0268, 0.3197], [0.36, 0.5], [0.64, 0.5], [1.0268, 0.3197], [1.0045, 0.0656], [0.8987, 0.1916], [0.5, -0.2071], [0.1013, 0.1916], [-0.0045, 0.0656]], tol: 0.01 },
  },
};

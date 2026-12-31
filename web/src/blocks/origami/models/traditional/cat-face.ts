// The cat face: a triangle with both side corners folded up as pointed ears
// and the tip of the front layer folded up as the chin. Traditional (Gilad
// database, "Cat face").
//
// An ear crease runs from the top edge at paper (0.1818, 0.8182) (frame
// x = 0.05) at 67.5° down to the left side at paper (0, 0.3793); the left
// corner rises to frame (0.2318, 0.6818). The right ear mirrors it.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

export const catFace: ModelDef = {
  id: 'origami.model.cat-face',
  title: bi('Морда кошки', 'Cat face'),
  blurb: bi('Морда с острыми ушами: те же три складки, что у собаки, только уши поднимаются вверх.', 'A face with pointed ears: the same three folds as the dog, only the ears go up.'),
  origin: traditional('Традиционная модель без известного автора.', 'A traditional model with no known author.', []),
  catalog: { category: 'traditional', tags: ['cat', 'animal', 'face', 'first'], occasions: ['children'], sheets: 1, techniques: ['origami.valley'] },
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
      valley({ line: L.through(P.paper(0.1818, 0.8182), P.paper(0, 0.3793)), moving: P.corner('tl') }),
      ['Поднимите левый угол вверх острым ухом: сгиб идёт от верхнего края у самого угла круто вниз к левой стороне.', 'Fold the left corner up into a pointed ear: the fold runs from the top edge, close to the corner, steeply down to the left side.'],
      ['Ухо торчит вверх над верхним краем и наклонено к середине.', 'The ear points up above the top edge and leans towards the middle.'],
      [[valley({ line: L.through(P.paper(0.401, 0.599), P.paper(0, 0.7449)), moving: P.corner('tl') }), 'Угол ушёл вниз, и получилось висячее ухо, как у собаки. Сгиб должен идти круто вниз от верхнего края у угла.', 'The corner went down, giving a floppy ear like the dog’s. The fold must run steeply down from the top edge near the corner.']],
    ),
    st(
      valley({ line: L.through(P.paper(0.8182, 0.1818), P.paper(0.3793, 0)), moving: P.corner('br') }),
      ['Так же поднимите правый угол.', 'Fold the right corner up in the same way.'],
      ['Два уха одинаковой высоты, между ними прямой верхний край.', 'The two ears are the same height, with the straight top edge between them.'],
    ),
    st(
      valley({ line: L.through(P.paper(0.85, 1), P.paper(1, 0.85)), moving: P.corner('tr') }),
      ['Поднимите кончик переднего слоя внизу, и получится подбородок.', 'Fold up the tip of the front layer at the bottom: this is the chin.'],
      ['Нижний кончик переднего слоя загнут вверх, а задний слой остался на месте.', 'The tip of the front layer is folded up, and the back layer stays in place.'],
    ),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: {
    flat: { silhouette: [[0.05, 0.5], [0.2318, 0.6818], [0.2318, 0.5], [0.7682, 0.5], [0.7682, 0.6818], [0.95, 0.5], [0.7682, 0.0611], [0.5, -0.2071], [0.2318, 0.0611]], tol: 0.01 },
  },
};

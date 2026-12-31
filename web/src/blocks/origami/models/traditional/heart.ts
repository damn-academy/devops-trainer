// The heart: a diamond with the top corner folded to the centre, the bottom
// corner folded up to the new top edge, both halves of the bottom edge
// folded up along the centre line, and the corners blunted on the back.
// Traditional (Gilad database, "Heart").
//
// Frame after the 45° turn: the top corner folds to the centre along
// y = 0.8536; the bottom corner folds up to (0.5, 0.8536) along y = 0.3232,
// which is the paper line through (0.375, 0.375); the halves of that bottom
// edge fold up along the paper lines y = 0.375 and x = 0.375. Seen from the
// back, the two lobes reach y = 1.0303; one fold along y = 0.9303 blunts both
// lobes and two folds along x = 0.1281 and x = 0.8719 blunt the side corners.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, turnOver, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

export const heart: ModelDef = {
  id: 'origami.model.heart',
  title: bi('Сердце', 'Heart'),
  blurb: bi('Плоское сердце для открытки: восемь складок, и на лицевой стороне не видно ни одного края.', 'A flat heart for a card: eight folds, with no edges showing on the front.'),
  origin: traditional('Традиционная модель без известного автора.', 'A traditional model with no known author.', []),
  catalog: { category: 'traditional', tags: ['heart', 'love', 'card'], occasions: ['valentine', 'wedding', 'birthday'], sheets: 1, techniques: ['origami.valley', 'origami.turn-over'] },
  paper: { shape: 'square', sizeCm: [7.5, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 10,
  steps: [
    st(rotate({ deg: 45 }), ['Положите квадрат цветной стороной вверх и поверните его углом к себе, как ромб.', 'Lay the square coloured side up and turn it with a corner towards you, like a diamond.']),
    st(
      valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') }),
      ['Опустите верхний угол в центр квадрата.', 'Fold the top corner down to the centre of the square.'],
      ['Верхний угол лежит точно в центре, а сверху получился горизонтальный край.', 'The top corner lies exactly at the centre, and there is a level edge at the top.'],
    ),
    st(
      valley({ line: O2(P.corner('bl'), P.paper(0.75, 0.75)), moving: P.corner('bl') }),
      ['Поднимите нижний угол к середине верхнего края.', 'Fold the bottom corner up to the middle of the top edge.'],
      ['Нижний угол касается верхнего края точно посередине, и внизу теперь горизонтальный сгиб.', 'The bottom corner touches the top edge exactly in the middle, and there is now a level fold at the bottom.'],
      [[valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') }), 'Нижний угол дошёл только до центра, и сердце выйдет низким и широким. Угол должен коснуться верхнего края.', 'The bottom corner only reached the centre, and the heart will come out short and wide. The corner must touch the top edge.']],
    ),
    st(
      valley({ line: L.through(P.paper(0.375, 0.375), P.paper(0.8, 0.375)), moving: P.paper(0.6389, 0.0732) }),
      ['Поднимите правую половину нижнего края так, чтобы она легла вдоль вертикальной середины.', 'Fold the right half of the bottom edge up so that it lies along the vertical middle.'],
      ['Сгиб начинается внизу посередине, а правая часть встала вверх и вышла за верхний край.', 'The fold starts at the middle of the bottom, and the right part now stands up past the top edge.'],
    ),
    st(
      valley({ line: L.through(P.paper(0.375, 0.375), P.paper(0.375, 0.8)), moving: P.paper(0.0732, 0.6389) }),
      ['Так же поднимите левую половину.', 'Fold the left half up in the same way.'],
      ['Внизу острый угол, а сверху две одинаковые вершины с выемкой между ними.', 'There is a sharp point at the bottom and two matching peaks at the top with a notch between them.'],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(
      valley({ line: L.now([0, 0.9303], [1, 0.9303]), moving: P.now(0.3232, 1.02), layers: 'all' }),
      ['Загните обе верхние вершины вниз одной горизонтальной складкой.', 'Fold both top peaks down with one level fold.'],
      ['Вершины стали плоскими, и выемка между ними осталась.', 'The peaks are now flat, and the notch between them is still there.'],
    ),
    st(
      [valley({ line: L.now([0.1281, 0.8352], [0.1281, 0.6952]), moving: P.now(0.07, 0.7652), layers: 'all' }), valley({ line: L.now([0.8719, 0.8352], [0.8719, 0.6952]), moving: P.now(0.93, 0.7652), layers: 'all' })],
      ['Загните внутрь боковые углы слева и справа.', 'Fold the side corners in on the left and on the right.'],
      ['Бока сердца стали ровными и вертикальными.', 'The sides of the heart are now straight and upright.'],
    ),
    st(turnOver(), ['Переверните модель, и на лицевой стороне сердца не будет видно ни одного края.', 'Turn the model over: no edges show on the front of the heart.']),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: {
    flat: { silhouette: [[0.1281, 0.6951], [0.1281, 0.8352], [0.2232, 0.9303], [0.4233, 0.9303], [0.5, 0.8536], [0.5767, 0.9303], [0.7768, 0.9303], [0.8719, 0.8352], [0.8719, 0.6951], [0.5, 0.3232]], tol: 0.01 },
  },
};

// Piglet (pig): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { pleat, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const pig: ModelDef = {
  id: 'origami.model.pig',
  title: bi('Поросёнок', 'Piglet'),
  blurb: bi('Мордочка поросёнка: уши свисают вперёд, а внизу торчит плоский пятачок.', 'A piglet’s face: the ears hang forward, and a flat snout sticks out below.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['pig', 'face', 'farm'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.pleat'] },
  paper: square('paper.pink', ['kami'], [15, 25], 'paper.white'),
  difficulty: 2,
  minutes: 8,
  designNote: designNote(
    'Вариант курса: голова из треугольника, уши сложены от макушки к боковому краю по линии, которая задаёт их наклон, а нос сделан гармошкой на переднем слое. Положение каждой линии подобрано на симуляторе курса, а форма проверена тестом складываемости.',
    'A course variant: a head from a triangle, with the ears folded from the top of the head to the side edge along a line that sets their slant, and the nose made as a pleat on the front layer. Every line was placed on the course simulator, and the shape is checked by the fold test.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.2634, 0.2104), P.paper(0.3376, 0.0371)), moving: BL }), valley({ line: O1(P.paper(0.7896, 0.7366), P.paper(0.9629, 0.6623)), moving: TR })],
      say: bi('Сложите левый и правый углы вниз долиной: складка идёт от макушки к боковому краю, а углы ложатся на мордочку. Так получается голова с ушами, которые свисают вперёд.', 'Valley-fold the left and right corners down: the crease runs from the top of the head to the side edge, and the corners land on the face. This gives a head with ears that hang forward.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.2634, 0.2104), P.paper(0.3376, 0.0371)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [pleat({ moving: BR, lineA: O1(P.paper(0.7591, 0.0803), P.paper(0.9197, 0.2409)), lineB: O1(P.paper(0.9036, 0.0321), P.paper(0.9679, 0.0964)) })],
      say: bi('Сложите нижний угол только переднего слоя гармошкой: по верхней линии долиной вверх, по нижней, ближе к углу, горой назад. Задний слой остаётся на месте, а гармошка делает пятачок.', 'Pleat the bottom corner of the front layer only: valley-fold it up along the upper line and mountain-fold it back along the lower line, nearer the corner. The back layer stays where it is, and the pleat makes the snout.'),
      check: bi('Задний слой по-прежнему заканчивается острым углом, а на переднем видна ступенька с ровным краем.', 'The back layer still ends in a sharp corner, and the front layer shows a step with a straight edge.'),
    },
  ],
  expect: { flat: { silhouette: [[0.8571, 0.5000], [0.1429, 0.5000], [0.0429, 0.2500], [0.5000, -0.2071], [0.9572, 0.2500]] } },
};

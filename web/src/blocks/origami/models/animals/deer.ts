// Roe deer (deer): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { pleat, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const deer: ModelDef = {
  id: 'origami.model.deer',
  title: bi('Косуля', 'Roe deer'),
  blurb: bi('Косуля с ушами, расставленными в стороны, и тонкой мордочкой.', 'A roe deer with ears set out to the sides and a slender face.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['deer', 'face', 'forest'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.pleat'] },
  paper: square('paper.brown', ['kami'], [15, 25], 'paper.white'),
  difficulty: 2,
  minutes: 10,
  designNote: designNote(
    'Вариант курса: голова из треугольника, уши сложены от макушки к боковому краю по линии, которая задаёт их наклон, а нос сделан гармошкой на переднем слое. Положение каждой линии подобрано на симуляторе курса, а форма проверена тестом складываемости.',
    'A course variant: a head from a triangle, with the ears folded from the top of the head to the side edge along a line that sets their slant, and the nose made as a pleat on the front layer. Every line was placed on the course simulator, and the shape is checked by the fold test.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.2772, 0.1923), P.paper(0.5148, 0.0339)), moving: BL }), valley({ line: O1(P.paper(0.8077, 0.7228), P.paper(0.9661, 0.4852)), moving: TR })],
      say: bi('Сложите левый и правый углы вверх долиной: складка идёт от макушки к боковому краю, а углы ложатся выше макушки. Так получается голова с ушами, расставленными в стороны.', 'Valley-fold the left and right corners up: the crease runs from the top of the head to the side edge, and the corners land above the top of the head. This gives a head with ears set out to the sides.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.2772, 0.1923), P.paper(0.5148, 0.0339)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [pleat({ moving: BR, lineA: O1(P.paper(0.9288, 0.0237), P.paper(0.9763, 0.0712)), lineB: O1(P.paper(0.9715, 0.0095), P.paper(0.9905, 0.0285)) })],
      say: bi('Сложите нижний угол только переднего слоя гармошкой: по верхней линии долиной вверх, по нижней, ближе к углу, горой назад. Задний слой остаётся на месте, а гармошка делает нос.', 'Pleat the bottom corner of the front layer only: valley-fold it up along the upper line and mountain-fold it back along the lower line, nearer the corner. The back layer stays where it is, and the pleat makes the nose.'),
      check: bi('Задний слой по-прежнему заканчивается острым углом, а на переднем видна ступенька с ровным краем.', 'The back layer still ends in a sharp corner, and the front layer shows a step with a straight edge.'),
    },
  ],
  expect: { flat: { silhouette: [[0.6424, 0.5000], [0.3576, 0.5000], [0.4082, 0.6231], [0.1129, 0.5000], [0.1929, 0.1000], [0.5000, -0.2071], [0.8071, 0.1000], [0.8871, 0.5000], [0.5918, 0.6231]] } },
};

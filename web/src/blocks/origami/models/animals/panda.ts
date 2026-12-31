// Panda (panda): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, pleat, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const panda: ModelDef = {
  id: 'origami.model.panda',
  title: bi('Панда', 'Panda'),
  blurb: bi('Белая морда панды с чёрными ушами и носом: их даёт изнанка двухцветной бумаги.', 'A white panda face with black ears and nose, which come from the back of two-colour paper.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['panda', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.pleat'] },
  paper: square('paper.white', ['kami'], [15, 25], 'paper.black'),
  difficulty: 2,
  minutes: 12,
  designNote: designNote(
    'Вариант курса: голова из треугольника, уши сложены от макушки к боковому краю по линии, которая задаёт их наклон, а нос сделан гармошкой на переднем слое. Положение каждой линии подобрано на симуляторе курса, а форма проверена тестом складываемости.',
    'A course variant: a head from a triangle, with the ears folded from the top of the head to the side edge along a line that sets their slant, and the nose made as a pleat on the front layer. Every line was placed on the course simulator, and the shape is checked by the fold test.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.1945, 0.1202), P.paper(0.4419, 0.0212)), moving: BL }), valley({ line: O1(P.paper(0.8798, 0.8055), P.paper(0.9788, 0.558)), moving: TR })],
      say: bi('Сложите левый и правый углы вверх долиной: складка идёт от макушки к боковому краю, а углы ложатся выше макушки. Так получается голова с чёрными ушами.', 'Valley-fold the left and right corners up: the crease runs from the top of the head to the side edge, and the corners land above the top of the head. This gives a head with black ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.1945, 0.1202), P.paper(0.4419, 0.0212)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [mountain({ line: O1(P.paper(0.6379, 0.6177), P.paper(0.7956, 0.9472)), moving: BL }), mountain({ line: O1(P.paper(0.3823, 0.3621), P.paper(0.0528, 0.2044)), moving: TR })],
      say: bi('Отогните кончики ушей назад горой, совсем немного: острые углы уйдут за ухо, и уши станут округлыми.', 'Mountain-fold the tips of the ears behind, just a little: the sharp corners go behind the ear, and the ears become rounded.'),
      check: bi('Кончики обоих ушей срезаны одинаково и спрятаны сзади.', 'The tips of both ears are cut off by the same amount and tucked behind.'),
    },
    {
      do: [pleat({ moving: BR, lineA: O1(P.paper(0.7803, 0.0732), P.paper(0.9268, 0.2197)), lineB: O1(P.paper(0.9121, 0.0293), P.paper(0.9707, 0.0879)) })],
      say: bi('Сложите нижний угол только переднего слоя гармошкой: по верхней линии долиной вверх, по нижней, ближе к углу, горой назад. Задний слой остаётся на месте, а гармошка делает чёрный нос.', 'Pleat the bottom corner of the front layer only: valley-fold it up along the upper line and mountain-fold it back along the lower line, nearer the corner. The back layer stays where it is, and the pleat makes the black nose.'),
      check: bi('Задний слой по-прежнему заканчивается острым углом, а на переднем видна ступенька с ровным краем.', 'The back layer still ends in a sharp corner, and the front layer shows a step with a straight edge.'),
    },
  ],
  expect: { flat: { silhouette: [[0.8656, 0.5000], [0.1344, 0.5000], [0.1321, 0.5938], [0.0901, 0.6020], [-0.0071, 0.5000], [0.1429, 0.1500], [0.5000, -0.2071], [0.8572, 0.1501], [1.0071, 0.5000], [0.9099, 0.6020], [0.8679, 0.5937]] } },
};

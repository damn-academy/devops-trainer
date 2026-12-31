// Bear (bear): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, pleat, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const bear: ModelDef = {
  id: 'origami.model.bear',
  title: bi('Медведь', 'Bear'),
  blurb: bi('Медведь с маленькими круглыми ушами и широкой мордой; из влажной бумаги морда получается объёмной.', 'A bear with small round ears and a wide muzzle; from damp paper the muzzle turns out rounded.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['bear', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.pleat', 'origami.wet-folding', 'origami.shaping'] },
  paper: square('paper.brown', ['elephant-hide', 'kami'], [15, 25], 'paper.white'),
  difficulty: 3,
  minutes: 15,
  designNote: designNote(
    'Вариант курса: голова из треугольника, уши сложены от макушки к боковому краю по линии, которая задаёт их наклон, а нос сделан гармошкой на переднем слое. Положение каждой линии подобрано на симуляторе курса, а форма проверена тестом складываемости.',
    'A course variant: a head from a triangle, with the ears folded from the top of the head to the side edge along a line that sets their slant, and the nose made as a pleat on the front layer. Every line was placed on the course simulator, and the shape is checked by the fold test.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.2277, 0.1322), P.paper(0.5643, 0.0233)), moving: BL }), valley({ line: O1(P.paper(0.8678, 0.7723), P.paper(0.9767, 0.4357)), moving: TR })],
      say: bi('Сложите левый и правый углы вверх долиной: складка идёт от макушки к боковому краю, а углы ложатся выше макушки. Так получается голова с маленькими ушами.', 'Valley-fold the left and right corners up: the crease runs from the top of the head to the side edge, and the corners land above the top of the head. This gives a head with small ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.2277, 0.1322), P.paper(0.5643, 0.0233)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [mountain({ line: O1(P.paper(0.9176, 0.9788), P.paper(0.9228, 0.9381)), moving: BL }), mountain({ line: O1(P.paper(0.0212, 0.0824), P.paper(0.0619, 0.0772)), moving: TR })],
      say: bi('Отогните кончики ушей назад горой, совсем немного: острые углы уйдут за ухо, и уши станут округлыми.', 'Mountain-fold the tips of the ears behind, just a little: the sharp corners go behind the ear, and the ears become rounded.'),
      check: bi('Кончики обоих ушей срезаны одинаково и спрятаны сзади.', 'The tips of both ears are cut off by the same amount and tucked behind.'),
    },
    {
      do: [pleat({ moving: BR, lineA: O1(P.paper(0.7803, 0.0732), P.paper(0.9268, 0.2197)), lineB: O1(P.paper(0.9121, 0.0293), P.paper(0.9707, 0.0879)) })],
      say: bi('Сложите нижний угол только переднего слоя гармошкой: по верхней линии долиной вверх, по нижней, ближе к углу, горой назад. Задний слой остаётся на месте, а гармошка делает нос.', 'Pleat the bottom corner of the front layer only: valley-fold it up along the upper line and mountain-fold it back along the lower line, nearer the corner. The back layer stays where it is, and the pleat makes the nose.'),
      check: bi('Задний слой по-прежнему заканчивается острым углом, а на переднем видна ступенька с ровным краем.', 'The back layer still ends in a sharp corner, and the front layer shows a step with a straight edge.'),
    },
  ],
  final: {
    shaping: [{ kind: 'bend', line: O1(P.corner('tl'), P.center()), angle: 25 }],
    view: { yaw: 20, pitch: 15 },
  },
  expect: { flat: { silhouette: [[0.8296, 0.5000], [0.1704, 0.5000], [0.1516, 0.6168], [0.0985, 0.6185], [0.0129, 0.5000], [0.2428, 0.0501], [0.5000, -0.2071], [0.7572, 0.0501], [0.9871, 0.5000], [0.9015, 0.6185], [0.8484, 0.6168]] } },
};

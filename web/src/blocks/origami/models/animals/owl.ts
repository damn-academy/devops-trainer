// Owl (owl): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { pleat, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const owl: ModelDef = {
  id: 'origami.model.owl',
  title: bi('Сова', 'Owl'),
  blurb: bi('Сова с перьевыми ушками и коротким клювом; из влажной бумаги грудка получается выпуклой.', 'An owl with feather tufts and a short beak; from damp paper the chest bulges out.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['owl', 'bird', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.pleat', 'origami.wet-folding', 'origami.shaping'] },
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
      do: [valley({ line: O1(P.paper(0.2457, 0.1503), P.paper(0.5675, 0.0265)), moving: BL }), valley({ line: O1(P.paper(0.8497, 0.7543), P.paper(0.9735, 0.4325)), moving: TR })],
      say: bi('Сложите левый и правый углы вверх долиной: складка идёт от макушки к боковому краю, а углы ложатся выше макушки. Так получается голова с перьевыми ушками.', 'Valley-fold the left and right corners up: the crease runs from the top of the head to the side edge, and the corners land above the top of the head. This gives a head with feather tufts.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.2457, 0.1503), P.paper(0.5675, 0.0265)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [pleat({ moving: BR, lineA: O1(P.paper(0.7273, 0.0909), P.paper(0.9091, 0.2727)), lineB: O1(P.paper(0.8909, 0.0364), P.paper(0.9636, 0.1091)) })],
      say: bi('Сложите нижний угол только переднего слоя гармошкой: по верхней линии долиной вверх, по нижней, ближе к углу, горой назад. Задний слой остаётся на месте, а гармошка делает клюв.', 'Pleat the bottom corner of the front layer only: valley-fold it up along the upper line and mountain-fold it back along the lower line, nearer the corner. The back layer stays where it is, and the pleat makes the beak.'),
      check: bi('Задний слой по-прежнему заканчивается острым углом, а на переднем видна ступенька с ровным краем.', 'The back layer still ends in a sharp corner, and the front layer shows a step with a straight edge.'),
    },
  ],
  final: {
    shaping: [{ kind: 'bend', line: O1(P.corner('tl'), P.center()), angle: 25 }],
    view: { yaw: 20, pitch: 15 },
  },
  expect: { flat: { silhouette: [[0.7800, 0.5000], [0.2200, 0.5000], [0.2105, 0.6856], [0.0429, 0.5000], [0.2429, 0.0500], [0.5000, -0.2071], [0.7571, 0.0500], [0.9571, 0.5000], [0.7895, 0.6856]] } },
};

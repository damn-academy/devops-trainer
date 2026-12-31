// Fennec fox (fennec): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { pleat, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const fennec: ModelDef = {
  id: 'origami.model.fennec',
  title: bi('Фенек', 'Fennec fox'),
  blurb: bi('Маленькая пустынная лисичка с огромными ушами.', 'A small desert fox with enormous ears.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['fennec', 'fox', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.pleat'] },
  paper: square('paper.yellow', ['kami'], [15, 25], 'paper.white'),
  difficulty: 2,
  minutes: 10,
  designNote: designNote(
    'Голову складывают из треугольника. Уши отгибают по линии от макушки к боковому краю, и наклон этой линии задаёт их форму, а нос делают складкой-молнией на переднем слое.',
    'The head is folded from a triangle. The ears are folded along a line from the top of the head to the side edge, and the slant of that line sets their shape; the nose is a pleat in the front layer.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.3267, 0.2164), P.paper(0.6633, 0.0382)), moving: BL }), valley({ line: O1(P.paper(0.7836, 0.6733), P.paper(0.9618, 0.3367)), moving: TR })],
      say: bi('Согните левый и правый углы вверх долиной по линиям, которые идут от макушки к боковым краям, так чтобы углы легли выше макушки. Так получается голова с огромными ушами.', 'Valley-fold the left and right corners up along creases that run from the top of the head to the side edges, so that the corners land above the top of the head. This gives a head with enormous ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.3267, 0.2164), P.paper(0.6633, 0.0382)), moving: BL })], why: bi('Согнуто только одно ухо. Согните второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [pleat({ moving: BR, lineA: O1(P.paper(0.9606, 0.0131), P.paper(0.9869, 0.0394)), lineB: O1(P.paper(0.9843, 0.0052), P.paper(0.9948, 0.0157)) })],
      say: bi('Сложите нижний угол переднего слоя складкой-молнией: согните его вверх долиной по верхней линии, а затем отогните обратно вниз горой по нижней линии, ближе к углу. Задний слой остаётся на месте, а складка-молния образует нос.', 'Pleat the bottom corner of the front layer only: valley-fold it up along the upper line and mountain-fold it back along the lower line, nearer the corner. The back layer stays where it is, and the pleat makes the nose.'),
      check: bi('Задний слой по-прежнему заканчивается острым углом, а на переднем видна ступенька с ровным краем.', 'The back layer still ends in a sharp corner, and the front layer shows a step with a straight edge.'),
    },
  ],
  expect: { flat: { silhouette: [[0.5879, 0.5000], [0.4121, 0.5000], [0.4507, 0.7024], [0.1529, 0.5000], [0.3129, -0.0200], [0.5000, -0.2071], [0.6871, -0.0200], [0.8471, 0.5000], [0.5493, 0.7024]] } },
};

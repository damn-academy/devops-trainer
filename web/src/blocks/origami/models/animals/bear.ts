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
  catalog: { category: 'animals', tags: ['bear', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.pleat', 'origami.wet-folding'] },
  paper: square('paper.brown', ['elephant-hide', 'kami'], [15, 25], 'paper.white'),
  difficulty: 3,
  minutes: 15,
  designNote: designNote(
    'Голову складывают из треугольника. Уши отгибают по линии от макушки к боковому краю, и наклон этой линии задаёт их форму, а нос делают складкой-молнией на переднем слое.',
    'The head is folded from a triangle. The ears are folded along a line from the top of the head to the side edge, and the slant of that line sets their shape; the nose is a pleat in the front layer.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.2277, 0.1322), P.paper(0.5643, 0.0233)), moving: BL }), valley({ line: O1(P.paper(0.8678, 0.7723), P.paper(0.9767, 0.4357)), moving: TR })],
      say: bi('Согните левый и правый углы вверх долиной по линиям, которые идут от макушки к боковым краям, так чтобы углы легли выше макушки. Так получается голова с маленькими ушами.', 'Valley-fold the left and right corners up along creases that run from the top of the head to the side edges, so that the corners land above the top of the head. This gives a head with small ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.2277, 0.1322), P.paper(0.5643, 0.0233)), moving: BL })], why: bi('Согнуто только одно ухо. Согните второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [mountain({ line: O1(P.paper(0.9176, 0.9788), P.paper(0.9228, 0.9381)), moving: BL }), mountain({ line: O1(P.paper(0.0212, 0.0824), P.paper(0.0619, 0.0772)), moving: TR })],
      say: bi('Отогните самые кончики ушей назад горой, чтобы острые углы ушли за уши и уши стали округлыми.', 'Mountain-fold the very tips of the ears behind, so that the sharp corners go behind the ears and the ears become rounded.'),
      check: bi('Кончики обоих ушей отогнуты одинаково и спрятаны сзади.', 'The tips of both ears are folded behind by the same amount.'),
    },
    {
      do: [pleat({ moving: BR, lineA: O1(P.paper(0.7803, 0.0732), P.paper(0.9268, 0.2197)), lineB: O1(P.paper(0.9121, 0.0293), P.paper(0.9707, 0.0879)) })],
      say: bi('Сложите нижний угол переднего слоя складкой-молнией: согните его вверх долиной по верхней линии, а затем отогните обратно вниз горой по нижней линии, ближе к углу. Задний слой остаётся на месте, а складка-молния образует нос.', 'Pleat the bottom corner of the front layer only: valley-fold it up along the upper line and mountain-fold it back along the lower line, nearer the corner. The back layer stays where it is, and the pleat makes the nose.'),
      check: bi('Задний слой по-прежнему заканчивается острым углом, а на переднем видна ступенька с ровным краем.', 'The back layer still ends in a sharp corner, and the front layer shows a step with a straight edge.'),
    },
  ],
  expect: { flat: { silhouette: [[0.8296, 0.5000], [0.1704, 0.5000], [0.1516, 0.6168], [0.0985, 0.6185], [0.0129, 0.5000], [0.2428, 0.0501], [0.5000, -0.2071], [0.7572, 0.0501], [0.9871, 0.5000], [0.9015, 0.6185], [0.8484, 0.6168]] } },
};

// Elephant (elephant): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr');

export const elephant: ModelDef = {
  id: 'origami.model.elephant',
  title: bi('Слон', 'Elephant'),
  blurb: bi('Голова слона: огромные уши закрывают щёки, а подбородок вытягивается в хобот.', 'An elephant’s head: huge ears cover the cheeks, and the chin stretches into a trunk.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['elephant', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.grey', ['kami'], [15, 25], 'paper.white'),
  difficulty: 2,
  minutes: 6,
  designNote: designNote(
    'Вариант курса: голова из треугольника, уши сложены от макушки к боковому краю по линии, которая задаёт их наклон, а подбородок оставлен острым. Положение каждой линии подобрано на симуляторе курса, а форма проверена тестом складываемости.',
    'A course variant: a head from a triangle, with the ears folded from the top of the head to the side edge along a line that sets their slant, and the chin left pointed. Every line was placed on the course simulator, and the shape is checked by the fold test.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.3536, 0.3005), P.paper(0.3536, 0.053)), moving: BL }), valley({ line: O1(P.paper(0.6995, 0.6464), P.paper(0.947, 0.6464)), moving: TR })],
      say: bi('Сложите левый и правый углы вниз долиной: складка идёт от макушки к боковому краю, а углы ложатся на мордочку. Так получается голова с огромными ушами.', 'Valley-fold the left and right corners down: the crease runs from the top of the head to the side edge, and the corners land on the face. This gives a head with huge ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.3536, 0.3005), P.paper(0.3536, 0.053)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
  ],
  expect: { flat: { silhouette: [[0.9571, 0.2500], [0.7070, 0.5000], [0.2930, 0.5000], [0.0429, 0.2500], [0.5000, -0.2071]] } },
};

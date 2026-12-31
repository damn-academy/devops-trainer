// Wolf (wolf): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const wolf: ModelDef = {
  id: 'origami.model.wolf',
  title: bi('Волк', 'Wolf'),
  blurb: bi('Мордочка волка с широко поставленными ушами и тупым подбородком.', 'A wolf’s face with wide-set ears and a blunt chin.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['wolf', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.grey', ['kami'], [15, 25], 'paper.white'),
  difficulty: 2,
  minutes: 8,
  designNote: designNote(
    'Вариант курса: голова из треугольника, уши сложены от макушки к боковому краю по линии, которая задаёт их наклон, а подбородок загнут вверх обоими слоями. Положение каждой линии подобрано на симуляторе курса, а форма проверена тестом складываемости.',
    'A course variant: a head from a triangle, with the ears folded from the top of the head to the side edge along a line that sets their slant, and the chin folded up through both layers. Every line was placed on the course simulator, and the shape is checked by the fold test.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.2744, 0.1683), P.paper(0.6307, 0.0297)), moving: BL }), valley({ line: O1(P.paper(0.8317, 0.7256), P.paper(0.9703, 0.3692)), moving: TR })],
      say: bi('Сложите левый и правый углы вверх долиной: складка идёт от макушки к боковому краю, а углы ложатся выше макушки. Так получается голова с широко поставленными ушами.', 'Valley-fold the left and right corners up: the crease runs from the top of the head to the side edge, and the corners land above the top of the head. This gives a head with wide-set ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.2744, 0.1683), P.paper(0.6307, 0.0297)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [valley({ line: O1(P.paper(0.9076, 0.0308), P.paper(0.9692, 0.0924)), moving: BR, layers: 'all' })],
      say: bi('Загните подбородок вверх долиной сразу обоими слоями по горизонтальной линии. Получится подбородок.', 'Valley-fold the chin up through both layers at once along a horizontal line. This makes the chin.'),
      check: bi('Внизу вместо острого угла ровный край, и оба слоя загнуты вместе.', 'Instead of a sharp corner there is a straight edge at the bottom, and both layers are folded together.'),
    },
  ],
  expect: { flat: { silhouette: [[0.7289, 0.5000], [0.2711, 0.5000], [0.2621, 0.7065], [0.0729, 0.5000], [0.2929, -0.0000], [0.4129, -0.1200], [0.5871, -0.1200], [0.7071, 0.0000], [0.9271, 0.5000], [0.7378, 0.7064]] } },
};

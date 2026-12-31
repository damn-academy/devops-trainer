// Cow (cow): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const cow: ModelDef = {
  id: 'origami.model.cow',
  title: bi('Корова', 'Cow'),
  blurb: bi('Корова с ушами, опущенными в стороны, и широкой мордой.', 'A cow with ears lowered to the sides and a broad muzzle.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['cow', 'face', 'farm'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.white', ['kami'], [15, 25], 'paper.black'),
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
      do: [valley({ line: O1(P.paper(0.3147, 0.2404), P.paper(0.4632, 0.0424)), moving: BL }), valley({ line: O1(P.paper(0.7596, 0.6853), P.paper(0.9576, 0.5368)), moving: TR })],
      say: bi('Сложите левый и правый углы вниз долиной: складка идёт от макушки к боковому краю, а углы ложатся на мордочку. Так получается голова с опущенными ушами.', 'Valley-fold the left and right corners down: the crease runs from the top of the head to the side edge, and the corners land on the face. This gives a head with lowered ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.3147, 0.2404), P.paper(0.4632, 0.0424)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [valley({ line: O1(P.paper(0.8015, 0.0662), P.paper(0.9338, 0.1985)), moving: BR, layers: 'all' })],
      say: bi('Загните подбородок вверх долиной сразу обоими слоями по горизонтальной линии. Получится морду.', 'Valley-fold the chin up through both layers at once along a horizontal line. This makes the muzzle.'),
      check: bi('Внизу вместо острого угла ровный край, и оба слоя загнуты вместе.', 'Instead of a sharp corner there is a straight edge at the bottom, and both layers are folded together.'),
    },
  ],
  expect: { flat: { silhouette: [[0.8071, 0.5000], [0.1929, 0.5000], [0.1429, 0.1500], [0.3128, -0.0199], [0.6872, -0.0199], [0.8571, 0.1500]] } },
};

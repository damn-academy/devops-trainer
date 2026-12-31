// Lion (lion): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const lion: ModelDef = {
  id: 'origami.model.lion',
  title: bi('Лев', 'Lion'),
  blurb: bi('Лев с маленькими круглыми ушами и широкой квадратной мордой.', 'A lion with small round ears and a broad square muzzle.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['lion', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.yellow', ['kami'], [15, 25], 'paper.white'),
  difficulty: 2,
  minutes: 10,
  designNote: designNote(
    'Вариант курса: голова из треугольника, уши сложены от макушки к боковому краю по линии, которая задаёт их наклон, а подбородок загнут вверх обоими слоями. Положение каждой линии подобрано на симуляторе курса, а форма проверена тестом складываемости.',
    'A course variant: a head from a triangle, with the ears folded from the top of the head to the side edge along a line that sets their slant, and the chin folded up through both layers. Every line was placed on the course simulator, and the shape is checked by the fold test.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.1824, 0.1082), P.paper(0.4398, 0.0191)), moving: BL }), valley({ line: O1(P.paper(0.8918, 0.8176), P.paper(0.9809, 0.5601)), moving: TR })],
      say: bi('Сложите левый и правый углы вверх долиной: складка идёт от макушки к боковому краю, а углы ложатся выше макушки. Так получается голова с маленькими круглыми ушами.', 'Valley-fold the left and right corners up: the crease runs from the top of the head to the side edge, and the corners land above the top of the head. This gives a head with small round ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.1824, 0.1082), P.paper(0.4398, 0.0191)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [mountain({ line: O1(P.paper(0.8922, 0.9747), P.paper(0.8945, 0.911)), moving: BL }), mountain({ line: O1(P.paper(0.0253, 0.1078), P.paper(0.089, 0.1055)), moving: TR })],
      say: bi('Отогните кончики ушей назад горой, совсем немного: острые углы уйдут за ухо, и уши станут округлыми.', 'Mountain-fold the tips of the ears behind, just a little: the sharp corners go behind the ear, and the ears become rounded.'),
      check: bi('Кончики обоих ушей срезаны одинаково и спрятаны сзади.', 'The tips of both ears are cut off by the same amount and tucked behind.'),
    },
    {
      do: [valley({ line: O1(P.paper(0.8334, 0.0555), P.paper(0.9445, 0.1666)), moving: BR, layers: 'all' })],
      say: bi('Загните подбородок вверх долиной сразу обоими слоями по горизонтальной линии. Получится широкую морду.', 'Valley-fold the chin up through both layers at once along a horizontal line. This makes the broad muzzle.'),
      check: bi('Внизу вместо острого угла ровный край, и оба слоя загнуты вместе.', 'Instead of a sharp corner there is a straight edge at the bottom, and both layers are folded together.'),
    },
  ],
  expect: { flat: { silhouette: [[0.8989, 0.5000], [0.1011, 0.5000], [0.0890, 0.6011], [0.0546, 0.6040], [-0.0271, 0.5000], [0.1430, 0.1499], [0.3430, -0.0501], [0.6570, -0.0501], [0.8571, 0.1500], [1.0271, 0.5000], [0.9452, 0.6042], [0.9110, 0.6013]] } },
};

// Beaver (beaver): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const beaver: ModelDef = {
  id: 'origami.model.beaver',
  title: bi('Бобр', 'Beaver'),
  blurb: bi('Бобр с маленькими ушами и широкой тупой мордой.', 'A beaver with small ears and a broad blunt muzzle.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['beaver', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.brown', ['kami'], [15, 25], 'paper.white'),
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
      do: [valley({ line: O1(P.paper(0.1326, 0.0902), P.paper(0.2563, 0.0159)), moving: BL }), valley({ line: O1(P.paper(0.9098, 0.8674), P.paper(0.9841, 0.7437)), moving: TR })],
      say: bi('Сложите левый и правый углы вверх долиной: складка идёт от макушки к боковому краю, а углы ложатся выше макушки. Так получается голова с маленькими ушами.', 'Valley-fold the left and right corners up: the crease runs from the top of the head to the side edge, and the corners land above the top of the head. This gives a head with small ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.1326, 0.0902), P.paper(0.2563, 0.0159)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [mountain({ line: O1(P.paper(0.3549, 0.2655), P.paper(0.8853, 0.3861)), moving: BL }), mountain({ line: O1(P.paper(0.7345, 0.6451), P.paper(0.6139, 0.1147)), moving: TR })],
      say: bi('Отогните кончики ушей назад горой, совсем немного: острые углы уйдут за ухо, и уши станут округлыми.', 'Mountain-fold the tips of the ears behind, just a little: the sharp corners go behind the ear, and the ears become rounded.'),
      check: bi('Кончики обоих ушей срезаны одинаково и спрятаны сзади.', 'The tips of both ears are cut off by the same amount and tucked behind.'),
    },
    {
      do: [valley({ line: O1(P.paper(0.7803, 0.0732), P.paper(0.9268, 0.2197)), moving: BR, layers: 'all' })],
      say: bi('Загните подбородок вверх долиной сразу обоими слоями по горизонтальной линии. Получится широкую морду.', 'Valley-fold the chin up through both layers at once along a horizontal line. This makes the broad muzzle.'),
      check: bi('Внизу вместо острого угла ровный край, и оба слоя загнуты вместе.', 'Instead of a sharp corner there is a straight edge at the bottom, and both layers are folded together.'),
    },
  ],
  expect: { flat: { silhouette: [[0.7071, 0.0000], [1.0072, 0.3001], [1.0570, 0.5000], [0.9551, 0.5543], [0.9336, 0.5408], [0.9461, 0.5000], [0.0539, 0.5000], [0.0664, 0.5408], [0.0449, 0.5543], [-0.0570, 0.5000], [-0.0072, 0.3001], [0.2929, 0.0000]] } },
};

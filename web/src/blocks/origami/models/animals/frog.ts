// Froglet (frog): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const frog: ModelDef = {
  id: 'origami.model.frog',
  title: bi('Лягушонок', 'Froglet'),
  blurb: bi('Широкая лягушачья голова с глазами-бугорками на макушке.', 'A wide frog’s head with bumps for eyes on top.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['frog', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.green', ['kami'], [15, 25], 'paper.white'),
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
      do: [valley({ line: O1(P.paper(0.1838, 0.1202), P.paper(0.3818, 0.0212)), moving: BL }), valley({ line: O1(P.paper(0.8798, 0.8161), P.paper(0.9788, 0.6181)), moving: TR })],
      say: bi('Сложите левый и правый углы вверх долиной: складка идёт от макушки к боковому краю, а углы ложатся выше макушки. Так получается голова с глазами-бугорками.', 'Valley-fold the left and right corners up: the crease runs from the top of the head to the side edge, and the corners land above the top of the head. This gives a head with bumps for eyes.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.1838, 0.1202), P.paper(0.3818, 0.0212)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [mountain({ line: O1(P.paper(0.4988, 0.4455), P.paper(0.8864, 0.6088)), moving: BL }), mountain({ line: O1(P.paper(0.5545, 0.5011), P.paper(0.3912, 0.1136)), moving: TR })],
      say: bi('Отогните кончики ушей назад горой, совсем немного: острые углы уйдут за ухо, и уши станут округлыми.', 'Mountain-fold the tips of the ears behind, just a little: the sharp corners go behind the ear, and the ears become rounded.'),
      check: bi('Кончики обоих ушей срезаны одинаково и спрятаны сзади.', 'The tips of both ears are cut off by the same amount and tucked behind.'),
    },
    {
      do: [valley({ line: O1(P.paper(0.7591, 0.0803), P.paper(0.9197, 0.2409)), moving: BR, layers: 'all' })],
      say: bi('Загните подбородок вверх долиной сразу обоими слоями по горизонтальной линии. Получится широкий рот.', 'Valley-fold the chin up through both layers at once along a horizontal line. This makes the wide mouth.'),
      check: bi('Внизу вместо острого угла ровный край, и оба слоя загнуты вместе.', 'Instead of a sharp corner there is a straight edge at the bottom, and both layers are folded together.'),
    },
  ],
  expect: { flat: { silhouette: [[0.7271, 0.0200], [0.9072, 0.2000], [1.0071, 0.5000], [0.8751, 0.5990], [0.8515, 0.5894], [0.8643, 0.5000], [0.1358, 0.5000], [0.1485, 0.5893], [0.1248, 0.5989], [-0.0071, 0.5000], [0.0929, 0.2000], [0.2729, 0.0200]] } },
};

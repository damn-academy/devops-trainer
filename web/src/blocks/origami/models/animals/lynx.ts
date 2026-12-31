// Lynx (lynx): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr'), BR = P.corner('br');

export const lynx: ModelDef = {
  id: 'origami.model.lynx',
  title: bi('Рысь', 'Lynx'),
  blurb: bi('Рысь с острыми ушами и широкими скулами.', 'A lynx with pointed ears and wide cheekbones.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['lynx', 'face', 'forest'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.brown', ['kami'], [15, 25], 'paper.white'),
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
      do: [valley({ line: O1(P.paper(0.2666, 0.1563), P.paper(0.6527, 0.0276)), moving: BL }), valley({ line: O1(P.paper(0.8437, 0.7334), P.paper(0.9724, 0.3473)), moving: TR })],
      say: bi('Сложите левый и правый углы вверх долиной: складка идёт от макушки к боковому краю, а углы ложатся выше макушки. Так получается голова с острыми ушами.', 'Valley-fold the left and right corners up: the crease runs from the top of the head to the side edge, and the corners land above the top of the head. This gives a head with pointed ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.2666, 0.1563), P.paper(0.6527, 0.0276)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [valley({ line: O1(P.paper(0.8864, 0.0379), P.paper(0.9621, 0.1136)), moving: BR, layers: 'all' })],
      say: bi('Загните подбородок вверх долиной сразу обоими слоями по горизонтальной линии. Получится подбородок.', 'Valley-fold the chin up through both layers at once along a horizontal line. This makes the chin.'),
      check: bi('Внизу вместо острого угла ровный край, и оба слоя загнуты вместе.', 'Instead of a sharp corner there is a straight edge at the bottom, and both layers are folded together.'),
    },
  ],
  expect: { flat: { silhouette: [[0.7613, 0.5000], [0.2387, 0.5000], [0.2090, 0.7080], [0.0529, 0.5000], [0.3130, -0.0201], [0.3929, -0.1000], [0.6071, -0.1000], [0.6870, -0.0201], [0.9471, 0.5000], [0.7910, 0.7080]] } },
};

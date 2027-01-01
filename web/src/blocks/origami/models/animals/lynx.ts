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
    'Голову складывают из треугольника. Уши отгибают по линии от макушки к боковому краю, и наклон этой линии задаёт их форму, а подбородок подгибают вверх сразу через оба слоя.',
    'The head is folded from a triangle. The ears are folded along a line from the top of the head to the side edge, and the slant of that line sets their shape; the chin is folded up through both layers at once.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.2666, 0.1563), P.paper(0.6527, 0.0276)), moving: BL }), valley({ line: O1(P.paper(0.8437, 0.7334), P.paper(0.9724, 0.3473)), moving: TR })],
      say: bi('Согните левый и правый углы вверх долиной по линиям, которые идут от макушки к боковым краям, так чтобы углы легли выше макушки. Так получается голова с острыми ушами.', 'Valley-fold the left and right corners up along creases that run from the top of the head to the side edges, so that the corners land above the top of the head. This gives a head with pointed ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.2666, 0.1563), P.paper(0.6527, 0.0276)), moving: BL })], why: bi('Согнуто только одно ухо. Согните второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [valley({ line: O1(P.paper(0.8864, 0.0379), P.paper(0.9621, 0.1136)), moving: BR, layers: 'all' })],
      say: bi('Согните нижний угол головы вверх долиной по горизонтальной линии сразу через оба слоя, чтобы подбородок стал тупым.', 'Valley-fold the bottom corner of the head up along a horizontal line through both layers at once, so that the chin becomes blunt.'),
      check: bi('Внизу вместо острого угла теперь ровный край, и оба слоя согнуты вместе.', 'Instead of a sharp corner there is a straight edge at the bottom, and both layers are folded together.'),
    },
  ],
  expect: { flat: { silhouette: [[0.7613, 0.5000], [0.2387, 0.5000], [0.2090, 0.7080], [0.0529, 0.5000], [0.3130, -0.0201], [0.3929, -0.1000], [0.6071, -0.1000], [0.6870, -0.0201], [0.9471, 0.5000], [0.7910, 0.7080]] } },
};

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
    'Голову складывают из треугольника. Уши отгибают по линии от макушки к боковому краю, и наклон этой линии задаёт их форму, а подбородок подгибают вверх сразу через оба слоя.',
    'The head is folded from a triangle. The ears are folded along a line from the top of the head to the side edge, and the slant of that line sets their shape; the chin is folded up through both layers at once.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.2744, 0.1683), P.paper(0.6307, 0.0297)), moving: BL }), valley({ line: O1(P.paper(0.8317, 0.7256), P.paper(0.9703, 0.3692)), moving: TR })],
      say: bi('Согните левый и правый углы вверх долиной по линиям, которые идут от макушки к боковым краям, так чтобы углы легли выше макушки. Так получается голова с широко поставленными ушами.', 'Valley-fold the left and right corners up along creases that run from the top of the head to the side edges, so that the corners land above the top of the head. This gives a head with wide-set ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.2744, 0.1683), P.paper(0.6307, 0.0297)), moving: BL })], why: bi('Согнуто только одно ухо. Согните второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [valley({ line: O1(P.paper(0.9076, 0.0308), P.paper(0.9692, 0.0924)), moving: BR, layers: 'all' })],
      say: bi('Согните нижний угол головы вверх долиной по горизонтальной линии сразу через оба слоя, чтобы подбородок стал тупым.', 'Valley-fold the bottom corner of the head up along a horizontal line through both layers at once, so that the chin becomes blunt.'),
      check: bi('Внизу вместо острого угла теперь ровный край, и оба слоя согнуты вместе.', 'Instead of a sharp corner there is a straight edge at the bottom, and both layers are folded together.'),
    },
  ],
  expect: { flat: { silhouette: [[0.7289, 0.5000], [0.2711, 0.5000], [0.2621, 0.7065], [0.0729, 0.5000], [0.2929, -0.0000], [0.4129, -0.1200], [0.5871, -0.1200], [0.7071, 0.0000], [0.9271, 0.5000], [0.7378, 0.7064]] } },
};

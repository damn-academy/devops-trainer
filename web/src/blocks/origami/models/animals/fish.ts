// Fish (fish): package P5, category animals. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, pleat, rotate } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { KITE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr');

export const fish: ModelDef = {
  id: 'origami.model.fish',
  title: bi('Рыбка', 'Fish'),
  blurb: bi('Плоская рыбка с хвостом-ступенькой и округлой головой.', 'A flat fish with a stepped tail and a rounded head.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['fish', 'sea'], occasions: ['children'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.orange'),
  difficulty: 2,
  minutes: 10,
  designNote: designNote(
    'Модель придумана для курса: острый конец воздушного змея сложен ступенькой в хвост, тупой конец спрятан назад.',
    'Designed for the course: the sharp end of a kite base is pleated into a tail, and the blunt end is tucked behind.',
  ),
  steps: [
    ...KITE,
    {
      do: [pleat({ moving: BL, lineA: O1(P.paper(0.1305, 0.45), P.paper(0.45, 0.1305)), lineB: O1(P.paper(0.0812, 0.28), P.paper(0.28, 0.0812)), layers: 'all' })],
      say: bi('Сложите острый конец гармошкой через все слои: долиной по верхней линии к широкому концу и горой обратно по нижней. Кончик, который выступает из-за ступеньки, станет хвостом.', 'Pleat the sharp end through all layers: valley-fold it toward the wide end along the upper line and mountain-fold it back along the lower one. The tip that sticks out from behind the step becomes the tail.'),
      check: bi('Хвост выступает из-за ступеньки, и все слои сложены вместе.', 'The tail sticks out from behind the step, and all layers are folded together.'),
    },
    {
      do: [mountain({ line: O1(P.paper(0.7666, 0.9588), P.paper(0.9588, 0.7666)), moving: TR, layers: 'all' }), rotate({ deg: -45 })],
      say: bi('Отведите тупой угол назад горой: голова станет округлой. Поверните рыбку так, чтобы хвост оказался слева, а голова справа.', 'Mountain-fold the blunt corner behind: the head becomes rounded. Turn the fish so that the tail is on the left and the head on the right.'),
      check: bi('Спереди ровный срез.', 'There is a straight cut at the front.'),
    },
  ],
  expect: { flat: { silhouette: [[0.9743, 0.7874], [0.7543, 1.0074], [0.2043, 0.7796], [0.2043, 0.6388], [0.0943, 0.5932], [0.2043, 0.5476], [0.2043, 0.4068], [0.7543, 0.1790], [0.9743, 0.3990]] } },
};

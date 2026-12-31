// The preliminary base folded from the flat sheet, shared by the exam models that
// start from it (exam-crested-tit, exam-hare, exam-diamond-sink). The models do not
// use('origami.base.preliminary'), so they do not depend on how the engine's base
// lies after use(): the steps below are part of each model's own sequence.
//
// The sheet lies white side up. Seen from that side the diagonals are mountains and
// the midlines are valleys; the collapse brings the four corners together, the
// centre of the sheet becomes the closed point, and each visible face of the base
// is one quarter of the sheet.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, foldUnfold } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const PRELIMINARY_STEPS: ModelDef['steps'] = [
  {
    do: [
      foldUnfold({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl'), as: 'mountain' }),
      foldUnfold({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), as: 'mountain' }),
    ],
    say: bi(
      'Положите лист белой стороной вверх и сложите горой обе диагонали, каждый раз совмещая противоположные углы за листом и разворачивая лист обратно.',
      'Lay the sheet white side up and mountain-fold both diagonals, each time bringing opposite corners together behind the sheet and unfolding again.',
    ),
    check: bi('Обе диагонали — горы: если смотреть на белую сторону, они выступают к вам гребнем.', 'Both diagonals are mountains: seen from the white side, they stand towards you as ridges.'),
  },
  {
    do: [
      foldUnfold({ line: O3(L.edge('bottom'), L.edge('top')), moving: P.corner('bl'), as: 'valley' }),
      foldUnfold({ line: O3(L.edge('left'), L.edge('right')), moving: P.corner('bl'), as: 'valley' }),
    ],
    say: bi(
      'Сложите долиной обе средние линии: нижний край к верхнему и левый край к правому, разворачивая лист после каждой складки.',
      'Valley-fold both midlines, bottom edge to top edge and left edge to right edge, unfolding after each fold.',
    ),
    check: bi('Средние линии — долины, диагонали — горы, и все четыре складки проходят через центр листа.', 'The midlines are valleys, the diagonals mountains, and all four creases pass through the centre of the sheet.'),
  },
  {
    do: [collapse({ creases: 'all-existing' })],
    say: bi(
      'Сведите все четыре угла листа вместе, давая складкам сложиться самим: средние линии уходят внутрь, диагонали становятся краями. Получится маленький квадрат, открытый с одной стороны, — предварительная базовая форма.',
      'Bring all four corners of the sheet together and let the creases fold by themselves: the midlines go inside, the diagonals become edges. You get a small square open at one end, the preliminary base.',
    ),
    check: bi('Квадрат вчетверо меньше листа, все четыре угла листа сошлись в открытом конце, а центр листа стал закрытой вершиной.', 'The square is a quarter of the sheet, all four corners meet at the open end, and the centre of the sheet is the closed point.'),
  },
];

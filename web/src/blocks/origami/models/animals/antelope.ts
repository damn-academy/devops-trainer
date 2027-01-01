// Antelope (antelope): package P5, pass 2. An antelope's head seen from the
// front, folded from the bird base like the horse and the horned heads (shared
// steps in _horned.ts): the narrow lower flaps rise as long straight horns in a
// V, dark from the back of the paper, and the wide flaps hang down as a long
// narrow face. It replaces the roe deer of the first pass.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use } from '../../../../engine/fold/ops';
import { NARROW_LOWER, TURN_HEAD, hornsStep, muzzleStep } from './_horned';
import { courseOrigin, designNote2, square } from './_kit';

export const antelope: ModelDef = {
  id: 'origami.model.antelope',
  title: bi('Антилопа', 'Antelope'),
  blurb: bi('Голова антилопы анфас: длинная узкая морда и два прямых тёмных рога, расходящихся вверх.', 'An antelope’s head seen from the front: a long narrow face and two straight dark horns spreading upward.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['antelope', 'face', 'horns', 'savanna'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse'] },
  paper: square('paper.kraft', ['kami', 'kraft'], [15, 25], 'paper.black'),
  difficulty: 3,
  minutes: 15,
  designNote: designNote2(
    'Антилопу узнают по двум прямым рогам, которые расходятся вверх, и по длинной узкой морде. Голову складывают из базовой формы «птица», как головы лошади и быка: узкие клапаны выворачивают вверх обратными складками, и они становятся длинными рогами тёмного цвета, а широкие клапаны образуют морду.',
    'An antelope is recognised by its two straight horns spreading upward and by its long narrow face. The head is folded from the bird base, like the horse’s and the bull’s heads: the narrow flaps are reverse-folded upward into long dark horns, and the wide flaps form the face.',
  ),
  steps: [
    use('origami.base.bird'),
    ...NARROW_LOWER,
    hornsStep(
      0.5,
      0.75,
      bi('Отведите оба узких клапана в стороны и вверх внутренней обратной складкой: раскройте клапан, вдавите его по линии сгиба между слоями и снова прижмите слои друг к другу. Клапаны встанут косо вверх и покажут тёмную сторону бумаги, а потом станут рогами.', 'Inside-reverse fold both narrow flaps outwards and up: open each flap, push it in between its layers along the crease and close it again. The flaps stand slanting upward, show the dark side of the paper and will become the horns.'),
      bi('Оба рога одинаковой длины и расходятся под одним углом.', 'Both horns are the same length and spread at the same angle.'),
    ),
    {
      ...TURN_HEAD,
      say: bi('Поверните модель вверх ногами: рога окажутся наверху, а широкие клапаны повиснут вниз и станут длинной мордой.', 'Turn the model upside down: the horns go to the top, and the wide flaps hang down and become the long face.'),
    },
    muzzleStep(0.15),
  ],
  expect: { flat: { silhouette: [[0.272, 0.1632], [0.3844, 0.4346], [0.3508, 0.6035], [0.2879, 0.699], [0.5747, 0.8964], [0.25, 0.7566], [-0.0747, 0.8964], [0.2121, 0.699], [0.1492, 0.6035], [0.1156, 0.4346], [0.228, 0.1632]] } },
};

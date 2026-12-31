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
    'Модель придумана для курса во втором проходе и заменила косулю: голову косули из треугольника зритель принимал за лисью или кошачью мордочку, а ветвистые рога из одного узкого клапана не складываются, и голова с прямыми рогами читалась как антилопа. Поэтому модель стала антилопой. Голова складывается из базовой формы «птица», как головы лошади и быка: узкие клапаны выворачиваются вверх обратными складками и становятся длинными рогами, которые показывают тёмную сторону бумаги, а широкие клапаны дают длинную узкую морду. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'Designed for the course in the second pass to replace the roe deer: viewers took the roe deer’s head from a triangle for a fox’s or a cat’s face, branched antlers cannot be folded from one narrow flap, and a head with straight horns read as an antelope. So the model became an antelope. The head folds from the bird base, like the horse’s and the bull’s heads: the narrow flaps are reverse-folded upward into long horns that show the dark side of the paper, and the wide flaps give a long narrow face. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    use('origami.base.bird'),
    ...NARROW_LOWER,
    hornsStep(
      0.5,
      0.75,
      bi('Выверните оба узких клапана наружу и вверх обратной складкой внутрь: раскройте клапан, продавите его по линии между слоями и снова сложите. Клапаны встанут косо вверх и покажут тёмную сторону бумаги, это будущие рога.', 'Inside-reverse fold both narrow flaps outwards and up: open each flap, push it between its layers along the line and close it again. The flaps stand slanting upward and show the dark side of the paper; they will be the horns.'),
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

// Horse (horse): package P5, pass 2. A horse's head seen from the front, folded
// from the bird base like the horned heads (shared steps in _horned.ts): the
// narrow lower flaps stand up as short pointed ears, and the wide flaps hang
// down as a long face with a blunt muzzle.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use } from '../../../../engine/fold/ops';
import { NARROW_LOWER, TURN_HEAD, hornsStep, muzzleStep } from './_horned';
import { courseOrigin, designNote2, square } from './_kit';

export const horse: ModelDef = {
  id: 'origami.model.horse',
  title: bi('Лошадь', 'Horse'),
  blurb: bi('Голова лошади анфас: длинная узкая морда с тупым концом и два острых уха, поднятых над лбом.', 'A horse’s head seen from the front: a long narrow face with a blunt muzzle and two pointed ears raised above the forehead.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['horse', 'face', 'farm'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse'] },
  paper: square('paper.brown', ['kami'], [15, 25], 'paper.black'),
  difficulty: 3,
  minutes: 15,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе: прежняя голова из треугольника была короткой и широкой, и зритель видел в ней лису или кошку. Теперь голова складывается из базовой формы «птица», как головы быка и коровы, но узкие клапаны поднимаются почти вертикально и остаются короткими острыми ушами, а широкие клапаны дают морду втрое длиннее её ширины, какой бывает только лошадиная. Внутренняя сторона ушей показывает второй цвет бумаги. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'Designed for the course in the second pass: the earlier head from a triangle was short and wide, and viewers took it for a fox or a cat. The head now folds from the bird base, like the bull’s and the cow’s heads, but the narrow flaps rise almost upright and stay as short pointed ears, while the wide flaps give a face three times as long as it is wide, which only a horse has. The inner side of the ears shows the second colour of the paper. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    use('origami.base.bird'),
    ...NARROW_LOWER,
    hornsStep(
      0.35,
      0.75,
      bi('Выверните оба узких клапана наружу и вверх обратной складкой внутрь: раскройте клапан, продавите его по линии между слоями и снова сложите. Клапаны встанут косо вверх, это будущие уши.', 'Inside-reverse fold both narrow flaps outwards and up: open each flap, push it between its layers along the line and close it again. The flaps stand slanting upward; they will be the ears.'),
      bi('Оба уха одинаковой длины и расходятся под одним углом.', 'Both ears are the same length and spread at the same angle.'),
    ),
    {
      ...TURN_HEAD,
      say: bi('Поверните модель вверх ногами: уши окажутся наверху, а широкие клапаны повиснут вниз и станут длинной мордой.', 'Turn the model upside down: the ears go to the top, and the wide flaps hang down and become the long face.'),
      check: bi('Уши торчат вверху, а морда вытянута вниз и сужается к концу.', 'The ears stick up at the top, and the face stretches downward and narrows towards its end.'),
    },
    {
      ...muzzleStep(0.2),
      say: bi('Отогните нижний кончик морды назад через все слои: морда станет тупой, как у лошади.', 'Fold the lower tip of the face behind through every layer: the muzzle becomes blunt, like a horse’s.'),
    },
  ],
  expect: { flat: { silhouette: [[0.2793, 0.0322], [0.3844, 0.2859], [0.3508, 0.4548], [0.2721, 0.6572], [0.4172, 0.8964], [0.25, 0.714], [0.0828, 0.8964], [0.2279, 0.6572], [0.1492, 0.4548], [0.1156, 0.2859], [0.2207, 0.0322]] } },
};

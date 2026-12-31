// Bull (bull): package P5, pass 2. A bull's head seen from the front, folded
// from the bird base: the narrow lower flaps become long horns with turned-up
// tips, and the wide flaps hang down as the face (shared steps in _horned.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use } from '../../../../engine/fold/ops';
import { NARROW_LOWER, TURN_HEAD, hornsStep, muzzleStep, pollStep, tipsStep } from './_horned';
import { square } from './_kit';

export const bull: ModelDef = {
  id: 'origami.model.bull',
  title: bi('Бык', 'Bull'),
  blurb: bi('Голова быка анфас: длинная морда и широко расставленные рога с загнутыми вверх концами.', 'A bull’s head seen from the front: a long face and wide-set horns with upturned tips.'),
  origin: { kind: 'course', note: bi('Модель курса damn.academy.', 'A damn.academy course model.'), sources: [] },
  catalog: { category: 'animals', tags: ['bull', 'face', 'farm', 'horns'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.outside-reverse'] },
  paper: square('paper.black', ['kami', 'kraft'], [20, 30], 'paper.dark-grey'),
  difficulty: 3,
  minutes: 20,
  designNote: bi(
    'Модель придумана для курса во втором проходе по животным. Голова складывается из базовой формы «птица», но смотрит на зрителя анфас: узкие нижние клапаны выворачиваются наружу обратными складками, как шея и хвост журавля, и становятся рогами, концы рогов поднимаются наружными обратными складками, а широкие клапаны после поворота модели повисают вниз и образуют длинную морду. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'Designed for the course in the second pass over the animals. The head is folded from the bird base but faces the viewer: the narrow lower flaps are reverse-folded outwards, like the neck and tail of the crane, and become the horns, the tips of the horns are raised by outside reverse folds, and once the model is turned upside down the wide flaps hang down as the long face. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    use('origami.base.bird'),
    ...NARROW_LOWER,
    hornsStep(
      0.66,
      0.86,
      bi('Выверните оба узких клапана наружу обратной складкой внутрь: раскройте клапан, продавите его по линии между слоями и снова сложите. Клапаны лягут почти горизонтально, это будущие рога.', 'Inside-reverse fold both narrow flaps outwards: open each flap, push it between its layers along the line and close it again. The flaps lie almost horizontally; they will be the horns.'),
      bi('Оба клапана торчат в стороны на одной высоте и одинаковой длины.', 'Both flaps stick out sideways at the same height and are the same length.'),
    ),
    tipsStep(
      0.25,
      0.2,
      true,
      bi('Загните концы рогов наружной обратной складкой: оберните кончик каждого клапана вокруг него самого по линии.', 'Outside-reverse fold the tips of the horns: wrap the tip of each flap around itself along the line.'),
      bi('Кончики обоих рогов загнуты одинаково и смотрят в одну сторону.', 'The tips of both horns are bent the same way and point in the same direction.'),
    ),
    TURN_HEAD,
    muzzleStep(0.15),
    pollStep(0.79),
  ],
  expect: { flat: { silhouette: [[0.272,0.4162],[0.3833,0.685],[0.5399,0.6867],[0.5813,0.7141],[0.5938,0.7706],[0.611,0.7314],[0.598,0.79],[0.5853,0.79],[0.5541,0.7192],[0.3713,0.7534],[0.3656,0.7821],[0.3576,0.79],[0.1424,0.79],[0.1344,0.7821],[0.1287,0.7534],[-0.0541,0.7192],[-0.0853,0.79],[-0.098,0.79],[-0.111,0.7314],[-0.0938,0.7706],[-0.0813,0.7141],[-0.0399,0.6867],[0.1167,0.685],[0.228,0.4162]] } },
};

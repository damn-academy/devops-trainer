// Cow (cow): package P5, pass 2. A cow's head seen from the front, folded from
// the bird base like the bull, with shorter horns and white paper whose black
// back shows as a patch (shared steps in _horned.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use } from '../../../../engine/fold/ops';
import { NARROW_LOWER, TURN_HEAD, hornsStep, muzzleStep, pollStep, tipsStep } from './_horned';
import { square } from './_kit';

export const cow: ModelDef = {
  id: 'origami.model.cow',
  title: bi('Корова', 'Cow'),
  blurb: bi('Белая корова анфас: длинная морда, рога с загнутыми концами и чёрное пятно на одном роге.', 'A white cow seen from the front: a long face, horns with turned-up tips and a black patch on one horn.'),
  origin: { kind: 'course', note: bi('Модель курса damn.academy.', 'A damn.academy course model.'), sources: [] },
  catalog: { category: 'animals', tags: ['cow', 'face', 'farm', 'horns'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.outside-reverse'] },
  paper: square('paper.white', ['kami'], [20, 30], 'paper.black'),
  difficulty: 3,
  minutes: 20,
  designNote: bi(
    'Модель придумана для курса во втором проходе по животным и складывается так же, как бык, но рога у неё короче, а бумага белая с чёрной изнанкой, которая выходит наружу пятном на одном роге. Голова складывается из базовой формы «птица», но смотрит на зрителя анфас: узкие нижние клапаны выворачиваются наружу обратными складками, как шея и хвост журавля, и становятся рогами, концы рогов поднимаются наружными обратными складками, а широкие клапаны после поворота модели повисают вниз и образуют длинную морду. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'Designed for the course in the second pass over the animals and folded like the bull, but with shorter horns and white paper whose black back comes out as a patch on one horn. The head is folded from the bird base but faces the viewer: the narrow lower flaps are reverse-folded outwards, like the neck and tail of the crane, and become the horns, the tips of the horns are raised by outside reverse folds, and once the model is turned upside down the wide flaps hang down as the long face. Every fold was placed on the course engine and checked by the fold test.',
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
      0.3,
      0.25,
      true,
      bi('Загните концы рогов наружной обратной складкой: оберните кончик каждого клапана вокруг него самого по линии.', 'Outside-reverse fold the tips of the horns: wrap the tip of each flap around itself along the line.'),
      bi('Кончики обоих рогов загнуты одинаково и смотрят в одну сторону.', 'The tips of both horns are bent the same way and point in the same direction.'),
    ),
    TURN_HEAD,
    muzzleStep(0.15),
    pollStep(0.79),
  ],
  expect: { flat: { silhouette: [[0.272,0.4162],[0.3833,0.685],[0.5045,0.6863],[0.5468,0.7199],[0.5547,0.6875],[0.5504,0.79],[0.5298,0.79],[0.5143,0.7266],[0.3713,0.7534],[0.3656,0.7821],[0.3576,0.79],[0.1424,0.79],[0.1344,0.7821],[0.1287,0.7534],[-0.0143,0.7266],[-0.0298,0.79],[-0.0504,0.79],[-0.0547,0.6875],[-0.0468,0.7199],[-0.0045,0.6863],[0.1167,0.685],[0.228,0.4162]] } },
};

// Cow (cow): package P5, pass 2. A cow's head seen from the front, folded from
// the bird base like the bull, with shorter horns and white paper whose black
// back shows as a patch (shared steps in _horned.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use } from '../../../../engine/fold/ops';
import { NARROW_LOWER, TURN_HEAD, hornsStep, muzzleStep, tipsStep } from './_horned';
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
    'Корову складывают так же, как быка, но рога у неё короче, а бумага белая с чёрной изнанкой, которая выходит наружу пятном на одном роге. Голову складывают из базовой формы «птица», и она смотрит на зрителя анфас: узкие нижние клапаны выворачивают наружу обратными складками, как шею и хвост журавля, и они становятся рогами. Концы рогов поднимают наружными обратными складками, а широкие клапаны после поворота модели повисают вниз и образуют длинную морду.',
    'The cow is folded like the bull, but with shorter horns and white paper whose black back comes out as a patch on one horn. The head is folded from the bird base and faces the viewer: the narrow lower flaps are reverse-folded outwards, like the neck and tail of the crane, and become the horns. The tips of the horns are raised by outside reverse folds, and once the model is turned upside down, the wide flaps hang down as the long face.',
  ),
  steps: [
    use('origami.base.bird'),
    ...NARROW_LOWER,
    hornsStep(
      0.66,
      0.86,
      bi('Отведите оба узких клапана в стороны внутренней обратной складкой: раскройте клапан, вдавите его по линии сгиба между слоями и снова прижмите слои друг к другу. Клапаны лягут почти горизонтально и потом станут рогами.', 'Inside-reverse fold both narrow flaps outwards: open each flap, push it in between its layers along the crease and close it again. The flaps lie almost horizontally and will become the horns.'),
      bi('Оба клапана одинаковой длины и торчат в стороны на одной высоте.', 'Both flaps stick out sideways at the same height and are the same length.'),
    ),
    tipsStep(
      0.3,
      0.25,
      true,
      bi('Загните концы рогов наружной обратной складкой: раскройте кончик каждого рога и выверните его слои наружу, обернув их вокруг рога.', 'Outside-reverse fold the tips of the horns: open the tip of each horn and wrap its layers outwards around the horn.'),
      bi('Кончики обоих рогов загнуты одинаково и смотрят в одну сторону.', 'The tips of both horns are bent the same way and point in the same direction.'),
    ),
    TURN_HEAD,
    muzzleStep(0.15),
  ],
  expect: { flat: { silhouette: [[0.272,0.4162],[0.3844,0.6876],[0.3656,0.7821],[0.3287,0.8186],[0.5143,0.8534],[0.5547,0.6875],[0.5474,0.8596],[0.5045,0.8937],[0.25,0.8964],[-0.0045,0.8937],[-0.0474,0.8596],[-0.0547,0.6875],[-0.0143,0.8534],[0.1713,0.8186],[0.1344,0.7821],[0.1156,0.6876],[0.228,0.4162]] } },
};

// Sheep (sheep): package P5, pass 2. A ram's head seen from the front, folded
// from the bird base: the horns bend down and their tips curl back, the way
// a ram's horns curl round its ears (shared steps in _horned.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use } from '../../../../engine/fold/ops';
import { NARROW_LOWER, TURN_HEAD, hornsStep, muzzleStep, pollStep, tipsStep } from './_horned';
import { square } from './_kit';

export const sheep: ModelDef = {
  id: 'origami.model.sheep',
  title: bi('Баран', 'Ram'),
  blurb: bi('Голова барана анфас: узкая белая морда и рога, которые загибаются вниз и закручиваются обратно.', 'A ram’s head seen from the front: a narrow white face and horns that bend down and curl back.'),
  origin: { kind: 'course', note: bi('Модель курса damn.academy.', 'A damn.academy course model.'), sources: [] },
  catalog: { category: 'animals', tags: ['sheep', 'ram', 'face', 'farm', 'horns'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.outside-reverse'] },
  paper: square('paper.white', ['kami'], [20, 30], 'paper.grey'),
  difficulty: 3,
  minutes: 20,
  designNote: bi(
    'Модель придумана для курса во втором проходе по животным и складывается так же, как бык, но рога барана после первой обратной складки идут вниз, а двумя следующими складками их концы закручиваются, как рога вокруг ушей у настоящего барана. Голова складывается из базовой формы «птица», но смотрит на зрителя анфас: узкие нижние клапаны выворачиваются наружу обратными складками, как шея и хвост журавля, и становятся рогами, концы рогов поднимаются наружными обратными складками, а широкие клапаны после поворота модели повисают вниз и образуют длинную морду. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'Designed for the course in the second pass over the animals and folded like the bull, but after the first reverse fold the ram’s horns go down, and two more folds curl their tips, the way a real ram’s horns curl round its ears. The head is folded from the bird base but faces the viewer: the narrow lower flaps are reverse-folded outwards, like the neck and tail of the crane, and become the horns, the tips of the horns are raised by outside reverse folds, and once the model is turned upside down the wide flaps hang down as the long face. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    use('origami.base.bird'),
    ...NARROW_LOWER,
    hornsStep(
      0.62,
      0.7,
      bi('Выверните оба узких клапана наружу обратной складкой внутрь: раскройте клапан, продавите его по линии между слоями и снова сложите. Клапаны разойдутся в стороны, это будущие рога.', 'Inside-reverse fold both narrow flaps outwards: open each flap, push it between its layers along the line and close it again. The flaps spread sideways; they will be the horns.'),
      bi('Оба клапана торчат в стороны на одной высоте и одинаковой длины.', 'Both flaps stick out sideways at the same height and are the same length.'),
    ),
    tipsStep(
      0.3,
      0.4,
      false,
      bi('Загните концы рогов обратной складкой внутрь: продавите кончик каждого рога между его слоями по линии.', 'Inside-reverse fold the ends of the horns: push the tip of each horn between its layers along the line.'),
      bi('Оба рога согнуты посередине на один и тот же угол.', 'Both horns are bent in the middle by the same angle.'),
    ),
    tipsStep(
      0.15,
      0.1,
      true,
      bi('Закрутите самые кончики рогов наружной обратной складкой: оберните кончик вокруг рога по линии.', 'Curl the very tips of the horns with an outside reverse fold: wrap each tip around the horn along the line.'),
      bi('Кончики загнуты назад, и каждый рог похож на крючок.', 'The tips are bent back, and each horn looks like a hook.'),
    ),
    TURN_HEAD,
    muzzleStep(0.15),
    pollStep(0.79),
  ],
  expect: { flat: { silhouette: [[0.272,0.3879],[0.3844,0.6593],[0.3709,0.7269],[0.3963,0.7238],[0.4699,0.777],[0.4896,0.768],[0.511,0.692],[0.5056,0.7607],[0.4851,0.79],[0.4415,0.79],[0.3685,0.7566],[0.364,0.762],[0.3584,0.79],[0.1416,0.79],[0.136,0.762],[0.1315,0.7566],[0.0585,0.79],[0.0149,0.79],[-0.0056,0.7607],[-0.011,0.692],[0.0104,0.768],[0.0301,0.777],[0.1037,0.7238],[0.1291,0.7269],[0.1156,0.6593],[0.228,0.3879]] } },
};

// Bull (bull): package P5, pass 3. A bull's head seen from the front, folded
// from the bird base: the narrow lower flaps become long light horns that spread
// up and out, and the wide flaps hang down as a short broad face (shared steps
// in _horned.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use } from '../../../../engine/fold/ops';
import { NARROW_LOWER, TURN_HEAD, hornsStep, muzzleStep } from './_horned';
import { square } from './_kit';

export const bull: ModelDef = {
  id: 'origami.model.bull',
  title: bi('Бык', 'Bull'),
  blurb: bi('Голова быка анфас: тёмная тупая морда и два длинных светлых рога, которые расходятся вверх и в стороны.', 'A bull’s head seen from the front: a dark blunt face and two long light horns that spread up and out.'),
  origin: { kind: 'course', note: bi('Модель курса damn.academy.', 'A damn.academy course model.'), sources: [] },
  catalog: { category: 'animals', tags: ['bull', 'face', 'farm', 'horns'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.colour-change'] },
  paper: square('paper.brown', ['kami', 'kraft'], [20, 30], 'paper.ivory'),
  difficulty: 3,
  minutes: 20,
  designNote: bi(
    'Голову быка складывают из базовой формы «птица», и она смотрит на зрителя анфас. Узкие нижние клапаны выворачивают наружу обратными складками, как шею и хвост журавля, и они становятся рогами, которые поднимаются вверх и в стороны. Обратная складка открывает изнанку бумаги, поэтому рога получаются светлыми на коричневой голове. Нижнюю треть морды отгибают назад, и морда становится короткой и тупой.',
    'The bull’s head is folded from the bird base and faces the viewer. The narrow lower flaps are reverse-folded outwards, like the neck and tail of the crane, and become horns that rise up and out. The reverse fold shows the back of the paper, so the horns come out light on a brown head. The lower third of the face is folded behind, so the muzzle becomes short and blunt.',
  ),
  steps: [
    use('origami.base.bird'),
    ...NARROW_LOWER,
    hornsStep(
      0.55,
      0.82,
      bi('Отведите оба узких клапана в стороны внутренней обратной складкой: раскройте клапан, вдавите его по линии сгиба между слоями и снова прижмите слои друг к другу. Клапаны разойдутся вниз и в стороны, покажут светлую изнанку бумаги и потом станут рогами.', 'Inside-reverse fold both narrow flaps outwards: open each flap, push it in between its layers along the crease and close it again. The flaps spread down and out, show the light back of the paper and will become the horns.'),
      bi('Оба светлых клапана одинаковой длины и расходятся под одним углом.', 'Both light flaps are the same length and spread at the same angle.'),
    ),
    {
      ...TURN_HEAD,
      check: bi('Светлые рога расходятся вверху, а коричневая морда сужается книзу.', 'The light horns spread at the top, and the brown face narrows towards the bottom.'),
    },
    {
      ...muzzleStep(0.3),
      say: bi('Отогните нижнюю треть морды назад через все слои, чтобы морда стала короткой и тупой, как у быка.', 'Fold the lower third of the face behind through every layer, so that the muzzle becomes short and blunt, like a bull’s.'),
    },
  ],
  expect: { flat: { silhouette: [[0.2939, 0.2423], [0.3844, 0.4606], [0.3602, 0.5823], [0.2921, 0.6842], [0.6092, 0.8964], [0.25, 0.7473], [-0.1092, 0.8964], [0.2079, 0.6842], [0.1398, 0.5823], [0.1156, 0.4606], [0.2061, 0.2423]] } },
};

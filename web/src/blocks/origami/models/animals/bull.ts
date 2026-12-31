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
    'Модель придумана для курса и переделана в третьем проходе по животным: чёрная голова с горизонтальными рогами и опущенными концами напоминала зрителю паука или жука. Голова по-прежнему складывается из базовой формы «птица» и смотрит на зрителя анфас: узкие нижние клапаны выворачиваются наружу обратными складками, как шея и хвост журавля, и становятся рогами. Теперь рога поднимаются вверх и в стороны, а обратная складка открывает изнанку бумаги, поэтому рога получаются светлыми на коричневой голове. Нижнюю треть морды отгибают назад, и морда становится короткой и тупой. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'Designed for the course and redone in the third pass over the animals: the black head with horizontal horns and lowered tips made viewers think of a spider or a beetle. The head is still folded from the bird base and faces the viewer: the narrow lower flaps are reverse-folded outwards, like the neck and tail of the crane, and become the horns. The horns now rise up and out, and the reverse fold shows the back of the paper, so they come out light on a brown head. The lower third of the face is folded behind, so the muzzle becomes short and blunt. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    use('origami.base.bird'),
    ...NARROW_LOWER,
    hornsStep(
      0.55,
      0.82,
      bi('Выверните оба узких клапана наружу обратной складкой внутрь: раскройте клапан, продавите его по линии между слоями и снова сложите. Клапаны разойдутся вниз и в стороны и покажут светлую изнанку бумаги: это будущие рога.', 'Inside-reverse fold both narrow flaps outwards: open each flap, push it between its layers along the line and close it again. The flaps spread down and out and show the light back of the paper; they will be the horns.'),
      bi('Оба светлых клапана одинаковой длины и расходятся под одним углом.', 'Both light flaps are the same length and spread at the same angle.'),
    ),
    {
      ...TURN_HEAD,
      check: bi('Светлые рога расходятся вверху, а коричневая морда сужается книзу.', 'The light horns spread at the top, and the brown face narrows towards the bottom.'),
    },
    {
      ...muzzleStep(0.3),
      say: bi('Отогните нижнюю треть морды назад через все слои: морда станет короткой и тупой, как у быка.', 'Fold the lower third of the face behind through every layer: the muzzle becomes short and blunt, like a bull’s.'),
    },
  ],
  expect: { flat: { silhouette: [[0.2939, 0.2423], [0.3844, 0.4606], [0.3602, 0.5823], [0.2921, 0.6842], [0.6092, 0.8964], [0.25, 0.7473], [-0.1092, 0.8964], [0.2079, 0.6842], [0.1398, 0.5823], [0.1156, 0.4606], [0.2061, 0.2423]] } },
};

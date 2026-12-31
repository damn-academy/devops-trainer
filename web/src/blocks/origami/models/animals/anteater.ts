// Anteater (anteater): pass 3 of the animals category, replacing the hamster.
// A giant anteater in profile, folded from the bird base on the skeleton of
// _quadruped.ts: one narrow flap goes down as a short front leg, the other is
// tilted down as the long narrow snout, part of the wide end goes down as a
// short hind leg, and the sharp tip above it is turned down with an outside
// reverse fold as the tapering tail.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, rotate } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { FRONT_LEG, HALVE, HIND_LEG, NARROWED, tailStep } from './_quadruped';
import { courseOrigin, designNote2, square } from './_kit';

const N = L.now;

export const anteater: ModelDef = {
  id: 'origami.model.anteater',
  title: bi('Муравьед', 'Anteater'),
  blurb: bi(
    'Муравьед в профиль: длинная узкая морда опущена вперёд и вниз, длинное низкое туловище стоит на коротких ногах, а сзади свисает сужающийся хвост.',
    'An anteater in profile: the long narrow snout points forward and down, the long low body stands on short legs, and a tapering tail hangs down behind.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['anteater', 'south-america', 'profile'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.turn-over', 'origami.rotate', 'origami.inside-reverse', 'origami.outside-reverse', 'origami.colour-change'] },
  paper: square('paper.grey', ['kami'], [15, 25], 'paper.dark-grey'),
  difficulty: 3,
  minutes: 20,
  designNote: designNote2(
    'Модель появилась в третьем проходе вместо хомяка. Хомяк из «воздушного змея» читался как жёлудь: у змея нет свободных углов наверху, из которых получились бы уши. На его место встал муравьед на скелете лошади курса, и название проверялось слепой проверкой, в которой рецензент называет зверя по одной картинке. Первый вариант с широким хвостом вдоль спины назвали крысой или мышью, вариант с очень длинной мордой и высокими ногами — крабом, а этот вариант, с узкой мордой, опущенной вниз, короткими ногами и тонким сужающимся хвостом, рецензент назвал муравьедом. Базовую форму «птица» сужают, складывают пополам и кладут на бок, как лошадь курса. Узкий клапан опускается короткой передней ногой, второй узкий клапан наклоняется вниз длинной узкой мордой, часть широкого конца уходит короткой задней ногой, а острый кончик над ней наружной обратной складкой опускается хвостом и показывает изнанку бумаги. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'The model appeared in the third pass in place of the hamster. The hamster from the kite base read as an acorn: the kite has no free corners at the top to make ears from. An anteater on the course horse’s skeleton took its place, and the name was checked in a blind check, where a reviewer names the animal from a single picture. The first version, with a wide tail along the back, was named a rat or a mouse, a version with a very long snout and high legs a crab, and this version, with a narrow snout pointing down, short legs and a thin tapering tail, the reviewer named an anteater. The bird base is narrowed, folded in half and laid on its side, as for the course horse. One narrow flap goes down as a short front leg, the other tilts down as the long narrow snout, part of the wide end goes down as a short hind leg, and the sharp tip above it is lowered with an outside reverse fold as the tail, which shows the back of the paper. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    ...NARROWED,
    HALVE,
    {
      do: [rotate({ deg: 90 })],
      say: bi(
        'Поверните модель на четверть оборота против часовой стрелки, чтобы сгиб лёг сверху горизонтально. Сгиб станет спиной, широкий конец слева станет задней ногой и хвостом, а узкие клапаны справа станут передней ногой и мордой.',
        'Turn the model a quarter turn anticlockwise so that the fold lies horizontally at the top. The fold becomes the back, the wide end on the left becomes the hind leg and the tail, and the narrow flaps on the right become the front leg and the snout.',
      ),
      check: bi('Спина лежит сверху ровно, оба узких клапана смотрят вправо.', 'The back lies straight at the top, and both narrow flaps point to the right.'),
    },
    FRONT_LEG,
    {
      do: [insideReverse({ line: N([0.2, 0.28], [0.5, 0.28]), moving: P.corner('tr') })],
      say: bi(
        'Укоротите переднюю ногу: вдавите её кончик внутрь ноги внутренним обратным сгибом по горизонтальной линии чуть ниже брюха.',
        'Shorten the front leg: push its tip into the leg with an inside reverse fold along a horizontal line just below the belly.',
      ),
      check: bi('Передняя нога стала короткой и кончается ровным срезом.', 'The front leg is now short and ends in a straight edge.'),
    },
    {
      do: [insideReverse({ line: N([0.4, 0.45], [0.6, 0.395]), moving: P.corner('bl') })],
      say: bi(
        'Наклоните второй узкий клапан вниз внутренним обратным сгибом по пологой линии, которая идёт от спины над передней ногой вниз и вправо. Клапан опустится вперёд и вниз и станет длинной узкой мордой.',
        'Tilt the second narrow flap down with an inside reverse fold along a shallow line that runs from the back above the front leg down and to the right. The flap drops forward and down and becomes the long narrow snout.',
      ),
      check: bi('Длинная узкая морда вытянута вперёд и вниз, а её кончик выше уровня ног.', 'The long narrow snout stretches forward and down, and its tip stays above the level of the feet.'),
    },
    HIND_LEG,
    {
      do: [insideReverse({ line: N([-0.2, 0.28], [0.1, 0.28]), moving: P.corner('br') })],
      say: bi(
        'Укоротите заднюю ногу так же, как переднюю: вдавите её кончик внутрь по той же горизонтальной линии.',
        'Shorten the hind leg in the same way as the front one: push its tip in along the same horizontal line.',
      ),
      check: bi('Обе ноги короткие и одной длины, а над задней ногой назад торчит острый кончик.', 'Both legs are short and equally long, and a sharp tip sticks out backwards above the hind leg.'),
    },
    tailStep(
      bi(
        'Опустите острый кончик над задней ногой наружной обратной складкой: оберните его слои вокруг кончика по косой линии, чтобы он повис назад и вниз. Снаружи окажется изнанка бумаги: это длинный сужающийся хвост.',
        'Lower the sharp tip above the hind leg with an outside reverse fold: wrap its layers around the tip along a slanted line so that it hangs back and down. The back of the paper comes to the outside: this is the long tapering tail.',
      ),
      bi('Хвост свисает назад и вниз, сужаясь к кончику, и не касается задней ноги.', 'The tail hangs back and down, tapering to its tip, and does not touch the hind leg.'),
    ),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: { flat: { silhouette: [[0.3364, 0.3947], [0.3364, 0.28], [0.3687, 0.28], [0.3938, 0.4062], [0.4337, 0.4141], [0.6361, 0.2937], [0.4899, 0.4253], [0.3504, 0.4636], [-0.1199, 0.4636], [-0.2083, 0.4185], [-0.2358, 0.304], [-0.1655, 0.4008], [-0.107, 0.3766], [-0.067, 0.28], [-0.02, 0.28], [-0.02, 0.3405], [0.0072, 0.3293]] } },
};

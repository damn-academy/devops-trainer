// Crocodile (crocodile): pass 3 of the animals category, replacing the otter.
// A crocodile in profile, folded from the bird base on the skeleton of
// _quadruped.ts: the body lies low on two very short legs, one narrow flap
// stays straight ahead as the long snout, and the wide end tapers backwards
// into the long tail.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, rotate } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { FRONT_LEG, HALVE, HIND_LEG, NARROWED } from './_quadruped';
import { courseOrigin, designNote2, square } from './_kit';

const N = L.now;

export const crocodile: ModelDef = {
  id: 'origami.model.crocodile',
  title: bi('Крокодил', 'Crocodile'),
  blurb: bi(
    'Крокодил в профиль: длинное низкое туловище лежит почти на земле на коротких лапах, впереди вытянута длинная морда, а сзади сужается длинный хвост.',
    'A crocodile in profile: the long low body lies almost on the ground on short legs, the long snout stretches out in front, and the long tail tapers off behind.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['crocodile', 'reptile', 'profile'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.turn-over', 'origami.rotate', 'origami.inside-reverse'] },
  paper: square('paper.green', ['kami'], [15, 25], 'paper.darkgreen'),
  difficulty: 3,
  minutes: 15,
  designNote: designNote2(
    'Модель появилась в третьем проходе вместо выдры. Выдра на скелете лошади курса читалась как ящерица: туловище из базовой формы «птица» выходит тонким, а голова острой. Эти же черты и делают узнаваемым крокодила, поэтому модель строится прямо на них. Базовую форму сужают, складывают пополам и кладут на бок, как лошадь курса. Узкий клапан опускается передней лапой, часть широкого конца уходит задней лапой, и обе лапы укорачивают почти до брюха. Второй узкий клапан никуда не складывают: он остаётся вытянутым вперёд длинной мордой, а широкий конец сзади сам сужается в длинный хвост. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'The model appeared in the third pass in place of the otter. The otter on the course horse’s skeleton read as a lizard: the body from the bird base comes out thin and the head pointed. Those same features are what make a crocodile recognisable, so the model is built right on them. The base is narrowed, folded in half and laid on its side, as for the course horse. One narrow flap goes down as the front leg, part of the wide end goes down as the hind leg, and both legs are shortened almost to the belly. The second narrow flap is not folded at all: it stays stretched forward as the long snout, and the wide end behind tapers by itself into the long tail. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    ...NARROWED,
    HALVE,
    {
      do: [rotate({ deg: 90 })],
      say: bi(
        'Поверните модель на четверть оборота против часовой стрелки, чтобы сгиб лёг сверху горизонтально. Сгиб станет спиной, широкий конец слева станет задней лапой и хвостом, а узкие клапаны справа станут передней лапой и мордой.',
        'Turn the model a quarter turn anticlockwise so that the fold lies horizontally at the top. The fold becomes the back, the wide end on the left becomes the hind leg and the tail, and the narrow flaps on the right become the front leg and the snout.',
      ),
      check: bi('Спина лежит сверху ровно, оба узких клапана смотрят вправо.', 'The back lies straight at the top, and both narrow flaps point to the right.'),
    },
    FRONT_LEG,
    {
      do: [insideReverse({ line: N([0.2, 0.3], [0.5, 0.3]), moving: P.corner('tr') })],
      say: bi(
        'Укоротите переднюю лапу: вдавите её кончик внутрь лапы внутренним обратным сгибом по горизонтальной линии сразу под брюхом.',
        'Shorten the front leg: push its tip into the leg with an inside reverse fold along a horizontal line right below the belly.',
      ),
      check: bi('От передней лапы остался короткий обрубок под брюхом, а второй узкий клапан по-прежнему вытянут вправо.', 'Only a short stump of the front leg is left below the belly, and the second narrow flap still stretches to the right.'),
    },
    HIND_LEG,
    {
      do: [insideReverse({ line: N([-0.2, 0.3], [0.1, 0.3]), moving: P.corner('br') })],
      say: bi(
        'Укоротите заднюю лапу так же, как переднюю: вдавите её кончик внутрь по той же горизонтальной линии.',
        'Shorten the hind leg in the same way as the front one: push its tip in along the same horizontal line.',
      ),
      check: bi('Обе лапы короткие и одной длины, впереди вытянута длинная морда, а сзади сужается длинный хвост.', 'Both legs are short and equally long, the long snout stretches out in front, and the long tail tapers off behind.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: { flat: { silhouette: [[0.3364, 0.3947], [0.3364, 0.3], [0.3727, 0.3], [0.3938, 0.4062], [0.6828, 0.4636], [0.3402, 0.4636], [0.3364, 0.4828], [0.3364, 0.4636], [-0.3172, 0.4636], [-0.107, 0.3766], [-0.0753, 0.3], [-0.02, 0.3], [-0.02, 0.3405], [0.0072, 0.3293]] } },
};

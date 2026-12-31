// Kangaroo (kangaroo): pass 3 of the animals category, replacing the monkey.
// A kangaroo standing upright in profile, folded from the bird base on the
// skeleton of _quadruped.ts: the hind leg and the long tail come from the wide
// end and rest on the table together, the body leans forward, and the two
// narrow flaps at the top become the head, turned forward, and the ear
// standing up behind it.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, rotate } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { HALVE, HIND_LEG, NARROWED } from './_quadruped';
import { courseOrigin, designNote2, square } from './_kit';

const N = L.now;

export const kangaroo: ModelDef = {
  id: 'origami.model.kangaroo',
  title: bi('Кенгуру', 'Kangaroo'),
  blurb: bi(
    'Кенгуру в профиль: зверь стоит почти отвесно на сильной задней ноге и опирается на длинный хвост, а на маленькой голове торчит ухо.',
    'A kangaroo in profile: the animal stands almost upright on its strong hind leg and leans on its long tail, and an ear sticks up on its small head.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['kangaroo', 'australia', 'profile'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.turn-over', 'origami.rotate', 'origami.inside-reverse'] },
  paper: square('paper.brown', ['kami'], [15, 25], 'paper.brown'),
  difficulty: 3,
  minutes: 20,
  designNote: designNote2(
    'Модель появилась в третьем проходе вместо обезьяны. Голова обезьяны из ромба читалась как широкий шестиугольник, а мордочка на ней — как рот. Кенгуру узнают по позе, и эту позу базовая форма «птица» даёт почти сама. Её сужают, складывают пополам и кладут на бок, как лошадь курса, затем опускают часть широкого конца задней ногой и наклоняют всю модель так, чтобы задняя нога и острый кончик за ней, длинный хвост, встали на стол вместе. Туловище при этом поднимается вперёд и вверх, а оба узких клапана оказываются наверху. Передней ноги у этого кенгуру нет: один клапан становится головой, повёрнутой вперёд, а второй поднимается за ней ухом, потому что без уха голова читалась бы как птичья. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'The model appeared in the third pass in place of the monkey. The monkey head from a diamond read as a wide hexagon, and the face on it as a mouth. A kangaroo is recognised by its posture, and the bird base gives that posture almost by itself. The base is narrowed, folded in half and laid on its side, as for the course horse; part of the wide end is then lowered as the hind leg, and the whole model is tilted so that the hind leg and the sharp tip behind it, the long tail, stand on the table together. The body then rises forward and upward, and both narrow flaps end up at the top. This kangaroo has no front leg: one flap becomes the head, turned forward, and the other rises behind it as the ear, because without an ear the head would read as a bird’s. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    ...NARROWED,
    HALVE,
    {
      do: [rotate({ deg: 90 })],
      say: bi(
        'Поверните модель на четверть оборота против часовой стрелки, чтобы сгиб лёг сверху горизонтально. Широкий конец слева станет задней ногой и хвостом, а узкие клапаны справа станут головой и ухом.',
        'Turn the model a quarter turn anticlockwise so that the fold lies horizontally at the top. The wide end on the left becomes the hind leg and the tail, and the narrow flaps on the right become the head and the ear.',
      ),
      check: bi('Сгиб лежит сверху ровно, оба узких клапана смотрят вправо.', 'The fold lies straight at the top, and both narrow flaps point to the right.'),
    },
    HIND_LEG,
    {
      do: [rotate({ deg: 45 })],
      say: bi(
        'Наклоните модель на восьмую часть оборота против часовой стрелки, так чтобы кончик задней ноги и острый кончик за ней оказались внизу на одной высоте. Острый кончик стал длинным хвостом, а туловище поднялось вперёд и вверх.',
        'Tilt the model an eighth of a turn anticlockwise so that the tip of the hind leg and the sharp tip behind it end up at the bottom at the same height. The sharp tip has become the long tail, and the body has risen forward and upward.',
      ),
      check: bi('Модель стоит на задней ноге и хвосте, а оба узких клапана смотрят вверх и вправо.', 'The model stands on the hind leg and the tail, and both narrow flaps point up and to the right.'),
    },
    {
      do: [insideReverse({ line: N([0.36, 0.7], [0.383, 0.8]), moving: P.corner('tr') })],
      say: bi(
        'Поднимите кончик одного узкого клапана внутренним обратным сгибом по крутой линии у самого верха модели: кончик повернётся вверх и немного назад. Это ухо.',
        'Raise the tip of one narrow flap with an inside reverse fold along a steep line near the very top of the model: the tip turns up and slightly back. This is the ear.',
      ),
      check: bi('Короткое ухо торчит вверх, а второй узкий клапан по-прежнему смотрит вверх и вправо.', 'A short ear sticks up, and the second narrow flap still points up and to the right.'),
    },
    {
      do: [insideReverse({ line: N([0.33, 0.67], [0.5, 0.72]), moving: P.corner('bl') })],
      say: bi(
        'Поверните кончик второго клапана вперёд внутренним обратным сгибом по пологой линии чуть ниже уха. Кончик ляжет почти горизонтально и станет мордой.',
        'Turn the tip of the second flap forward with an inside reverse fold along a shallow line just below the ear. The tip lies almost horizontally and becomes the muzzle.',
      ),
      check: bi('Морда смотрит вперёд, ухо стоит за ней, а хвост и задняя нога упираются в стол.', 'The muzzle points forward, the ear stands behind it, and the tail and the hind leg rest on the table.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: { flat: { silhouette: [[0.357, 0.6624], [0.4713, 0.6377], [0.3698, 0.6817], [0.3548, 0.6773], [0.3607, 0.7031], [0.3281, 0.7974], [0.3434, 0.6858], [-0.2758, 0.0666], [-0.0657, 0.1536], [0.1445, 0.0666], [0.0214, 0.1897], [0.0486, 0.2009]] } },
};

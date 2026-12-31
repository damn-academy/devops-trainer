// Horse (horse): package P5, pass 3. A horse standing in profile, folded from
// the bird base on the skeleton of _quadruped.ts: the neck and the tail show the
// black back of the paper as the mane and the tail hair, and a crimp at the top
// of the neck gives a long head that points forwards and down.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { FRONT_LEG, HALVE, HIND_LEG, LIE_DOWN, NARROWED, headStep, neckStep, tailStep } from './_quadruped';
import { courseOrigin, designNote2, square } from './_kit';

export const horse: ModelDef = {
  id: 'origami.model.horse',
  title: bi('Лошадь', 'Horse'),
  blurb: bi(
    'Коричневая лошадь в профиль: стоит на ногах, у неё длинная голова, чёрная грива вдоль шеи и чёрный хвост.',
    'A brown horse in profile: it stands on its legs and has a long head, a black mane along the neck and a black tail.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['horse', 'farm', 'profile'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.turn-over', 'origami.rotate', 'origami.inside-reverse', 'origami.outside-reverse', 'origami.crimp', 'origami.colour-change'] },
  paper: square('paper.brown', ['kami'], [15, 25], 'paper.black'),
  difficulty: 3,
  minutes: 20,
  designNote: designNote2(
    'Модель переделана в третьем проходе: голова лошади анфас из базовой формы «птица» читалась как рыба или кролик. Теперь лошадь стоит в профиль. Базовую форму «птица» сужают, как для цапли, складывают пополам и кладут на бок: один узкий клапан опускается передней ногой, второй поднимается шеей, а часть широкого конца уходит вниз задней ногой. Обратные складки шеи и хвоста открывают чёрную изнанку бумаги, поэтому шея получает гриву, а хвост выглядит волосяным. Ступенька у верха шеи даёт длинную голову, а короткий кончик над ней становится ухом. Тот же каркас курс использует для единорога из галереи персонажей, но у лошади нет рога, у неё есть хвост и вертикальная задняя нога. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'The model was redone in the third pass: a horse’s head seen from the front, folded from the bird base, read as a fish or a rabbit. The horse now stands in profile. The bird base is narrowed as for the heron, folded in half and laid on its side: one narrow flap goes down as the front leg, the other rises as the neck, and part of the wide end goes down as the hind leg. The reverse folds of the neck and the tail show the black back of the paper, so the neck gets a mane and the tail looks like hair. A crimp at the top of the neck gives a long head, and the short tip above it becomes the ear. The course uses the same skeleton for the unicorn of the character gallery, but the horse has no horn, has a tail and an upright hind leg. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    ...NARROWED,
    HALVE,
    LIE_DOWN,
    FRONT_LEG,
    neckStep(
      [0.19, 0.38],
      bi(
        'Поднимите второй узкий клапан вверх тоже внутренним обратным сгибом, по линии, которая идёт от спины над передней ногой вниз и влево. Клапан встанет наискосок над передней ногой: это шея, и внутри неё открылась чёрная изнанка бумаги, похожая на гриву.',
        'Raise the second narrow flap with an inside reverse fold too, along a line that runs from the back above the front leg down and to the left. The flap rises at a slant above the front leg: this is the neck, and the black back of the paper shows inside it like a mane.',
      ),
      bi('Шея поднимается над передней ногой и наклонена вперёд, а грива одинакова с обеих сторон.', 'The neck rises above the front leg and leans forwards, and the mane is the same on both sides.'),
    ),
    HIND_LEG,
    headStep(
      0.64,
      0.79,
      bi(
        'Сложите голову ступенькой у верха шеи: две обратные складки подряд через все слои, по двум параллельным косым линиям. Между ними получится длинная коричневая голова, опущенная вперёд и вниз, а короткий чёрный кончик шеи над ней станет ухом.',
        'Crimp the head near the top of the neck: two reverse folds in a row through all the layers, along two parallel slanted lines. Between them you get a long brown head lowered forwards and down, and the short black tip of the neck above it becomes the ear.',
      ),
      bi('Голова смотрит вперёд и вниз и почти вдвое длиннее своей ширины, а над затылком торчит маленькое ухо.', 'The head points forwards and down and is almost twice as long as it is wide, and a small ear sticks up above the back of the head.'),
    ),
    tailStep(
      bi(
        'Опустите острый кончик, который торчит назад над задней ногой, наружной обратной складкой: оберните его слои вокруг кончика по косой линии, чтобы он повис назад и вниз. Снаружи окажется чёрная изнанка бумаги, и кончик станет хвостом.',
        'Lower the sharp tip that sticks out backwards above the hind leg with an outside reverse fold: wrap its layers around the tip along a slanted line so that it hangs back and down. The black back of the paper comes outside, and the tip becomes the tail.',
      ),
      bi('Чёрный хвост висит назад и вниз и не касается задней ноги.', 'The black tail hangs back and down and does not touch the hind leg.'),
    ),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: { flat: { silhouette: [[0.3364, 0.3947], [0.3364, 0.1172], [0.3938, 0.4062], [0.3364, 0.4636], [0.2876, 0.4636], [0.3162, 0.6487], [0.44, 0.5773], [0.4427, 0.5782], [0.4444, 0.5893], [0.4409, 0.5798], [0.3217, 0.6843], [0.2805, 0.6693], [0.2055, 0.4636], [-0.1199, 0.4636], [-0.2083, 0.4185], [-0.2358, 0.304], [-0.1655, 0.4008], [-0.107, 0.3766], [-0.02, 0.1664], [-0.02, 0.3405], [0.0072, 0.3293]] } },
};

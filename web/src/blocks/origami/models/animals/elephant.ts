// Elephant (elephant): pass 3 of the animals category. An elephant seen from
// the side, folded from a square doubled with the grey outside (moves in
// _profile.ts). Slits from the belly free two thick legs and a narrow strip at
// the front edge, which hangs down from the head as the trunk and curls
// forward at its tip; a slit from the front edge frees the top of the head,
// which swings up and back as the big ear.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { H, bellySlits, halfFold, reverse, slit, swing, tuckFar, tuckNear } from './_profile';
import { courseOrigin, designNote2, square } from './_kit';

/** Height of the legs, the slits that free them and the strips tucked between them. */
const LEG = 0.1;
const LEG_SLITS = [0.45, 0.76, 0.91];
const TUCKED = [0.6, 0.96];
/** The trunk is the strip 0–0.07 below the head; the strip behind it, up to the front leg, is tucked up to HY. */
const TRUNK = 0.07;
const HY = 0.2;
/** The ear: the top of the head above EY, cut free from the front edge back to EX and swung up about the line EX–EB. */
const EY = 0.28;
const EX = 0.3;
const EB: [number, number] = [0.168, H];

export const elephant: ModelDef = {
  id: 'origami.model.elephant',
  title: bi('Слон', 'Elephant'),
  blurb: bi('Серый слон в профиль: большое ухо, хобот с завитком на конце и толстые ноги.', 'A grey elephant in profile: a big ear, a trunk curled at the tip and thick legs.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['elephant', 'savanna', 'trunk'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.kirigami'] },
  paper: { ...square('paper.grey', ['kami'], [15, 25], 'paper.white'), cuts: true },
  difficulty: 2,
  minutes: 15,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории. Слона узнают по хоботу и большому уху, поэтому он стоит в профиль, и оба признака вырезаны из того же сложенного листа: хобот — узкая полоска у переднего края, которая свисает от головы до земли и загибается на конце, а ухо — верх головы, отделённый надрезом и поднятый над спиной.',
    'Designed for the course in the third pass over the category. An elephant is known by its trunk and its big ear, so it stands in profile, and both marks are cut from the same folded sheet: the trunk is a narrow strip at the front edge that hangs from the head to the ground and curls at its tip, and the ear is the top of the head, freed by a slit and raised above the back.',
  ),
  steps: [
    {
      do: [halfFold()],
      say: bi(
        'Положите квадрат белой стороной вверх и сложите его пополам сверху вниз. Сгиб наверху станет спиной слона, голова будет слева.',
        'Lay the square white side up and fold it in half from top to bottom. The fold at the top becomes the elephant’s back, and the head will be on the left.',
      ),
      check: bi('Получился серый прямоугольник со сгибом по верхнему краю.', 'The result is a grey rectangle with the fold along its top edge.'),
    },
    {
      do: [...bellySlits([TRUNK, EX], HY), ...bellySlits(LEG_SLITS, LEG)],
      say: bi(
        'Надрежьте оба слоя снизу вверх. У переднего края сделайте узкий разрез до двух пятых высоты, а второй такой же разрез на трёх десятых длины: между ними выйдет полоска под головой, а узкая полоска у самого края станет хоботом. Ещё три коротких разреза, около половины длины и около трёх четвертей, отделят ноги.',
        'Slit both layers from the bottom edge upward. Near the front edge make a cut up to two fifths of the height, and a second such cut at three tenths of the length: between them is the strip under the head, and the narrow strip right at the edge becomes the trunk. Three more short cuts, near half the length and near three quarters, free the legs.',
      ),
      check: bi('Внизу висят узкая полоска у переднего края, полоска под головой и две широкие полоски ног.', 'A narrow strip at the front edge, the strip under the head and the two wide strips of the legs hang at the bottom.'),
    },
    {
      do: [...tuckNear([0.18], HY), ...tuckNear(TUCKED, LEG)],
      say: bi('Загните вверх внутрь передний слой полоски под головой, а также полосок между ногами и под крупом. Хобот и ноги не трогайте.', 'Fold the front layer of the strip under the head, and of the strips between the legs and under the rump, up inside. Leave the trunk and the legs as they are.'),
      check: bi('Передние слои этих полосок спрятаны между слоями тела.', 'The front layers of these strips are hidden between the layers of the body.'),
    },
    {
      do: [...tuckFar([0.18], HY), ...tuckFar(TUCKED, LEG)],
      say: bi('Так же загните внутрь задний слой тех же полосок.', 'Fold the back layer of the same strips inside in the same way.'),
      check: bi('От головы до земли свисает хобот, под телом стоят две толстые ноги.', 'The trunk hangs from the head to the ground, and two thick legs stand below the body.'),
    },
    {
      do: [swing([0, 0.05], [TRUNK, 0.12], [0.035, 0.01])],
      say: bi('Отогните конец хобота вперёд по линии под углом сорок пять градусов, через оба слоя: хобот загнётся на конце.', 'Fold the end of the trunk forward along a line at forty-five degrees, through both layers: the trunk curls at its tip.'),
      check: bi('Конец хобота смотрит вперёд.', 'The tip of the trunk points forward.'),
    },
    {
      do: [slit([-0.05, EY], [EX, EY])],
      say: bi('Надрежьте оба слоя от переднего края вглубь на три десятых длины, чуть выше середины высоты: верх головы станет ухом.', 'Slit both layers from the front edge inward for three tenths of the length, a little above half the height: the top of the head becomes the ear.'),
      check: bi('Верх головы держится только сзади.', 'The top of the head is held only at the back.'),
    },
    {
      do: [swing([EX, EY], EB, [0.01, EY + 0.02])],
      say: bi('Поднимите верх головы вверх и назад, сложив его по наклонной линии от конца разреза к спине: над головой встанет большое ухо.', 'Lift the top of the head up and back, folding it along a slanted line from the end of the slit to the back: a big ear stands up above the head.'),
      check: bi('За головой поднято большое серое ухо.', 'A big grey ear is raised behind the head.'),
    },
    {
      do: [reverse([0.85, H], [1, H - 0.15], [0.99, H - 0.01])],
      say: bi('Вогните верхний задний угол внутрь обратной складкой: круп станет покатым.', 'Inside-reverse fold the top rear corner: the rump becomes rounded.'),
      check: bi('Спина плавно переходит в круп, и слон стоит на четырёх толстых ногах.', 'The back slopes down into the rump, and the elephant stands on its thick legs.'),
    },
  ],
  expect: { flat: { silhouette: [[0.4168, 0.5], [0.4407, 0.5449], [0.2471, 0.6482], [0.168, 0.5], [0.2997, 0.2805], [0.3, 0.2805], [0.3, 0.2795], [0, 0.2795], [0, 0.1195], [-0.05, 0.1195], [-0.05, 0.05], [0, 0.05], [0.0695, 0.1195], [0.0695, 0.2], [0.3005, 0.2], [0.3005, 0], [0.4495, 0], [0.4495, 0.1], [0.7605, 0.1], [0.7605, 0], [0.9095, 0], [0.9095, 0.1], [1, 0.1], [1, 0.35], [0.85, 0.5]] } },
};

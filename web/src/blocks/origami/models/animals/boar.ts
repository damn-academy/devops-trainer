// Wild boar (boar): pass 3 of the animals category. A boar seen from the side,
// folded from a square doubled with the brown outside (moves in _profile.ts):
// legs freed by slits from the belly, a sloping forehead from an inside reverse
// fold, a white tusk from a corner of the mouth turned over, a bristly ridge of
// small teeth cut into the back, and a short tail.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { H, bellySlits, farFold, halfFold, nearFold, reverse, slit, swing, tuckFar, tuckNear } from './_profile';
import { courseOrigin, designNote2, square } from './_kit';

/** Height of the legs, the slits that free them and the strips tucked between them. */
const LEG = 0.1;
const SLITS = [0.22, 0.36, 0.74, 0.88];
const TUCKED = [0.1, 0.55, 0.95];
/** The mouth slit at height MY, as deep as MX; the tusk is the corner above it, folded along TA–TD. */
const MY = 0.1;
const MX = 0.16;
const TA = 0.08;
const TD = 0.16;
/** Slits of the bristly ridge, cut down from the back, and their depth. */
const RIDGE = [0.3, 0.37, 0.44, 0.51, 0.58];
const RD = 0.06;
/** The tail strip along the back. */
const TW = 0.04;

export const boar: ModelDef = {
  id: 'origami.model.boar',
  title: bi('Кабан', 'Wild boar'),
  blurb: bi('Тёмно-бурый кабан в профиль: покатый лоб, белый клык у пасти и щетинистый гребень на спине.', 'A dark brown wild boar in profile: a sloping forehead, a white tusk at the mouth and a bristly ridge along the back.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['boar', 'forest', 'tusks'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.kirigami'] },
  paper: { ...square('paper.brown', ['kami'], [15, 25], 'paper.white'), cuts: true },
  difficulty: 3,
  minutes: 20,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории: прежний кабан был плоским шестиугольником и не читался вовсе. Теперь он стоит в профиль, и его узнают по трём признакам: покатому лбу с рылом внизу, белому клыку у пасти и щетинистому гребню на спине. Клык получается, когда уголок над разрезом пасти отгибают на себя и он показывает белую изнанку, а гребень вырезан на спине короткими надрезами, уголки которых отогнуты зубцами.',
    'Designed for the course in the third pass over the category: the old boar was a flat hexagon and did not read at all. Now it stands in profile and is known by three marks: a sloping forehead with the snout below it, a white tusk at the mouth and a bristly ridge along the back. The tusk appears when the corner above the mouth slit is folded over and shows the white back of the paper, and the ridge is cut into the back with short slits whose corners are folded into teeth.',
  ),
  steps: [
    {
      do: [halfFold()],
      say: bi(
        'Положите квадрат белой стороной вверх и сложите его пополам сверху вниз. Сгиб наверху станет спиной кабана, голова будет слева.',
        'Lay the square white side up and fold it in half from top to bottom. The fold at the top becomes the boar’s back, and the head will be on the left.',
      ),
      check: bi('Получился бурый прямоугольник со сгибом по верхнему краю.', 'The result is a brown rectangle with the fold along its top edge.'),
    },
    {
      do: bellySlits(SLITS, LEG),
      say: bi(
        'Надрежьте оба слоя снизу вверх на пятую часть высоты: двумя разрезами около четверти длины отделите переднюю ногу, двумя разрезами около четырёх пятых длины отделите заднюю.',
        'Slit both layers from the bottom edge upward for one fifth of the height: two cuts near a quarter of the length free the front leg, and two cuts near four fifths of the length free the back leg.',
      ),
      check: bi('Внизу четыре разреза, и между ними две полоски будущих ног.', 'There are four slits at the bottom, with the two strips of the legs between them.'),
    },
    {
      do: tuckNear(TUCKED, LEG),
      say: bi('Загните вверх внутрь передний слой трёх полосок, которые не станут ногами: под головой, между ногами и под крупом.', 'Fold the front layer of the three strips that do not become legs up inside: under the head, between the legs and under the rump.'),
      check: bi('Передние слои этих полосок спрятаны между слоями тела.', 'The front layers of these strips are hidden between the layers of the body.'),
    },
    {
      do: tuckFar(TUCKED, LEG),
      say: bi('Так же загните внутрь задний слой тех же полосок.', 'Fold the back layer of the same strips inside in the same way.'),
      check: bi('Живот стал ровной линией, и под ним стоят две ноги.', 'The belly is now a straight line, with two legs standing below it.'),
    },
    {
      do: [reverse([0.25, 0.55], [-0.05, 0.3], [0.01, H - 0.01])],
      say: bi('Вогните верхний передний угол внутрь обратной складкой по наклонной линии от спины к переднему краю: лоб станет покатым, а внизу спереди останется рыло.', 'Inside-reverse fold the top front corner along a slanted line from the back to the front edge: the forehead slopes down, and the snout stays at the front below it.'),
      check: bi('Лоб скошен, и голова сужается к рылу.', 'The forehead slopes, and the head narrows towards the snout.'),
    },
    {
      do: [slit([-0.05, MY], [MX, MY])],
      say: bi('Надрежьте оба слоя от переднего края вглубь, совсем низко у рыла: это пасть.', 'Slit both layers from the front edge inward, very low at the snout: this is the mouth.'),
      check: bi('Под рылом короткий горизонтальный разрез.', 'There is a short horizontal slit under the snout.'),
    },
    {
      do: [nearFold([TA, MY], [-0.001, MY + TD], [0.004, MY + 0.004])],
      say: bi('Отогните на себя уголок переднего слоя над пастью по наклонной линии: он перевернётся и ляжет на морду белым клыком.', 'Fold the corner of the front layer above the mouth towards you along a slanted line: it turns over and lies on the face as a white tusk.'),
      check: bi('У пасти белеет треугольный клык.', 'A white triangular tusk shows at the mouth.'),
    },
    {
      do: [farFold([TA, MY], [-0.001, MY + TD], [0.004, MY + 0.004])],
      say: bi('Так же отогните уголок заднего слоя на другую сторону морды.', 'Fold the corner of the back layer onto the other side of the face in the same way.'),
      check: bi('Клыки есть с обеих сторон рыла.', 'There is a tusk on both sides of the snout.'),
    },
    {
      do: RIDGE.map((x) => slit([x, H + 0.05], [x, H - RD])),
      say: bi('Сделайте на спине за головой пять коротких надрезов сверху вниз через оба слоя, на равных расстояниях.', 'Make five short slits down from the back behind the head, through both layers and evenly spaced.'),
      check: bi('На спине пять коротких надрезов, между ними четыре полоски.', 'There are five short slits in the back, with four strips between them.'),
    },
    {
      do: RIDGE.slice(0, -1).map((x) => swing([x, H - RD], [x + RD, H], [x + 0.004, H - 0.004])),
      say: bi('У каждой полоски между надрезами отогните передний верхний уголок вниз под углом сорок пять градусов, через оба слоя. Задний уголок останется торчать зубцом.', 'On each strip between the slits, fold the front top corner down at forty-five degrees through both layers. The rear corner stays up as a tooth.'),
      check: bi('Вдоль спины встал гребень из четырёх зубцов.', 'A ridge of four teeth stands along the back.'),
    },
    {
      do: [slit([1.05, H - TW], [0.85, H - TW])],
      say: bi('Надрежьте оба слоя вдоль спины от заднего края, коротко и близко к сгибу: это хвост.', 'Slit both layers along the back from the rear edge, a short way and close to the fold: this is the tail.'),
      check: bi('У крупа отделилась короткая узкая полоска.', 'A short narrow strip has come free at the rump.'),
    },
    {
      do: [swing([0.85, H - TW], [0.89, H], [0.99, H - 0.02])],
      say: bi('Отогните хвост вверх по линии под углом сорок пять градусов от конца разреза.', 'Fold the tail up along a line at forty-five degrees from the end of the slit.'),
      check: bi('Над крупом торчит короткий хвост.', 'A short tail sticks up above the rump.'),
    },
  ],
  expect: { flat: { silhouette: [[0.19, 0.5], [0, 0.3417], [0, 0.1005], [0.16, 0.1005], [0.16, 0.1], [0.2205, 0.1], [0.2205, 0], [0.3595, 0], [0.3595, 0.1], [0.7405, 0.1], [0.7405, 0], [0.8795, 0], [0.8795, 0.1], [1, 0.1], [1, 0.4595], [0.85, 0.4595], [0.85, 0.4605], [0.8505, 0.4605], [0.89, 0.5], [0.89, 0.61], [0.8505, 0.61], [0.8505, 0.5], [0.5805, 0.5], [0.5805, 0.44], [0.5795, 0.44], [0.5795, 0.5], [0.57, 0.5], [0.5105, 0.4405], [0.5105, 0.44], [0.5095, 0.44], [0.5095, 0.5], [0.5, 0.5], [0.4405, 0.4405], [0.4405, 0.44], [0.4395, 0.44], [0.4395, 0.5], [0.43, 0.5], [0.3705, 0.4405], [0.3705, 0.44], [0.3695, 0.44], [0.3695, 0.5], [0.36, 0.5], [0.3005, 0.4405], [0.3005, 0.44], [0.2995, 0.44], [0.2995, 0.5]] } },
};

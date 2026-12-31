// Lion (lion): pass 3 of the animals category. A lion seen from the side,
// folded from a square doubled with the golden outside (moves in _profile.ts).
// Behind the head the doubled paper is cut free at the top, and its front
// layer is folded down: the brown inside of the paper then shows on both
// sides of the neck and below it as the mane, while the head in front of it
// stays golden. Slits from the belly free the legs, and the tail ends in a
// brown tuft turned out by an outside reverse fold.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { H, bellySlits, halfFold, reverse, slit, swing, tuckFar, tuckNear } from './_profile';
import { courseOrigin, designNote2, square } from './_kit';

/** Height of the belly line and the slits: the head (0–0.12), the mane (0.12–0.32), the front leg (0.32–0.42), the back leg (0.72–0.82). */
const B = 0.21;
const SLITS = [0.12, 0.32, 0.42, 0.72, 0.82];
const TUCKED = [0.06, 0.22, 0.57, 0.91];
/** The mane: cut free along the back between M0 and M1 and down to MY, then the front layer folds down at MY. */
const M0 = 0.12;
const M1 = 0.32;
const MY = 0.3;
/** Strips of the shaggy lower edge of the mane (their front edges) and the depth of the slits between them. */
const SHAG = [0.12, 0.17, 0.22, 0.27];
const SD = 0.05;
/** The lower edge of the mane once the front layer hangs down (the slit along the back lies 0.006 below the fold). */
const LOW = 2 * MY - H + 0.006;
/** The tail strip along the back. */
const TW = 0.04;

export const lion: ModelDef = {
  id: 'origami.model.lion',
  title: bi('Лев', 'Lion'),
  blurb: bi('Золотистый лев в профиль: тёмная грива за головой и длинный хвост с кисточкой.', 'A golden lion in profile: a dark mane behind the head and a long tail with a tuft.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['lion', 'mane', 'savanna'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.outside-reverse', 'origami.kirigami'] },
  paper: { ...square('paper.gold', ['kami'], [20, 30], 'paper.brown'), cuts: true },
  difficulty: 3,
  minutes: 20,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории: прежний лев был мордочкой из треугольника без гривы и читался как чаша или лодка, а складка ушей по плану второго прохода не ложилась плоско. Теперь лев стоит в профиль, а грива получается из цвета изнанки: за головой двойной лист надрезан по спине, его передний слой отогнут вниз, и бурая изнанка открывается и на шее, и под ней. Кисточка на хвосте сделана наружной обратной складкой, которая тоже выворачивает изнанку.',
    'Designed for the course in the third pass over the category: the old lion was a face from a triangle with no mane and read as a bowl or a boat, and the ear fold planned in the second pass did not lie flat. Now the lion stands in profile, and the mane comes from the colour of the back of the paper: behind the head the doubled sheet is slit along the back, its front layer is folded down, and the brown back shows both on the neck and below it. The tuft of the tail is an outside reverse fold, which also turns the back of the paper out.',
  ),
  steps: [
    {
      do: [halfFold()],
      say: bi(
        'Положите квадрат бурой стороной вверх и сложите его пополам сверху вниз. Сгиб наверху станет спиной льва, голова будет слева.',
        'Lay the square brown side up and fold it in half from top to bottom. The fold at the top becomes the lion’s back, and the head will be on the left.',
      ),
      check: bi('Получился золотистый прямоугольник со сгибом по верхнему краю.', 'The result is a golden rectangle with the fold along its top edge.'),
    },
    {
      do: bellySlits(SLITS, B),
      say: bi(
        'Надрежьте оба слоя снизу вверх чуть меньше чем до середины высоты, пятью разрезами: на восьмой части длины и около трети длины отделите полоску под шеей, рядом с ней отделите переднюю ногу, а около трёх четвертей длины отделите заднюю.',
        'Slit both layers from the bottom edge upward to a little below half the height with five cuts: at one eighth and near one third of the length free the strip under the neck, next to it free the front leg, and near three quarters of the length free the back leg.',
      ),
      check: bi('Внизу пять разрезов, и между ними две полоски будущих ног.', 'There are five slits at the bottom, with the two strips of the legs among them.'),
    },
    {
      do: tuckNear(TUCKED, B),
      say: bi('Загните вверх внутрь передний слой четырёх полосок, которые не станут ногами: под головой, под шеей, между ногами и под крупом.', 'Fold the front layer of the four strips that do not become legs up inside: under the head, under the neck, between the legs and under the rump.'),
      check: bi('Передние слои этих полосок спрятаны между слоями тела.', 'The front layers of these strips are hidden between the layers of the body.'),
    },
    {
      do: tuckFar(TUCKED, B),
      say: bi('Так же загните внутрь задний слой тех же полосок.', 'Fold the back layer of the same strips inside in the same way.'),
      check: bi('Живот стал ровной линией, и под ним стоят две ноги.', 'The belly is now a straight line, with two legs standing below it.'),
    },
    {
      do: [slit([M0, H - 0.006], [M1, H - 0.006]), slit([M0, H + 0.05], [M0, MY]), slit([M1, H + 0.05], [M1, MY])],
      say: bi(
        'Надрежьте шею за головой: один разрез вдоль спины у самого сгиба, от восьмой части длины до трети, и два коротких разреза от его концов вниз через оба слоя, чуть ниже середины высоты.',
        'Cut the neck behind the head: one slit along the back right next to the fold, from one eighth to one third of the length, and two short slits down from its ends through both layers, to a little below half the height.',
      ),
      check: bi('За головой два слоя шеи держатся только снизу и больше не соединены сгибом.', 'Behind the head the two layers of the neck are held only at the bottom and are no longer joined by the fold.'),
    },
    {
      do: [valley({ line: L.now([0, MY], [1, MY]), moving: P.now((M0 + M1) / 2, H - 0.02), layers: { top: 1 } })],
      say: bi(
        'Отогните передний слой шеи вниз по линии концов разрезов. Он перевернётся бурой изнанкой наружу и повиснет под шеей, а над ним откроется бурая изнанка заднего слоя.',
        'Fold the front layer of the neck down along the line through the ends of the slits. It turns its brown back outward and hangs below the neck, and above it the brown back of the far layer shows.',
      ),
      check: bi('За золотистой головой от спины до груди тянется бурая грива.', 'A brown mane runs from the back to the chest behind the golden head.'),
    },
    {
      do: SHAG.slice(1).map((x) => slit([x, LOW - 0.05], [x, LOW + SD])),
      say: bi('Сделайте в нижнем краю гривы три коротких надреза снизу вверх, на равных расстояниях.', 'Make three short slits up from the lower edge of the mane, evenly spaced.'),
      check: bi('Нижний край гривы разделён на четыре полоски.', 'The lower edge of the mane is divided into four strips.'),
    },
    {
      do: SHAG.map((x) => mountain({ line: L.now([x, LOW + SD], [x + SD, LOW]), moving: P.now(x + 0.004, LOW + 0.004), layers: 'stack' })),
      say: bi('У каждой полоски отогните передний нижний уголок назад под углом сорок пять градусов: задние уголки останутся торчать вниз, и край гривы станет лохматым.', 'On each strip, fold the front lower corner behind at forty-five degrees: the rear corners stay pointing down, and the edge of the mane becomes shaggy.'),
      check: bi('Низ гривы стал зубчатым.', 'The bottom of the mane is now jagged.'),
    },
    {
      do: [slit([1.05, H - TW], [0.72, H - TW])],
      say: bi('Надрежьте оба слоя вдоль спины от заднего края до задней ноги, совсем близко к сгибу: эта полоска станет хвостом.', 'Slit both layers along the back from the rear edge to above the back leg, very close to the fold: this strip becomes the tail.'),
      check: bi('Вдоль спины от крупа отделилась узкая полоска.', 'A narrow strip has come free along the back from the rump.'),
    },
    {
      do: [swing([0.72, H - TW], [0.8, H], [0.99, H - 0.02])],
      say: bi('Отогните хвост вверх и назад по наклонной линии от конца разреза.', 'Fold the tail up and back along a slanted line from the end of the slit.'),
      check: bi('Хвост поднят над крупом.', 'The tail is raised above the rump.'),
    },
    {
      do: [reverse([0.8, 0.632], [0.97, 0.62], [0.9, 0.67], true)],
      say: bi('Выверните кончик хвоста наружу и вниз: он обернётся вокруг хвоста и покажет бурую изнанку кисточкой.', 'Outside-reverse fold the tip of the tail downward: it wraps round the tail and shows its brown back as a tuft.'),
      check: bi('На конце хвоста бурая кисточка.', 'A brown tuft hangs at the end of the tail.'),
    },
  ],
  expect: { flat: { silhouette: [[0.7205, 0.21], [0.7205, 0], [0.8195, 0], [0.8195, 0.21], [1, 0.21], [1, 0.4595], [0.72, 0.4595], [0.72, 0.4605], [0.721, 0.4605], [0.8, 0.5], [0.868, 0.5907], [0.8803, 0.5684], [0.9149, 0.5874], [0.894, 0.6254], [0.8471, 0.6287], [0.7506, 0.5], [0.3205, 0.5], [0.3205, 0.3], [0.3195, 0.3], [0.3195, 0.4935], [0.1205, 0.4935], [0.1205, 0.3], [0.1195, 0.3], [0.1195, 0.5], [0, 0.5], [0, 0.21], [0.1205, 0.21], [0.1205, 0.1555], [0.1695, 0.1065], [0.1695, 0.156], [0.1705, 0.156], [0.1705, 0.1555], [0.2195, 0.1065], [0.2195, 0.156], [0.2205, 0.156], [0.2205, 0.1555], [0.2695, 0.1065], [0.2695, 0.156], [0.2705, 0.156], [0.2705, 0.1555], [0.3195, 0.1065], [0.3195, 0.21], [0.3205, 0.21], [0.3205, 0], [0.4195, 0], [0.4195, 0.21]] } },
};

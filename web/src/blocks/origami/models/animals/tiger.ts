// Tiger (tiger): pass 3 of the animals category. A tiger seen from the side,
// folded from a square doubled with the orange outside (moves in _profile.ts).
// Slits from the belly cut the lower half into strips: two stay as the legs,
// the strips between them are tucked inside, and every second narrow strip is
// turned up on itself, so its black inside covers the flank as a stripe.
// Strips cut along the back become the tail and the ear.

import { bi } from '../../../../core/i18n';
import type { ModelDef, Op } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { H, bellySlits, halfFold, slit, swing, tuckFar, tuckNear } from './_profile';
import { courseOrigin, designNote2, square } from './_kit';

/** Height of the belly line: the slits reach it, the legs hang below it. */
const B = 0.25;
/** Middles of the stripe strips and their width. */
const STRIPES = [0.37, 0.465, 0.56, 0.655];
const SW = 0.04;
/** Slits: the front leg (0.2–0.3), the back leg (0.72–0.82) and both sides of every stripe. */
const SLITS = [0.2, 0.3, ...STRIPES.flatMap((x) => [x - SW / 2, x + SW / 2]), 0.72, 0.82].sort((a, b) => a - b);
/** Middles of the strips tucked inside: under the head, between the stripes and under the rump. */
const TUCKED = [0.1, 0.325, 0.4175, 0.5125, 0.6075, 0.6975, 0.91];
/** The tail strip runs along the back from the rump to x = 0.72; the ear strip along the top of the head to x = 0.16. */
const TW = 0.04;
const EW = 0.05;

const up = (layer: 'near' | 'far') => (x: number): Op =>
  layer === 'near'
    ? valley({ line: L.now([0, B], [1, B]), moving: P.now(x, B / 4), layers: { top: 1 } })
    : mountain({ line: L.now([0, B], [1, B]), moving: P.now(x, B / 4), layers: { bottom: 1 } });

export const tiger: ModelDef = {
  id: 'origami.model.tiger',
  title: bi('Тигр', 'Tiger'),
  blurb: bi('Оранжевый тигр в профиль: чёрные полосы на боку, длинный хвост и короткое ухо.', 'An orange tiger in profile: black stripes on its flank, a long tail and a short ear.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['tiger', 'stripes', 'savanna'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.kirigami'] },
  paper: { ...square('paper.orange', ['kami'], [20, 30], 'paper.black'), cuts: true },
  difficulty: 3,
  minutes: 25,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории: прежний тигр был мордочкой из треугольника и читался как лиса, потому что у мордочки не было полос. На одном слое бумаги складка-гармошка не может показать изнанку полосой, поэтому полосы сделаны надрезами: квадрат сложен пополам, нижняя половина разрезана на полоски, и каждая вторая узкая полоска отогнута вверх на себя, так что её чёрная изнанка ложится на бок. Тот же приём дал ноги, хвост и ухо.',
    'Designed for the course in the third pass over the category: the old tiger was a face from a triangle and read as a fox, because the face had no stripes. On a single layer of paper a pleat cannot show the back of the paper as a band, so the stripes are made with slits: the square is folded in half, the lower half is cut into strips, and every second narrow strip is folded up on itself, so its black back lies on the flank. The same move gives the legs, the tail and the ear.',
  ),
  steps: [
    {
      do: [halfFold()],
      say: bi(
        'Положите квадрат чёрной стороной вверх и сложите его пополам сверху вниз. Сгиб наверху станет спиной тигра, голова будет слева.',
        'Lay the square black side up and fold it in half from top to bottom. The fold at the top becomes the tiger’s back, and the head will be on the left.',
      ),
      check: bi('Получился прямоугольник, оранжевый с обеих сторон, со сгибом по верхнему краю.', 'The result is a rectangle, orange on both sides, with the fold along its top edge.'),
    },
    {
      do: bellySlits(SLITS, B),
      say: bi(
        'Надрежьте нижнюю половину через оба слоя снизу вверх до середины высоты: два разреза на пятой и на третьей десятой длины отделяют переднюю ногу, два разреза около трёх четвертей длины отделяют заднюю, а между ногами сделайте четыре пары близких разрезов, каждая шириной в двадцать пятую часть длины.',
        'Slit the lower half through both layers from the bottom edge up to half the height: two cuts at one fifth and three tenths of the length free the front leg, two cuts near three quarters of the length free the back leg, and between the legs make four pairs of close cuts, each pair one twenty-fifth of the length apart.',
      ),
      check: bi('Внизу висят полоски разной ширины: две широкие станут ногами, четыре узкие станут полосами.', 'Strips of different widths hang at the bottom: the two wide ones become the legs, the four narrow ones become the stripes.'),
    },
    {
      do: tuckNear(TUCKED, B),
      say: bi(
        'Загните вверх внутрь передний слой каждой полоски, которая не станет ни ногой, ни полосой: под головой, между узкими полосками и под крупом. Линия сгиба проходит по верхним концам разрезов.',
        'Fold the front layer of every strip that becomes neither a leg nor a stripe up inside: under the head, between the narrow strips and under the rump. The crease runs along the top ends of the slits.',
      ),
      check: bi('Передние слои этих полосок спрятаны между слоями тела.', 'The front layers of these strips are hidden between the layers of the body.'),
    },
    {
      do: tuckFar(TUCKED, B),
      say: bi('Так же загните внутрь задний слой тех же полосок, чтобы под телом остались только ноги и узкие полоски.', 'Fold the back layer of the same strips inside in the same way, so that only the legs and the narrow strips remain below the body.'),
      check: bi('Живот тигра стал ровной линией, и под ним висят две ноги и четыре узкие полоски.', 'The tiger’s belly is now a straight line, with two legs and four narrow strips hanging below it.'),
    },
    {
      do: STRIPES.map(up('near')),
      say: bi(
        'Отогните передний слой каждой узкой полоски вверх, на бок тигра, по той же линии живота. Полоска перевернётся и покажет чёрную изнанку.',
        'Fold the front layer of each narrow strip up onto the tiger’s flank along the same belly line. The strip turns over and shows its black back.',
      ),
      check: bi('На оранжевом боку четыре чёрные полосы от живота до спины.', 'Four black stripes run across the orange flank from the belly to the back.'),
    },
    {
      do: STRIPES.map(up('far')),
      say: bi('Так же отогните вверх задний слой узких полосок, на другой бок тигра.', 'In the same way, fold the back layer of the narrow strips up onto the other flank of the tiger.'),
      check: bi('Полосы есть на обоих боках, а под телом остались только ноги.', 'Both flanks are striped, and only the legs remain below the body.'),
    },
    {
      do: [slit([1.05, H - TW], [0.72, H - TW])],
      say: bi('Надрежьте оба слоя вдоль спины от заднего края до задней ноги, совсем близко к сгибу: узкая полоска вдоль спины станет хвостом.', 'Slit both layers along the back from the rear edge to above the back leg, very close to the fold: the narrow strip along the back becomes the tail.'),
      check: bi('Вдоль спины от крупа отделилась узкая полоска из двух слоёв, соединённых сгибом.', 'A narrow strip of two layers joined by the fold has come free along the back from the rump.'),
    },
    {
      do: [swing([0.72, H - TW], [0.8, H], [0.99, H - 0.02])],
      say: bi('Отогните хвост вверх и назад по наклонной линии от конца разреза: хвост поднимется над крупом.', 'Fold the tail up and back along a slanted line from the end of the slit: the tail rises above the rump.'),
      check: bi('Хвост торчит вверх и назад над задней частью тела.', 'The tail sticks up and back above the rear of the body.'),
    },
    {
      do: [slit([-0.05, H - EW], [0.16, H - EW])],
      say: bi('Так же надрежьте оба слоя вдоль макушки от переднего края, но коротко: эта полоска станет ухом.', 'In the same way, slit both layers along the top of the head from the front edge, but only a short way: this strip becomes the ear.'),
      check: bi('Над головой отделилась короткая узкая полоска.', 'A short narrow strip has come free above the head.'),
    },
    {
      do: [swing([0.16, H - EW], [0.16 - EW, H], [0.01, H - 0.01])],
      say: bi('Отогните полоску вверх по линии под углом сорок пять градусов от конца разреза: она встанет над головой ухом.', 'Fold the strip up along a line at forty-five degrees from the end of the slit: it stands above the head as an ear.'),
      check: bi('Над головой стоит короткое ухо, а за ним тянется полосатое тело с хвостом.', 'A short ear stands above the head, and the striped body with its tail stretches behind it.'),
    },
  ],
  expect: { flat: { silhouette: [[0.1595, 0.5], [0.1595, 0.61], [0.11, 0.61], [0.11, 0.5], [0.1595, 0.4505], [0.16, 0.4505], [0.16, 0.4495], [0, 0.4495], [0, 0.25], [0.2005, 0.25], [0.2005, 0], [0.2995, 0], [0.2995, 0.25], [0.7205, 0.25], [0.7205, 0], [0.8195, 0], [0.8195, 0.25], [1, 0.25], [1, 0.4595], [0.72, 0.4595], [0.72, 0.4605], [0.721, 0.4605], [0.8, 0.5], [0.92, 0.66], [0.8884, 0.6837], [0.7506, 0.5]] } },
};

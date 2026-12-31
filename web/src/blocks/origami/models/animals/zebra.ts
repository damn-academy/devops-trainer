// Zebra (zebra): pass 3 of the animals category. A zebra seen from the side,
// folded from a square doubled with the white outside (moves in _profile.ts).
// Slits from the belly cut the lower half into strips: two stay as the legs,
// narrow strips under the head, along the flank and on the rump are turned up
// on themselves, so their black inside lies on the body as stripes, and the
// strips between them are tucked inside. A strip cut along the back becomes
// the tail, whose tip is turned out black as a tuft, and a short strip at the
// head stands up as the ear.

import { bi } from '../../../../core/i18n';
import type { ModelDef, Op } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { H, bellySlits, halfFold, reverse, slit, swing, tuckFar, tuckNear } from './_profile';
import { courseOrigin, designNote2, square } from './_kit';

/** Height of the belly line: the slits reach it, the legs hang below it. */
const B = 0.25;
/** Middles of the stripe strips (under the neck, on the flank, on the rump) and their width. */
const STRIPES = [0.09, 0.37, 0.45, 0.53, 0.61, 0.91];
const SW = 0.04;
/** Slits: the front leg (0.2–0.3), the back leg (0.72–0.82) and both sides of every stripe. */
const SLITS = [0.2, 0.3, ...STRIPES.flatMap((x) => [x - SW / 2, x + SW / 2]), 0.72, 0.82].sort((a, b) => a - b);
/** Middles of the strips tucked inside: every strip that is neither a leg nor a stripe. */
const TUCKED = [0.035, 0.145, 0.325, 0.41, 0.49, 0.57, 0.68, 0.855, 0.965];
/** The tail strip along the back from the rump to x = 0.72; the ear strip along the top of the head to x = 0.16. */
const TW = 0.04;
const EW = 0.05;

const up = (layer: 'near' | 'far') => (x: number): Op =>
  layer === 'near'
    ? valley({ line: L.now([0, B], [1, B]), moving: P.now(x, B / 4), layers: { top: 1 } })
    : mountain({ line: L.now([0, B], [1, B]), moving: P.now(x, B / 4), layers: { bottom: 1 } });

export const zebra: ModelDef = {
  id: 'origami.model.zebra',
  title: bi('Зебра', 'Zebra'),
  blurb: bi('Белая зебра в чёрную полоску в профиль: полосы от шеи до крупа и хвост с чёрной кисточкой.', 'A white zebra with black stripes in profile: stripes from the neck to the rump and a tail with a black tuft.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['zebra', 'stripes', 'savanna'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.outside-reverse', 'origami.kirigami'] },
  paper: { ...square('paper.white', ['kami'], [20, 30], 'paper.black'), cuts: true },
  difficulty: 3,
  minutes: 25,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории и заменила козу, которая в профиль читалась как собака или лошадь. Зебру узнают по чёрным полосам на белом, поэтому полосы сделаны тем же приёмом, что у тигра: квадрат сложен пополам, нижняя половина разрезана на полоски, и каждая узкая полоска отогнута вверх на себя, так что её чёрная изнанка ложится на бок. Полосы идут от шеи до крупа, а кисточка хвоста вывернута наружу чёрной стороной.',
    'Designed for the course in the third pass over the category, replacing the goat, which read as a dog or a horse in profile. A zebra is known by its black stripes on white, so the stripes use the same move as the tiger: the square is folded in half, the lower half is cut into strips, and every narrow strip is folded up on itself, so its black back lies on the flank. The stripes run from the neck to the rump, and the tuft of the tail is turned out black side outward.',
  ),
  steps: [
    {
      do: [halfFold()],
      say: bi(
        'Положите квадрат чёрной стороной вверх и сложите его пополам сверху вниз. Сгиб наверху станет спиной зебры, голова будет слева.',
        'Lay the square black side up and fold it in half from top to bottom. The fold at the top becomes the zebra’s back, and the head will be on the left.',
      ),
      check: bi('Получился прямоугольник, белый с обеих сторон, со сгибом по верхнему краю.', 'The result is a rectangle, white on both sides, with the fold along its top edge.'),
    },
    {
      do: bellySlits(SLITS, B),
      say: bi(
        'Надрежьте нижнюю половину через оба слоя снизу вверх до середины высоты. Два разреза на пятой и на третьей десятой длины отделяют переднюю ногу, два разреза около трёх четвертей длины отделяют заднюю. Кроме того, сделайте пары близких разрезов шириной в двадцать пятую часть длины: одну под головой, четыре между ногами и одну под крупом.',
        'Slit the lower half through both layers from the bottom edge up to half the height. Two cuts at one fifth and three tenths of the length free the front leg, and two cuts near three quarters of the length free the back leg. Then make pairs of close cuts one twenty-fifth of the length apart: one pair under the head, four between the legs and one under the rump.',
      ),
      check: bi('Внизу висят две широкие полоски ног и много узких полосок.', 'The two wide strips of the legs and many narrow strips hang at the bottom.'),
    },
    {
      do: tuckNear(TUCKED, B),
      say: bi(
        'Загните вверх внутрь передний слой каждой полоски, которая не станет ни ногой, ни узкой полоской между парой близких разрезов. Линия сгиба проходит по верхним концам разрезов.',
        'Fold the front layer of every strip that is neither a leg nor a narrow strip between a pair of close cuts up inside. The crease runs along the top ends of the slits.',
      ),
      check: bi('Под телом остались ноги и шесть узких полосок, а между ними видны промежутки.', 'The legs and six narrow strips remain below the body, with gaps between them.'),
    },
    {
      do: tuckFar(TUCKED, B),
      say: bi('Так же загните внутрь задний слой тех же полосок.', 'Fold the back layer of the same strips inside in the same way.'),
      check: bi('Под ровной линией живота висят две ноги и шесть узких полосок.', 'Two legs and six narrow strips hang below the straight line of the belly.'),
    },
    {
      do: STRIPES.map(up('near')),
      say: bi(
        'Отогните передний слой каждой узкой полоски вверх, на бок зебры, по той же линии живота. Полоска перевернётся и покажет чёрную изнанку.',
        'Fold the front layer of each narrow strip up onto the zebra’s side along the same belly line. The strip turns over and shows its black back.',
      ),
      check: bi('От шеи до крупа на белом боку легли чёрные полосы.', 'Black stripes lie on the white side from the neck to the rump.'),
    },
    {
      do: STRIPES.map(up('far')),
      say: bi('Так же отогните вверх задний слой узких полосок, на другой бок зебры.', 'In the same way, fold the back layer of the narrow strips up onto the other side of the zebra.'),
      check: bi('Полосы есть на обоих боках, а под телом остались только ноги.', 'Both sides are striped, and only the legs remain below the body.'),
    },
    {
      do: [slit([1.05, H - TW], [0.72, H - TW])],
      say: bi('Надрежьте оба слоя вдоль спины от заднего края до задней ноги, совсем близко к сгибу: узкая полоска вдоль спины станет хвостом.', 'Slit both layers along the back from the rear edge to above the back leg, very close to the fold: the narrow strip along the back becomes the tail.'),
      check: bi('Вдоль спины от крупа отделилась узкая полоска.', 'A narrow strip has come free along the back from the rump.'),
    },
    {
      do: [swing([0.72, H - TW], [0.8, H], [0.99, H - 0.02])],
      say: bi('Отогните хвост вверх и назад по наклонной линии от конца разреза.', 'Fold the tail up and back along a slanted line from the end of the slit.'),
      check: bi('Хвост поднят над крупом.', 'The tail is raised above the rump.'),
    },
    {
      do: [reverse([0.8, 0.632], [0.97, 0.62], [0.9, 0.67], true)],
      say: bi('Выверните кончик хвоста наружу и вниз: он обернётся вокруг хвоста и покажет чёрную изнанку кисточкой.', 'Outside-reverse fold the tip of the tail downward: it wraps round the tail and shows its black back as a tuft.'),
      check: bi('На конце хвоста чёрная кисточка.', 'A black tuft hangs at the end of the tail.'),
    },
    {
      do: [slit([-0.05, H - EW], [0.16, H - EW])],
      say: bi('Надрежьте оба слоя вдоль макушки от переднего края, коротко и близко к сгибу: эта полоска станет ухом.', 'Slit both layers along the top of the head from the front edge, a short way and close to the fold: this strip becomes the ear.'),
      check: bi('Над головой отделилась короткая узкая полоска.', 'A short narrow strip has come free above the head.'),
    },
    {
      do: [swing([0.16, H - EW], [0.16 - EW, H], [0.01, H - 0.01])],
      say: bi('Отогните полоску вверх по линии под углом сорок пять градусов от конца разреза: ухо встанет торчком.', 'Fold the strip up along a line at forty-five degrees from the end of the slit: the ear stands upright.'),
      check: bi('Над головой стоит ухо, а за ним тянется полосатое тело с хвостом.', 'An ear stands above the head, and the striped body with its tail stretches behind it.'),
    },
  ],
  expect: { flat: { silhouette: [[0.2005, 0], [0.2995, 0], [0.2995, 0.25], [0.7205, 0.25], [0.7205, 0], [0.8195, 0], [0.8195, 0.25], [1, 0.25], [1, 0.4595], [0.72, 0.4595], [0.72, 0.4605], [0.721, 0.4605], [0.8, 0.5], [0.868, 0.5907], [0.8803, 0.5684], [0.9149, 0.5874], [0.894, 0.6254], [0.8471, 0.6287], [0.7506, 0.5], [0.1595, 0.5], [0.1595, 0.61], [0.11, 0.61], [0.11, 0.5], [0.1105, 0.4995], [0.1105, 0.4505], [0.16, 0.4505], [0.16, 0.4495], [0, 0.4495], [0, 0.25], [0.2005, 0.25]] } },
};

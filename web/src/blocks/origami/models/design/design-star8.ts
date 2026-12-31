// The eight-pointed star of module 14: the blintz base with its four flaps
// folded back out. Four rays are flaps, the other four are the corners of
// the square, so the lesson can compare a ray that costs a whole flap with
// a ray that comes for free.

import { bi } from '../../../../core/i18n';
import { L, P } from '../../../../engine/fold/refs';
import { use, valley } from '../../../../engine/fold/ops';
import type { ModelDef, Vec2 } from '../../../../engine/fold/types';

const now = (a: Vec2, b: Vec2) => L.now(a, b);

export const designStar8: ModelDef = {
  id: 'origami.model.design-star8',
  title: bi('Восьмиконечная звезда', 'Eight-pointed star'),
  blurb: bi(
    'Звезда из базовой формы «блинчик»: четыре луча дают отогнутые клапаны, а ещё четыре луча дают углы квадрата.',
    'A star from the blintz base: four rays come from flaps folded back out, and four more come from the corners of the square.',
  ),
  origin: {
    kind: 'course',
    note: bi('Модель собрана для курса damn.academy из базовой формы «блинчик».', 'Put together for the damn.academy course from the blintz base.'),
    sources: [],
  },
  designNote: bi(
    'Четыре угла листа складываются к центру, и получается квадрат вдвое меньше листа с четырьмя клапанами. Каждый клапан отгибается обратно наружу по линии, проведённой на трети его высоты от сгиба, поэтому кончик выступает за край квадрата тоже на треть высоты клапана. Отогнутые кончики показывают изнанку бумаги, а углы квадрата остаются лицевого цвета, так что лучи чередуют цвета. Клапанами здесь служат только четыре луча из восьми, и в этом отличие звезды от базы с восемью клапанами, которую упаковывают в уроке: там каждому лучу нужна своя доля листа. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение с авторскими моделями проводит рецензент прав перед выпуском.',
    'The four corners of the sheet are folded to the centre, which gives a square half the size of the sheet with four flaps. Each flap is folded back out along a line a third of its height from the fold, so the tip sticks out past the edge of the square by a third of the flap’s height as well. The folded tips show the back of the paper, while the corners of the square keep the front colour, so the rays alternate in colour. Only four of the eight rays are flaps here, and this is what separates the star from the eight-flap base packed in the lesson, where every ray needs its own share of the sheet. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) for matches with designers’ models before release.',
  ),
  catalog: {
    category: 'design',
    tags: ['star', 'blintz'],
    occasions: ['new-year'],
    sheets: 1,
    bases: ['origami.base.blintz'],
    techniques: ['origami.valley'],
    hidden: true,
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.crimson', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 8,
  steps: [
    use('origami.base.blintz'),
    {
      do: [
        valley({ line: now([2 / 3, 0], [0, 2 / 3]), moving: P.corner('bl') }),
        valley({ line: now([1 / 3, 1], [1, 1 / 3]), moving: P.corner('tr') }),
      ],
      say: bi(
        'Возьмите два противоположных клапана. Отогните каждый обратно наружу по линии, которая идёт параллельно его сгибу на трети высоты клапана.',
        'Take two opposite flaps. Fold each of them back out along a line that runs parallel to its fold, a third of the way up the flap.',
      ),
      check: bi(
        'Кончики двух клапанов выступают за края квадрата и показывают белую сторону бумаги.',
        'The tips of the two flaps stick out past the edges of the square and show the white side of the paper.',
      ),
    },
    {
      do: [
        valley({ line: now([1 / 3, 0], [1, 2 / 3]), moving: P.corner('br') }),
        valley({ line: now([0, 1 / 3], [2 / 3, 1]), moving: P.corner('tl') }),
      ],
      say: bi('Так же отогните два оставшихся клапана.', 'Fold the other two flaps back out in the same way.'),
      check: bi(
        'Получилась восьмиконечная звезда: четыре белых луча из клапанов чередуются с четырьмя красными лучами из углов квадрата.',
        'The result is an eight-pointed star: four white rays from the flaps alternate with four red rays from the corners of the square.',
      ),
    },
  ],
  final: { view: { yaw: 20, pitch: 30 } },
  expect: { flat: { silhouette: /* sil */ [[0.6667,0.8333],[0.5,1],[0.3333,0.8333],[0.1667,0.8333],[0.1667,0.6667],[0,0.5],[0.1667,0.3333],[0.1667,0.1667],[0.3333,0.1667],[0.5,0],[0.6667,0.1667],[0.8333,0.1667],[0.8333,0.3333],[1,0.5],[0.8333,0.6667],[0.8333,0.8333]], tol: 0.01 } },
};

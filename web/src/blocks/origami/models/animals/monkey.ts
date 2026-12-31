// Monkey (monkey): a two-colour head from a triangle, pass 2 of the animals
// category. The pink inside of the paper gives the bare face; the brown outside
// gives the hair with its point on the forehead, the mouth and the side ears.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';
import { chinToTop, flapAcross, triangleInside } from './_faces';

export const monkey: ModelDef = {
  id: 'origami.model.monkey',
  title: bi('Обезьяна', 'Monkey'),
  blurb: bi(
    'Мордочка обезьяны: розовое лицо в коричневой шерсти, мыс шерсти на лбу, коричневый рот и круглые уши по бокам.',
    'A monkey’s face: a pink face in brown hair, a point of hair on the forehead, a brown mouth and round ears at the sides.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['monkey', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.brown', ['kami'], [15, 25], 'paper.pink'),
  difficulty: 2,
  minutes: 15,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе по категории: первая обезьяна из треугольника читалась как сова или морда зверя, потому что лицо и шерсть были одного цвета, а уши стояли на макушке. Теперь розовая изнанка становится голым лицом: подбородок переднего слоя поднимают к макушке и отгибают его вершину вниз, и коричневая вершина ложится на лоб мысом шерсти, а задний слой под ним даёт нижнюю часть лица. Кончик заднего подбородка, поднятый вверх, становится ртом, а верхние углы складывают внутрь и выворачивают обратно наружу, и они становятся ушами по бокам головы. Каждая линия проверена складыванием на движке курса.',
    'Designed for the course in the second pass over the category: the first monkey from a triangle read as an owl or an animal’s face because the face and the hair were the same colour and the ears stood on top of the head. Now the pink back of the paper becomes the bare face: the chin of the front layer is lifted to the top of the head and its point is folded back down, so that the brown point lies on the forehead as a point of hair, and the back layer under it gives the lower face. The tip of the back chin, lifted up, becomes the mouth, and the top corners are folded in and turned back out, so that they become ears at the sides of the head. Every line was checked by folding on the course engine.',
    true,
  ),
  steps: [
    triangleInside('розовой', 'pink'),
    chinToTop(
      'Поднимите подбородок только переднего слоя к середине макушки. Нижняя половина головы станет розовой.',
      'Lift the chin of the front layer only to the middle of the top edge. The lower half of the head turns pink.',
      'Вершина переднего слоя лежит точно в середине макушки, а задний слой внизу остался на месте.',
      'The point of the front layer lies exactly at the middle of the top edge, and the back layer below has stayed where it was.',
    ),
    flapAcross(
      0.3,
      [0.95, 0.03],
      'Отогните вершину розового треугольника вниз так, чтобы она легла чуть ниже его основания. Коричневая вершина ляжет на лоб мысом шерсти, а розовое станет лицом.',
      'Fold the point of the pink triangle down so that it lies a little below the triangle’s base. The brown point lies on the forehead as a point of hair, and the pink becomes the face.',
      'Коричневый мыс смотрит вниз посередине лба, а по бокам от него одинаковые розовые щёки.',
      'The brown point faces down in the middle of the forehead, with matching pink cheeks on either side of it.',
    ),
    flapAcross(
      -0.12,
      [0.03, 0.95],
      'Поднимите самый кончик заднего подбородка вверх: он покажет коричневую сторону и станет ртом.',
      'Lift the very tip of the back chin up: it shows the brown side and becomes the mouth.',
      'Внизу лица виден маленький коричневый треугольник рта.',
      'A small brown triangle of mouth shows at the bottom of the face.',
    ),
    {
      do: [valley({ line: L.now([0.14, 0.6], [0.14, -0.3]), moving: P.corner('tr') }), valley({ line: L.now([0.86, 0.6], [0.86, -0.3]), moving: P.corner('bl') })],
      say: bi(
        'Сложите оба верхних угла через все слои на морду по вертикальным линиям так, чтобы их кончики почти встретились в середине верхнего края.',
        'Fold both top corners through all layers onto the face along vertical lines, so that their tips almost meet at the middle of the top edge.',
      ),
      check: bi('Голова стала уже, а кончики двух углов лежат у середины верхнего края, не заходя друг на друга.', 'The head is narrower now, and the tips of the two corners lie near the middle of the top edge without overlapping.'),
    },
    {
      do: [valley({ line: L.now([0.24, 0.6], [0.24, -0.3]), moving: P.paper(0.97, 0.9), layers: { top: 2 } })],
      say: bi(
        'Выверните левый угол обратно наружу по вертикальной линии правее первой складки: он встанет сбоку от головы ухом.',
        'Turn the left corner back out along a vertical line to the right of the first fold: it stands at the side of the head as an ear.',
      ),
      check: bi('Левое ухо торчит в сторону вровень с макушкой, а у его основания видна полоска первого сгиба.', 'The left ear sticks out to the side level with the top of the head, and a strip of the first fold shows at its base.'),
    },
    {
      do: [valley({ line: L.now([0.76, 0.6], [0.76, -0.3]), moving: P.paper(0.1, 0.03), layers: { top: 2 } })],
      say: bi('Так же выверните правый угол, чтобы оба уха встали одинаково.', 'Turn the right corner out in the same way, so that both ears stand alike.'),
      check: bi('Два одинаковых уха торчат по бокам головы.', 'Two matching ears stick out at the sides of the head.'),
    },
    {
      do: [
        mountain({ line: L.now([0.02, 0.55], [0.02, 0.3]), moving: P.corner('tr'), layers: 'all' }),
        mountain({ line: L.now([0.98, 0.55], [0.98, 0.3]), moving: P.corner('bl'), layers: 'all' }),
      ],
      say: bi('Отогните кончики ушей назад горой, чтобы уши стали округлыми.', 'Mountain-fold the tips of the ears behind, so that the ears become rounded.'),
      check: bi('Кончики обоих ушей срезаны одинаково и спрятаны сзади.', 'The tips of both ears are cut off by the same amount and tucked behind.'),
    },
  ],
  expect: { flat: { silhouette: [[0.02, 0.5], [0.02, 0.4729], [0.14, 0.3529], [0.14, 0.1529], [0.4129, -0.12], [0.5871, -0.12], [0.86, 0.1529], [0.86, 0.3529], [0.98, 0.4729], [0.98, 0.5]] } },
};

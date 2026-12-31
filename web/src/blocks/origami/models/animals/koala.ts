// Koala (koala): a two-colour head from a triangle, pass 2 of the animals
// category. The big ears are the top corners folded in and back out; the big
// black nose is the inside of the paper, uncovered by the chins of the two layers.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';
import { flapAcross, triangleInside } from './_faces';

/** Where the corners are first folded in (x of the vertical crease) and where the ear crease starts on the top edge. */
const A = 0.14, B = 0.24;

export const koala: ModelDef = {
  id: 'origami.model.koala',
  title: bi('Коала', 'Koala'),
  blurb: bi(
    'Серая коала с большими ушами, которые торчат в стороны, и крупным чёрным носом посередине морды.',
    'A grey koala with big ears that stick out to the sides and a large black nose in the middle of the face.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['koala', 'face', 'australia'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.grey', ['kami'], [15, 25], 'paper.black'),
  difficulty: 2,
  minutes: 15,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе по категории: первая голова коалы из треугольника читалась как морда кошки или собаки, потому что уши были узкими, а нос маленьким. Теперь каждый верхний угол сначала складывают на морду, а потом выворачивают обратно наружу и вверх, и он становится широким ухом с притуплённым кончиком; крупный чёрный нос получается, когда подбородок переднего слоя поднимают и притупляют, а подбородок заднего слоя подводят под нос серой мордочкой. Каждая линия проверена складыванием на движке курса.',
    'Designed for the course in the second pass over the category: the first koala head from a triangle read as a cat’s or a dog’s face because its ears were narrow and its nose small. Now each top corner is first folded onto the face and then turned back out and up, so that it becomes a wide ear with a blunted tip; the large black nose appears when the chin of the front layer is lifted and blunted, and the chin of the back layer is brought up under the nose as a grey muzzle. Every line was checked by folding on the course engine.',
    true,
  ),
  steps: [
    triangleInside('чёрной', 'black'),
    {
      do: [valley({ line: L.now([A, 0.6], [A, -0.3]), moving: P.corner('tr') }), valley({ line: L.now([1 - A, 0.6], [1 - A, -0.3]), moving: P.corner('bl') })],
      say: bi(
        'Сложите оба верхних угла через все слои на морду по вертикальным линиям так, чтобы их кончики почти встретились в середине верхнего края.',
        'Fold both top corners through all layers onto the face along vertical lines, so that their tips almost meet at the middle of the top edge.',
      ),
      check: bi('Голова стала уже, а кончики двух углов лежат у середины верхнего края, не заходя друг на друга.', 'The head is narrower now, and the tips of the two corners lie near the middle of the top edge without overlapping.'),
    },
    {
      do: [valley({ line: L.now([B, 0.5], [A + 0.01, A + 0.023]), moving: P.paper(0.97, 0.9), layers: { top: 2 } })],
      say: bi(
        'Выверните левый угол обратно наружу и вверх по косой линии, которая идёт от верхнего края к нижнему краю этого угла. Угол встанет над головой широким ухом.',
        'Turn the left corner back out and up along a slanting line that runs from the top edge to the lower edge of that corner. The corner stands above the head as a wide ear.',
      ),
      check: bi('Левое ухо торчит вверх и в сторону, а у основания уха видна узкая полоска первого сгиба.', 'The left ear sticks up and out, and a narrow strip of the first fold shows at the base of the ear.'),
    },
    {
      do: [valley({ line: L.now([1 - B, 0.5], [0.99 - A, A + 0.023]), moving: P.paper(0.1, 0.03), layers: { top: 2 } })],
      say: bi('Так же выверните правый угол, чтобы оба уха встали одинаково.', 'Turn the right corner out in the same way, so that both ears stand alike.'),
      check: bi('Два уха одинаковой величины стоят по сторонам головы.', 'Two ears of the same size stand at the sides of the head.'),
    },
    flapAcross(
      0.02,
      [0.95, 0.03],
      'Поднимите подбородок только переднего слоя вверх по линии чуть выше подбородка заднего слоя: в середине морды появится большой чёрный треугольник.',
      'Lift the chin of the front layer only along a line a little above the chin of the back layer: a big black triangle appears in the middle of the face.',
      'Чёрный треугольник стоит вершиной вверх посередине морды, а задний слой внизу остался на месте.',
      'The black triangle stands point up in the middle of the face, and the back layer below has stayed where it was.',
    ),
    flapAcross(
      0.2,
      [0.985, 0.01],
      'Отогните вершину чёрного треугольника вниз, чтобы нос стал широким и тупым сверху.',
      'Fold the point of the black triangle down, so that the nose becomes wide and blunt at the top.',
      'Верх носа стал прямым, и на нём виден маленький серый треугольник.',
      'The top of the nose is straight now, with a small grey triangle on it.',
    ),
    flapAcross(
      -0.07,
      [0.03, 0.95],
      'Поднимите подбородок заднего слоя под нос: он ляжет серой мордочкой, и низ головы станет прямым.',
      'Lift the chin of the back layer up under the nose: it lies as a grey muzzle, and the bottom of the head becomes straight.',
      'Под чёрным носом виден серый треугольник мордочки, а низ головы прямой.',
      'A grey triangle of muzzle shows under the black nose, and the bottom of the head is straight.',
    ),
    {
      do: [
        mountain({ line: L.now([0.09, 0.586], [0.0545, 0.517]), moving: P.corner('tr'), layers: 'all' }),
        mountain({ line: L.now([0.91, 0.586], [0.9455, 0.517]), moving: P.corner('bl'), layers: 'all' }),
      ],
      say: bi('Отогните кончики ушей назад горой, чтобы уши стали округлыми.', 'Mountain-fold the tips of the ears behind, so that the ears become rounded.'),
      check: bi('Кончики обоих ушей срезаны одинаково и спрятаны сзади.', 'The tips of both ears are cut off by the same amount and tucked behind.'),
    },
  ],
  expect: { flat: { silhouette: [[0.76, 0.5], [0.24, 0.5], [0.1492, 0.5522], [0.1576, 0.5554], [0.0901, 0.5862], [0.0545, 0.5169], [0.14, 0.1998], [0.14, 0.1529], [0.3629, -0.07], [0.6371, -0.07], [0.86, 0.1529], [0.86, 0.1998], [0.9455, 0.5169], [0.9099, 0.5862], [0.8424, 0.5554], [0.8508, 0.5522]] } },
};

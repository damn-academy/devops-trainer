// Owl (owl): a two-colour head from a triangle, pass 2 of the animals
// category. The white inside of the paper gives the two facial discs round the
// eyes, the brown outside the beak between them, the breast and the ear tufts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';
import { chinToTop, flapAcross, triangleInside } from './_faces';

export const owl: ModelDef = {
  id: 'origami.model.owl',
  title: bi('Сова', 'Owl'),
  blurb: bi(
    'Сова с перьевыми ушками, двумя белыми лицевыми дисками вокруг глаз и коричневым клювом между ними; из влажной бумаги лицо получается вогнутым.',
    'An owl with feather tufts, two white facial discs round the eyes and a brown beak between them; from damp paper the face comes out cupped.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['owl', 'bird', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.wet-folding'] },
  paper: square('paper.brown', ['elephant-hide', 'kami'], [15, 25], 'paper.white'),
  difficulty: 3,
  minutes: 15,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе по категории: первая сова из треугольника читалась как морда зверя с белой мордочкой, потому что у неё не было ни глаз, ни клюва. Теперь подбородок переднего слоя поднимают к макушке и отгибают его вершину вниз: белая изнанка ложится двумя лицевыми дисками вокруг глаз, а коричневая вершина между ними становится клювом. Подбородок заднего слоя, поднятый вверх, даёт коричневую грудку, а верхние углы, поднятые последними, становятся перьевыми ушками. Каждая линия проверена складыванием на движке курса.',
    'Designed for the course in the second pass over the category: the first owl from a triangle read as an animal’s face with a white muzzle because it had neither eyes nor a beak. Now the chin of the front layer is lifted to the top of the head and its point is folded back down: the white inside lies as two facial discs round the eyes, and the brown point between them becomes the beak. The chin of the back layer, lifted up, gives the brown breast, and the top corners, raised last, become the feather tufts. Every line was checked by folding on the course engine.',
    true,
  ),
  steps: [
    triangleInside('белой', 'white'),
    chinToTop(
      'Поднимите подбородок только переднего слоя к середине макушки. Нижняя половина головы станет белой.',
      'Lift the chin of the front layer only to the middle of the top edge. The lower half of the head turns white.',
      'Вершина переднего слоя лежит точно в середине макушки, а задний слой внизу остался на месте.',
      'The point of the front layer lies exactly at the middle of the top edge, and the back layer below has stayed where it was.',
    ),
    flapAcross(
      0.3,
      [0.95, 0.03],
      'Отогните вершину белого треугольника вниз так, чтобы она легла чуть ниже его основания. Коричневая вершина станет клювом, а белое по бокам от неё станет двумя лицевыми дисками вокруг глаз.',
      'Fold the point of the white triangle down so that it lies a little below the triangle’s base. The brown point becomes the beak, and the white on either side of it becomes the two facial discs round the eyes.',
      'Между двумя одинаковыми белыми дисками смотрит вниз коричневый клюв.',
      'A brown beak points down between two matching white discs.',
    ),
    flapAcross(
      -0.03,
      [0.01, 0.985],
      'Поднимите подбородок заднего слоя, чтобы его вершина коснулась клюва. Он ляжет коричневой грудкой под глазами.',
      'Lift the chin of the back layer so that its point touches the beak. It lies as a brown breast under the eyes.',
      'Низ головы стал прямым, а коричневая грудка встречается с клювом.',
      'The bottom of the head is now straight, and the brown breast meets the beak.',
    ),
    {
      do: [valley({ line: L.now([-0.06, 0.5], [0.09, 0.203]), moving: P.corner('tr') }), valley({ line: L.now([1.06, 0.5], [0.91, 0.203]), moving: P.corner('bl') })],
      say: bi(
        'Сложите оба верхних угла через все слои вверх долиной по линии от верхнего края к боковому: углы встанут над головой перьевыми ушками.',
        'Valley-fold both top corners up through all layers along the line from the top edge to the side edge: the corners stand above the head as feather tufts.',
      ),
      check: bi('Над головой стоят два одинаковых острых ушка, наклонённых к середине.', 'Two matching pointed tufts stand above the head, leaning towards the middle.'),
    },
  ],
  expect: { flat: { silhouette: [[0.9548, 0.5], [0.0452, 0.5], [0.0273, 0.6184], [-0.06, 0.5], [0.0901, 0.2028], [0.3229, -0.03], [0.6771, -0.03], [0.9099, 0.2028], [1.06, 0.5], [0.9727, 0.6184]] } },
};

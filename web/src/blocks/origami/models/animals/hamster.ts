// Hamster (hamster): a two-colour head from a triangle, pass 2 of the animals
// category. The white inside of the paper gives the full white cheeks and the
// muzzle under an orange cap; the ears are small and rounded.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';
import { flapAcross, triangleInside } from './_faces';

export const hamster: ModelDef = {
  id: 'origami.model.hamster',
  title: bi('Хомяк', 'Hamster'),
  blurb: bi(
    'Хомяк с рыжей шапочкой, широкими белыми щеками, плоским подбородком и маленькими круглыми ушами.',
    'A hamster with an orange cap, wide white cheeks, a flat chin and small round ears.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['hamster', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.orange', ['kami'], [15, 25], 'paper.white'),
  difficulty: 2,
  minutes: 12,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе по категории: первый хомяк из треугольника читался как мордочка лисы, потому что у него был острый подбородок и острые уши. Теперь подбородок переднего слоя поднимают так, что белая изнанка ложится широкими щеками, подбородок заднего слоя убирают назад, и низ головы становится плоским и широким, а уши складывают внутрь, выворачивают наружу и притупляют, чтобы они стали маленькими и круглыми. Каждая линия проверена складыванием на движке курса.',
    'Designed for the course in the second pass over the category: the first hamster from a triangle read as a fox’s face because it had a sharp chin and sharp ears. Now the chin of the front layer is lifted so that the white inside lies as wide cheeks, the chin of the back layer is tucked behind, so that the bottom of the head becomes flat and wide, and the ears are folded in, turned back out and blunted, so that they become small and round. Every line was checked by folding on the course engine.',
    true,
  ),
  steps: [
    triangleInside('белой', 'white'),
    flapAcross(
      0.06,
      [0.95, 0.03],
      'Поднимите подбородок только переднего слоя по линии чуть выше подбородка заднего слоя: в нижней части головы появятся белые щёки.',
      'Lift the chin of the front layer only along a line a little above the chin of the back layer: white cheeks appear in the lower part of the head.',
      'Белый треугольник стоит вершиной вверх, а под ним белеет задний слой.',
      'The white triangle stands point up, and the back layer shows white below it.',
    ),
    flapAcross(
      0.22,
      [0.985, 0.01],
      'Отогните вершину белого треугольника вниз: рыжий кончик ляжет между щеками маленьким носом.',
      'Fold the point of the white triangle down: the orange tip lies between the cheeks as a small nose.',
      'Между щеками виден рыжий треугольник носа, направленный вниз.',
      'An orange triangle of nose points down between the cheeks.',
    ),
    {
      do: [mountain({ line: L.now([-0.3, -0.04], [1.3, -0.04]), moving: P.paper(0.03, 0.95), layers: 'all' })],
      say: bi('Отогните подбородок назад горой по прямой линии: низ головы станет широким и плоским.', 'Mountain-fold the chin behind along a straight line: the bottom of the head becomes wide and flat.'),
      check: bi('Низ головы стал прямым краем, а белые щёки доходят до него.', 'The bottom of the head is a straight edge now, and the white cheeks reach down to it.'),
    },
    {
      do: [valley({ line: L.now([0.07, 0.6], [0.07, -0.3]), moving: P.corner('tr') }), valley({ line: L.now([0.93, 0.6], [0.93, -0.3]), moving: P.corner('bl') })],
      say: bi(
        'Сложите оба верхних угла через все слои на морду по вертикальным линиям недалеко от краёв головы.',
        'Fold both top corners through all layers onto the face along vertical lines not far from the sides of the head.',
      ),
      check: bi('Кончики обоих углов лежат на рыжей шапочке, не доходя до середины.', 'The tips of both corners lie on the orange cap without reaching the middle.'),
    },
    {
      do: [valley({ line: L.now([0.15, 0.5], [0.08, 0.233]), moving: P.paper(0.97, 0.9), layers: { top: 2 } })],
      say: bi(
        'Выверните левый угол обратно наружу и вверх по косой линии от верхнего края к нижнему краю угла: он встанет над головой ухом.',
        'Turn the left corner back out and up along a slanting line from the top edge to the lower edge of the corner: it stands above the head as an ear.',
      ),
      check: bi('Левое ухо торчит вверх и в сторону.', 'The left ear sticks up and out.'),
    },
    {
      do: [valley({ line: L.now([0.85, 0.5], [0.92, 0.233]), moving: P.paper(0.1, 0.03), layers: { top: 2 } })],
      say: bi('Так же выверните правый угол.', 'Turn the right corner out in the same way.'),
      check: bi('Два одинаковых уха стоят по углам головы.', 'Two matching ears stand at the corners of the head.'),
    },
    {
      do: [
        mountain({ line: L.now([0.024, 0.521], [0.241, 0.653]), moving: P.corner('tr'), layers: 'all' }),
        mountain({ line: L.now([0.976, 0.521], [0.759, 0.653]), moving: P.corner('bl'), layers: 'all' }),
      ],
      say: bi('Отогните кончики ушей назад горой поперёк уха: уши станут маленькими и круглыми.', 'Mountain-fold the tips of the ears behind across each ear: the ears become small and round.'),
      check: bi('Кончики обоих ушей спрятаны сзади, и уши стали низкими и круглыми.', 'The tips of both ears are tucked behind, and the ears are now low and round.'),
    },
  ],
  expect: { flat: { silhouette: [[0.85, 0.5], [0.15, 0.5], [0.0666, 0.5469], [0.003, 0.5082], [0.07, 0.2685], [0.07, 0.2229], [0.3329, -0.04], [0.6671, -0.04], [0.93, 0.2229], [0.93, 0.2685], [0.997, 0.5082], [0.9334, 0.5469]] } },
};

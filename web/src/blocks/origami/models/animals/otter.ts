// Otter (otter): a two-colour head from a triangle, pass 2 of the animals
// category. A pleat on the chin shows a broad white muzzle under a brown nose,
// the chin is cut off flat, and the side corners become small ears.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';
import { flapAcross, triangleInside } from './_faces';

export const otter: ModelDef = {
  id: 'origami.model.otter',
  title: bi('Выдра', 'Otter'),
  blurb: bi(
    'Выдра с плоской коричневой головой, широкой белой мордой, коричневым носом и маленькими ушами по бокам.',
    'An otter with a flat brown head, a broad white muzzle, a brown nose and small ears at the sides.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['otter', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.brown', ['kami'], [15, 25], 'paper.white'),
  difficulty: 2,
  minutes: 12,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе по категории: первая выдра из треугольника читалась как мордочка лисы, потому что у неё был острый подбородок и не было светлой морды. Теперь подбородок переднего слоя поднимают и отгибают его вершину обратно вниз: белая изнанка ложится широкой мордой, а коричневая вершина становится носом. Подбородок заднего слоя отгибают назад, и низ головы становится плоским, а боковые углы складывают внутрь и выворачивают обратно, и они становятся маленькими ушами по бокам головы. Каждая линия проверена складыванием на движке курса.',
    'Designed for the course in the second pass over the category: the first otter from a triangle read as a fox’s face because it had a pointed chin and no light muzzle. Now the chin of the front layer is lifted and its point folded back down: the white inside lies as a broad muzzle, and the brown point becomes the nose. The chin of the back layer is folded behind so that the bottom of the head becomes flat, and the side corners are folded in and turned back out, so that they become small ears at the sides of the head. Every line was checked by folding on the course engine.',
    true,
  ),
  steps: [
    triangleInside('белой', 'white'),
    flapAcross(
      0.06,
      [0.985, 0.01],
      'Поднимите подбородок только переднего слоя вверх по горизонтальной линии, которая лежит выше подбородка примерно на треть высоты головы.',
      'Lift the chin of the front layer only up along a horizontal line about a third of the head’s height above the chin.',
      'На морде стоит белый треугольник вершиной вверх, а под ним белеет подбородок заднего слоя.',
      'A white triangle stands point up on the face, and the white chin of the back layer shows below it.',
    ),
    flapAcross(
      0.22,
      [0.95, 0.03],
      'Отогните вершину белого треугольника обратно вниз так, чтобы она легла чуть ниже его основания. Коричневая вершина станет носом.',
      'Fold the point of the white triangle back down so that it lies a little below the triangle’s base. The brown point becomes the nose.',
      'Коричневый нос смотрит вниз посередине белой морды.',
      'The brown nose points down in the middle of the white muzzle.',
    ),
    {
      do: [mountain({ line: L.now([-0.3, -0.04], [1.3, -0.04]), moving: P.paper(0.03, 0.95), layers: 'all' })],
      say: bi('Отогните подбородок назад горой по прямой линии чуть ниже основания белого треугольника.', 'Mountain-fold the chin behind along a straight line a little below the base of the white triangle.'),
      check: bi('Низ головы стал прямым краем, а белая морда доходит до него.', 'The bottom of the head is a straight edge now, and the white muzzle reaches down to it.'),
    },
    {
      do: [valley({ line: L.now([0.14, 0.6], [0.14, -0.3]), moving: P.corner('tr') }), valley({ line: L.now([0.86, 0.6], [0.86, -0.3]), moving: P.corner('bl') })],
      say: bi('Сложите оба верхних угла через все слои на голову по вертикальным линиям.', 'Fold both top corners through all layers onto the head along vertical lines.'),
      check: bi('Кончики обоих углов лежат на лбу и почти встречаются посередине.', 'The tips of both corners lie on the forehead and almost meet in the middle.'),
    },
    {
      do: [valley({ line: L.now([0.24, 0.6], [0.24, -0.3]), moving: P.paper(0.97, 0.9), layers: { top: 2 } })],
      say: bi('Выверните левый угол обратно наружу по вертикальной линии правее первой складки.', 'Turn the left corner back out along a vertical line to the right of the first fold.'),
      check: bi('Левый угол торчит в сторону вровень с макушкой.', 'The left corner sticks out to the side level with the top of the head.'),
    },
    {
      do: [valley({ line: L.now([0.76, 0.6], [0.76, -0.3]), moving: P.paper(0.1, 0.03), layers: { top: 2 } })],
      say: bi('Так же выверните правый угол.', 'Turn the right corner out in the same way.'),
      check: bi('Оба угла торчат по бокам одинаково.', 'Both corners stick out at the sides alike.'),
    },
    {
      do: [
        mountain({ line: L.now([0.04, 0.6], [0.04, 0.3]), moving: P.corner('tr'), layers: 'all' }),
        mountain({ line: L.now([0.96, 0.6], [0.96, 0.3]), moving: P.corner('bl'), layers: 'all' }),
      ],
      say: bi('Отогните назад кончики обоих торчащих углов, чтобы остались маленькие уши.', 'Fold the tips of both sticking-out corners behind, so that small ears are left.'),
      check: bi('По бокам головы остались два маленьких одинаковых уха.', 'Two small matching ears are left at the sides of the head.'),
    },
  ],
  expect: { flat: { silhouette: [[0.04, 0.5], [0.04, 0.4529], [0.14, 0.3529], [0.14, 0.1529], [0.3329, -0.04], [0.6671, -0.04], [0.86, 0.1529], [0.86, 0.3529], [0.96, 0.4529], [0.96, 0.5]] } },
};

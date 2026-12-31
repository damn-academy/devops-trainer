// Beaver (beaver): a two-colour head from a triangle, pass 2 of the animals
// category. Two pleats on the chin show the white inside as two big front teeth
// with a brown nose and a brown gap between them; the ears are small stubs.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';
import { flapAcross, triangleInside } from './_faces';

export const beaver: ModelDef = {
  id: 'origami.model.beaver',
  title: bi('Бобр', 'Beaver'),
  blurb: bi(
    'Бобр с широкой коричневой мордой, маленькими ушами и двумя большими белыми передними зубами под коричневым носом.',
    'A beaver with a wide brown face, small ears and two big white front teeth under a brown nose.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['beaver', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.brown', ['kami'], [15, 25], 'paper.white'),
  difficulty: 2,
  minutes: 12,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе по категории: первый бобр из треугольника читался как мордочка лисы, потому что у него не было зубов, по которым бобра узнают сразу. Теперь подбородок переднего слоя поднимают и отгибают обратно вниз, и его коричневая вершина становится носом. Под ним открывается белый подбородок заднего слоя, а кончик этого подбородка, поднятый вверх, ложится коричневым клином и делит белое на два передних зуба. Боковые углы складывают внутрь и выворачивают обратно, и они становятся маленькими ушами. Каждая линия проверена складыванием на движке курса.',
    'Designed for the course in the second pass over the category: the first beaver from a triangle read as a fox’s face because it had no teeth, the feature by which a beaver is recognised at once. Now the chin of the front layer is lifted and folded back down, so that its brown point becomes the nose. Under it the white chin of the back layer is uncovered, and the tip of that chin, lifted up, lies as a brown wedge that divides the white into two front teeth. The side corners are folded in and turned back out, so that they become small ears. Every line was checked by folding on the course engine.',
    true,
  ),
  steps: [
    triangleInside('белой', 'white'),
    flapAcross(
      -0.02,
      [0.985, 0.01],
      'Поднимите подбородок только переднего слоя вверх по горизонтальной линии, которая лежит выше подбородка примерно на четверть высоты головы. Под ним откроется белый подбородок заднего слоя.',
      'Lift the chin of the front layer only up along a horizontal line about a quarter of the head’s height above the chin. The white chin of the back layer is uncovered below it.',
      'Над белым подбородком заднего слоя стоит белый треугольник переднего слоя вершиной вверх.',
      'Above the white chin of the back layer the white triangle of the front layer stands point up.',
    ),
    flapAcross(
      0.06,
      [0.95, 0.03],
      'Отогните вершину белого треугольника обратно вниз так, чтобы она легла чуть ниже его основания. Коричневая вершина станет носом.',
      'Fold the point of the white triangle back down so that it lies a little below the triangle’s base. The brown point becomes the nose.',
      'Коричневый нос смотрит вниз, а по бокам от него остались узкие белые полоски.',
      'The brown nose points down, with narrow white strips left on either side of it.',
    ),
    flapAcross(
      -0.13,
      [0.03, 0.95],
      'Поднимите кончик белого подбородка вверх так, чтобы он коснулся носа. Коричневый клин разделит белое на два зуба.',
      'Lift the tip of the white chin up so that it touches the nose. The brown wedge divides the white into two teeth.',
      'Внизу морды видны два одинаковых белых зуба, а между ними коричневый клин.',
      'Two matching white teeth show at the bottom of the face, with a brown wedge between them.',
    ),
    {
      do: [valley({ line: L.now([0.18, 0.6], [0.18, -0.3]), moving: P.corner('tr') }), valley({ line: L.now([0.82, 0.6], [0.82, -0.3]), moving: P.corner('bl') })],
      say: bi('Сложите оба верхних угла через все слои на морду по вертикальным линиям.', 'Fold both top corners through all layers onto the face along vertical lines.'),
      check: bi('Голова стала уже, а кончики углов лежат на лбу и не заходят друг на друга.', 'The head is narrower now, and the tips of the corners lie on the forehead without overlapping.'),
    },
    {
      do: [valley({ line: L.now([0.28, 0.6], [0.28, -0.3]), moving: P.paper(0.97, 0.9), layers: { top: 2 } })],
      say: bi('Выверните левый угол обратно наружу по вертикальной линии правее первой складки.', 'Turn the left corner back out along a vertical line to the right of the first fold.'),
      check: bi('Левый угол торчит в сторону вровень с макушкой.', 'The left corner sticks out to the side level with the top of the head.'),
    },
    {
      do: [valley({ line: L.now([0.72, 0.6], [0.72, -0.3]), moving: P.paper(0.1, 0.03), layers: { top: 2 } })],
      say: bi('Так же выверните правый угол.', 'Turn the right corner out in the same way.'),
      check: bi('Оба угла торчат по бокам одинаково.', 'Both corners stick out at the sides alike.'),
    },
    {
      do: [
        mountain({ line: L.now([0.12, 0.6], [0.12, 0.3]), moving: P.corner('tr'), layers: 'all' }),
        mountain({ line: L.now([0.88, 0.6], [0.88, 0.3]), moving: P.corner('bl'), layers: 'all' }),
      ],
      say: bi('Отогните назад большую часть каждого торчащего угла, чтобы остались маленькие уши.', 'Fold most of each sticking-out corner behind, so that small ears are left.'),
      check: bi('По бокам макушки остались два маленьких одинаковых уха.', 'Two small matching ears are left at the sides of the top of the head.'),
    },
  ],
  expect: { flat: { silhouette: [[0.12, 0.5], [0.12, 0.3729], [0.18, 0.3129], [0.18, 0.1129], [0.4229, -0.13], [0.5771, -0.13], [0.82, 0.1129], [0.82, 0.3129], [0.88, 0.3729], [0.88, 0.5]] } },
};

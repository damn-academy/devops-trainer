// Hippo (hippo): a two-colour head from a triangle, pass 2 of the animals
// category. The head stays very wide, the chin is cut off straight as a broad
// muzzle, a pleat shows two black nostrils on it, and the corners folded
// behind leave two tiny ears on top.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';
import { flapAcross, triangleInside } from './_faces';

export const hippo: ModelDef = {
  id: 'origami.model.hippo',
  title: bi('Бегемот', 'Hippo'),
  blurb: bi(
    'Бегемот с очень широкой серой головой, прямой широкой мордой, двумя чёрными ноздрями и крошечными ушами на макушке.',
    'A hippo with a very wide grey head, a broad straight muzzle, two black nostrils and tiny ears on top.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['hippo', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: square('paper.grey', ['kami'], [15, 25], 'paper.black'),
  difficulty: 2,
  minutes: 10,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе по категории: первый бегемот из треугольника читался как мордочка лисы, потому что у него был острый подбородок и острые уши. Теперь подбородок срезают прямо высоко над вершиной, и голова становится широкой, как у бегемота. Подбородок переднего слоя поднимают и отгибают его вершину обратно вниз, и чёрная изнанка остаётся по бокам от серого клина двумя ноздрями на краю морды. Верхние углы отгибают назад так, что над макушкой выглядывают только их кончики, и они становятся крошечными ушами. Каждая линия проверена складыванием на движке курса.',
    'Designed for the course in the second pass over the category: the first hippo from a triangle read as a fox’s face because it had a pointed chin and pointed ears. Now the chin is cut off straight high above its point, so that the head becomes as wide as a hippo’s. The chin of the front layer is lifted and its point folded back down, so that the black inside is left on either side of a grey wedge as two nostrils at the edge of the muzzle. The top corners are folded behind so that only their tips peep out above the head, and they become tiny ears. Every line was checked by folding on the course engine.',
    true,
  ),
  steps: [
    triangleInside('чёрной', 'black'),
    flapAcross(
      0.1,
      [0.985, 0.01],
      'Поднимите подбородок только переднего слоя вверх по горизонтальной линии, которая лежит выше подбородка чуть меньше чем на половину высоты головы.',
      'Lift the chin of the front layer only up along a horizontal line a little less than half the head’s height above the chin.',
      'На морде стоит чёрный треугольник вершиной вверх, а под ним виден подбородок заднего слоя.',
      'A black triangle stands point up on the face, and the chin of the back layer shows below it.',
    ),
    flapAcross(
      0.2,
      [0.95, 0.03],
      'Отогните вершину чёрного треугольника обратно вниз так, чтобы она легла чуть ниже его основания. Чёрное останется по бокам двумя ноздрями.',
      'Fold the point of the black triangle back down so that it lies a little below the triangle’s base. The black is left at the sides as two nostrils.',
      'Серый клин смотрит вниз, а по бокам от него два одинаковых чёрных треугольника ноздрей.',
      'The grey wedge points down, with two matching black triangles of nostrils on either side of it.',
    ),
    {
      do: [mountain({ line: L.now([-0.3, 0.1], [1.3, 0.1]), moving: P.paper(0.03, 0.95), layers: 'all' })],
      say: bi(
        'Отогните подбородок заднего слоя назад горой по линии, где кончаются ноздри: морда станет широкой и прямой.',
        'Mountain-fold the chin of the back layer behind along the line where the nostrils end: the muzzle becomes broad and straight.',
      ),
      check: bi('Низ головы стал прямым широким краем, и ноздри стоят прямо на нём.', 'The bottom of the head is now a broad straight edge, and the nostrils stand right on it.'),
    },
    {
      do: [
        mountain({ line: L.now([0.001, 0.5], [0.0746, 0.0]), moving: P.now(-0.1, 0.45), layers: 'all' }),
        mountain({ line: L.now([0.999, 0.5], [0.9254, 0.0]), moving: P.now(1.1, 0.45), layers: 'all' }),
      ],
      say: bi(
        'Отогните оба верхних угла назад горой по почти вертикальным линиям у самых концов макушки. Кончики углов выглянут над головой крошечными ушами.',
        'Mountain-fold both top corners behind along almost vertical lines at the very ends of the top edge. The tips of the corners peep out above the head as tiny ears.',
      ),
      check: bi('Голова осталась широкой, а над её углами торчат два маленьких одинаковых уха.', 'The head is still wide, and two small matching ears stick up above its corners.'),
    },
  ],
  expect: { flat: { silhouette: [[0.8071, 0.1], [0.9631, 0.256], [0.999, 0.5], [0.7997, 0.56], [0.8319, 0.5], [0.1681, 0.5], [0.2003, 0.56], [0.001, 0.5], [0.0369, 0.256], [0.1929, 0.1]] } },
};

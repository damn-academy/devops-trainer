// Goat (goat): a two-colour head from a triangle, pass 2 of the animals
// category. The top corners are reversed out as grey horns, the narrowed head
// stays white, and the chin of the back layer hangs below as a grey beard.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';
import { flapAcross, reverseEars, triangleInside } from './_faces';

export const goat: ModelDef = {
  id: 'origami.model.goat',
  title: bi('Коза', 'Goat'),
  blurb: bi(
    'Коза с длинной белой мордой, двумя серыми рогами над головой и серой бородкой, свисающей вниз.',
    'A goat with a long white face, two grey horns above the head and a grey beard hanging down.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['goat', 'face', 'farm'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.outside-reverse'] },
  paper: square('paper.white', ['kami'], [15, 25], 'paper.grey'),
  difficulty: 2,
  minutes: 10,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе по категории: первая коза из треугольника читалась как мордочка лисы, потому что у неё была короткая широкая голова и не было ни рогов, ни бородки. Теперь верхние углы выворачивают наружу почти вертикально, и серая изнанка встаёт над головой двумя рогами. Подбородок переднего слоя поднимают, и на морде появляется серая полоса носа, а подбородок заднего слоя остаётся висеть внизу серой бородкой. Бока головы отгибают назад, и морда становится длинной и узкой. Каждая линия проверена складыванием на движке курса.',
    'Designed for the course in the second pass over the category: the first goat from a triangle read as a fox’s face because its head was short and wide and it had neither horns nor a beard. Now the top corners are reversed out almost upright, so that the grey inside stands above the head as two horns. The chin of the front layer is lifted, which puts a grey stripe of nose on the face, and the chin of the back layer stays hanging below as a grey beard. The sides of the head are folded behind, so that the face becomes long and narrow. Every line was checked by folding on the course engine.',
    true,
  ),
  steps: [
    triangleInside('серой', 'grey'),
    reverseEars(
      0.1,
      [0.309, -0.016],
      'Выверните оба верхних угла наружу по линиям, которые идут от верхнего края почти вертикально вниз: углы встанут над головой серыми рогами.',
      'Outside-reverse both top corners along lines that run from the top edge almost straight down: the corners stand above the head as grey horns.',
      'Над головой стоят два одинаковых серых рога, почти вертикальных.',
      'Two matching grey horns stand above the head, almost upright.',
    ),
    flapAcross(
      0.0,
      [0.985, 0.01],
      'Поднимите подбородок только переднего слоя вверх по линии, где голова встречается с подбородком заднего слоя. На морде появится серый треугольник носа.',
      'Lift the chin of the front layer only up along the line where the head meets the chin of the back layer. A grey triangle of nose appears on the face.',
      'Серый нос смотрит вершиной вверх, а под ним вниз свисает серый подбородок заднего слоя, который станет бородкой.',
      'The grey nose points up, and below it the grey chin of the back layer hangs down; it becomes the beard.',
    ),
    {
      do: [
        mountain({ line: L.now([0.25, 0.7], [0.29, 0.0]), moving: P.now(0.2, 0.4), layers: 'all' }),
        mountain({ line: L.now([0.75, 0.7], [0.71, 0.0]), moving: P.now(0.8, 0.4), layers: 'all' }),
      ],
      say: bi(
        'Отогните оба бока головы назад горой по линиям, которые идут от основания рогов к краям бородки. Вместе с боками назад уйдут и наружные края рогов.',
        'Mountain-fold both sides of the head behind along lines that run from the base of the horns to the edges of the beard. The outer edges of the horns go behind together with the sides.',
      ),
      check: bi('Морда стала длинной и узкой, рога торчат вверх узкими полосками, а бородка свисает вниз.', 'The face is now long and narrow, the horns stick up as narrow strips, and the beard hangs down.'),
    },
  ],
  expect: { flat: { silhouette: [[0.5833, 0.5], [0.4167, 0.5], [0.4218, 0.5184], [0.3187, 0.5977], [0.3205, 0.7137], [0.253, 0.6482], [0.2879, 0.036], [0.3091, -0.0162], [0.5, -0.2071], [0.6909, -0.0162], [0.7121, 0.036], [0.747, 0.6482], [0.6795, 0.7137], [0.6813, 0.5977], [0.5782, 0.5184]] } },
};

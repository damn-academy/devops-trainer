// Mouse (mouse): a two-colour head from a triangle, pass 2 of the animals
// category. The top corners are reversed out as large pink ears, the grey face
// narrows to a point, and the tip of the back chin shows a small pink nose.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';
import { flapAcross, reverseEars, triangleInside } from './_faces';

export const mouse: ModelDef = {
  id: 'origami.model.mouse',
  title: bi('Мышь', 'Mouse'),
  blurb: bi(
    'Мышь с острой серой мордочкой, крошечным розовым носом и большими розовыми ушами с закруглёнными краями; влажная бумага позволяет выгнуть уши чашечкой.',
    'A mouse with a pointed grey face, a tiny pink nose and big pink ears with rounded edges; damp paper lets you cup the ears.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['mouse', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.outside-reverse', 'origami.wet-folding'] },
  paper: square('paper.grey', ['elephant-hide', 'kami'], [15, 25], 'paper.pink'),
  difficulty: 3,
  minutes: 12,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе по категории: первая мышь из треугольника читалась как мордочка лисы, потому что уши у неё были такими же острыми и небольшими. Теперь верхние углы выворачивают наружу по линиям, которые начинаются далеко от краёв макушки, и розовая изнанка встаёт над головой двумя большими ушами шире самой мордочки. Кончики и наружные углы ушей отгибают назад, чтобы уши стали круглыми, а острый подбородок остаётся мордочкой, на конце которой кончик заднего слоя показывает маленький розовый нос. Каждая линия проверена складыванием на движке курса.',
    'Designed for the course in the second pass over the category: the first mouse from a triangle read as a fox’s face because its ears were just as small and pointed. Now the top corners are reversed out along lines that start far in from the ends of the top edge, so that the pink inside stands above the head as two big ears wider than the face itself. The tips and outer corners of the ears are folded behind so that the ears become round, and the pointed chin stays the snout, at the end of which the tip of the back layer shows a small pink nose. Every line was checked by folding on the course engine.',
    true,
  ),
  steps: [
    triangleInside('розовой', 'pink'),
    reverseEars(
      0.12,
      [0.17, 0.123],
      'Выверните оба верхних угла наружу по линиям от верхнего края, недалеко от середины, к боковому краю чуть выше его середины. Углы обернутся вокруг головы и встанут над ней большими розовыми ушами.',
      'Outside-reverse both top corners along lines from the top edge, not far from its middle, to the side edge a little above its middle. The corners wrap round the head and stand above it as big pink ears.',
      'Два одинаковых розовых уха шире мордочки, а между их кончиками остаётся узкий просвет.',
      'Two matching pink ears are wider than the face, and a narrow gap is left between their tips.',
    ),
    flapAcross(
      -0.13,
      [0.03, 0.95],
      'Поднимите самый кончик подбородка заднего слоя вверх: он покажет розовую сторону и станет носом.',
      'Lift the very tip of the back layer’s chin up: it shows the pink side and becomes the nose.',
      'На конце мордочки виден маленький розовый треугольник носа.',
      'A small pink triangle of nose shows at the end of the snout.',
    ),
    {
      do: [
        mountain({ line: L.now([0.135, 0.7], [0.135, 0.3]), moving: P.now(0.125, 0.49), layers: 'all' }),
        mountain({ line: L.now([0.865, 0.7], [0.865, 0.3]), moving: P.now(0.875, 0.49), layers: 'all' }),
      ],
      say: bi('Отогните назад наружные углы обоих ушей вертикальными складками.', 'Fold the outer corners of both ears behind with vertical folds.'),
      check: bi('Наружные края ушей стали прямыми и вертикальными.', 'The outer edges of the ears are now straight and upright.'),
    },
    {
      do: [mountain({ line: L.now([-0.3, 0.55], [1.3, 0.55]), moving: P.now(0.43, 0.575), layers: 'all' })],
      say: bi('Отогните назад кончики обоих ушей одной прямой складкой немного выше макушки.', 'Fold the tips of both ears behind with one straight fold a little above the top of the head.'),
      check: bi('Верх обоих ушей срезан на одной высоте, и уши стали круглее.', 'The tops of both ears are cut off at the same height, and the ears are rounder.'),
    },
  ],
  expect: { flat: { silhouette: [[0.6132, 0.5], [0.3868, 0.5], [0.4007, 0.5242], [0.4358, 0.5147], [0.4155, 0.55], [0.3052, 0.55], [0.135, 0.5041], [0.135, 0.3869], [0.17, 0.1229], [0.5, -0.2071], [0.83, 0.1229], [0.865, 0.3869], [0.865, 0.5041], [0.6948, 0.55], [0.5845, 0.55], [0.5642, 0.5147], [0.5993, 0.5242]] } },
};

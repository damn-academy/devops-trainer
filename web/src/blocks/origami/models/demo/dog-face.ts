import { bi } from '../../../../core/i18n';
import { O1 } from '../../../../engine/fold/axioms';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { DEMO_ORIGIN, DEMO_PAPER, demoCatalog } from './_common';

export const dogFace: ModelDef = {
  id: 'origami.demo.dog-face',
  title: bi('Мордочка собаки', 'Dog face'),
  blurb: bi('Треугольник, два уха и нос: три сгиба долиной и один горой.', 'A triangle, two ears and a nose: three valley folds and one mountain fold.'),
  origin: DEMO_ORIGIN('A traditional first model for children.', 'Традиционная первая модель для детей.'),
  catalog: demoCatalog(['animal', 'first'], ['origami.valley', 'origami.mountain']),
  paper: DEMO_PAPER,
  difficulty: 1,
  minutes: 3,
  steps: [
    {
      do: [valley({ line: L.diag('b'), moving: P.corner('tr') })],
      say: bi('Сложите квадрат пополам по диагонали: верхний правый угол ложится на нижний левый.', 'Fold the square in half along the diagonal: the top right corner goes onto the bottom left one.'),
      check: bi('Получился треугольник, и углы совпали точно.', 'The result is a triangle, and the corners meet exactly.'),
    },
    {
      do: [valley({ line: O1(P.paper(0.6, 0), P.paper(0.8, 0.2)), moving: P.corner('br') }), valley({ line: O1(P.paper(0, 0.6), P.paper(0.2, 0.8)), moving: P.corner('tl') })],
      say: bi('Отогните два острых угла треугольника к прямому углу: это уши.', "Fold the two sharp corners of the triangle toward the right angle: these are the ears."),
      check: bi('Уши одинаковые и лежат симметрично.', 'The ears are the same size and lie symmetrically.'),
    },
    {
      do: [mountain({ line: O1(P.paper(0.15, 0), P.paper(0, 0.15)), moving: P.corner('bl'), layers: 'all' })],
      say: bi('Загните кончик прямого угла назад горой: получится нос.', 'Fold the tip of the right angle behind with a mountain fold: this is the nose.'),
      check: bi('Кончик ушёл за модель, и у мордочки появился ровный нос.', 'The tip has gone behind the model, and the face has a straight nose.'),
    },
  ],
  expect: { flat: { silhouette: [[0.6, 0], [0.8, 0.2], [0.2, 0.8], [0, 0.6], [0, 0.15], [0.15, 0]], tol: 0.01 } },
};

import { bi } from '../../../../core/i18n';
import { O1 } from '../../../../engine/fold/axioms';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { DEMO_ORIGIN, DEMO_PAPER, demoCatalog } from './_common';

export const dogFace: ModelDef = {
  id: 'origami.demo.dog-face',
  title: bi('Мордочка собаки', 'Dog face'),
  blurb: bi('Мордочку складывают из треугольника: острые углы становятся ушами, а кончик прямого угла превращается в нос. Для этого нужны три сгиба долиной и один сгиб горой.', 'The face is folded from a triangle: the sharp corners become the ears, and the tip of the right angle becomes the nose. It takes three valley folds and one mountain fold.'),
  origin: DEMO_ORIGIN('A traditional first model for children.', 'Традиционная модель, с которой детей обычно начинают учить оригами.'),
  catalog: demoCatalog(['animal', 'first'], ['origami.valley', 'origami.mountain']),
  paper: DEMO_PAPER,
  difficulty: 1,
  minutes: 3,
  steps: [
    {
      do: [valley({ line: L.diag('b'), moving: P.corner('tr') })],
      say: bi('Сложите квадрат пополам по диагонали так, чтобы верхний правый угол лёг на нижний левый.', 'Fold the square in half along the diagonal: the top right corner goes onto the bottom left one.'),
      check: bi('Получился треугольник, и противоположные углы квадрата точно совпали.', 'The result is a triangle, and the corners meet exactly.'),
    },
    {
      do: [valley({ line: O1(P.paper(0.6, 0), P.paper(0.8, 0.2)), moving: P.corner('br') }), valley({ line: O1(P.paper(0, 0.6), P.paper(0.2, 0.8)), moving: P.corner('tl') })],
      say: bi('Согните оба острых угла треугольника к прямому углу: из них получатся уши.', 'Fold both sharp corners of the triangle towards the right angle: they become the ears.'),
      check: bi('Оба уха одинаковой величины и лежат симметрично.', 'The ears are the same size and lie symmetrically.'),
    },
    {
      do: [mountain({ line: O1(P.paper(0.15, 0), P.paper(0, 0.15)), moving: P.corner('bl'), layers: 'all' })],
      say: bi('Согните кончик прямого угла назад, горой: из него получится нос.', 'Fold the tip of the right angle behind with a mountain fold: this is the nose.'),
      check: bi('Кончик угла ушёл за модель, и у мордочки появился нос с ровным краем.', 'The tip has gone behind the model, and the face has a straight nose.'),
    },
  ],
  expect: { flat: { silhouette: [[0.6, 0], [0.8, 0.2], [0.2, 0.8], [0, 0.6], [0, 0.15], [0.15, 0]], tol: 0.01 } },
};

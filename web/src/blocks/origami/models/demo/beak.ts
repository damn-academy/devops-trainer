import { bi } from '../../../../core/i18n';
import { O1 } from '../../../../engine/fold/axioms';
import { insideReverse, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { DEMO_ORIGIN, DEMO_PAPER, demoCatalog } from './_common';

export const beak: ModelDef = {
  id: 'origami.demo.beak',
  title: bi('Выворотная складка', 'Inside reverse fold'),
  blurb: bi('Острый угол сложенного треугольника выворачивается внутрь между слоями.', 'The sharp corner of a folded triangle turns inside out between its layers.'),
  origin: DEMO_ORIGIN('A traditional technique, shown in every manual.', 'Традиционный приём, его показывает каждое руководство.'),
  catalog: demoCatalog(['reverse'], ['origami.inside-reverse', 'origami.valley']),
  paper: DEMO_PAPER,
  difficulty: 1,
  minutes: 2,
  steps: [
    {
      do: [valley({ line: L.diag('b'), moving: P.corner('tr') })],
      say: bi('Сложите квадрат пополам по диагонали.', 'Fold the square in half along the diagonal.'),
      check: bi('Получился треугольник, и углы совпали точно.', 'The result is a triangle, and the corners meet exactly.'),
    },
    {
      do: [insideReverse({ line: O1(P.paper(0.6, 0), P.paper(0.6, 0.4)), moving: P.corner('br') })],
      say: bi('Раскройте слои у правого угла и вдавите угол внутрь по вертикальной линии.', 'Open the layers at the right corner and push the corner inside along the vertical line.'),
      check: bi('Угол спрятался между слоями, и снаружи видна ровная вертикальная кромка.', 'The corner is hidden between the layers, and a straight vertical edge shows outside.'),
    },
  ],
  expect: { flat: { silhouette: [[0, 0], [0.6, 0], [0.6, 0.4], [0, 1]], tol: 0.01 } },
};

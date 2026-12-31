import { bi } from '../../../../core/i18n';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { BASE_ORIGIN, BASE_PAPER, baseCatalog } from './_common';

// Result: a rectangle half as wide as the sheet (x from 0.25 to 0.75), the left
// and right edges meeting on the vertical middle line, like cupboard doors.
// Creases 'mid-v', 'door-l', 'door-r'; flaps 'flap.left', 'flap.right'.
export const cupboard: ModelDef = {
  id: 'origami.base.cupboard',
  title: bi('Базовая форма «шкаф»', 'Cupboard base'),
  blurb: bi('Два края сходятся на середине, как створки шкафа: с этого начинаются коробки и многие модели из полос.', 'Two edges meet in the middle like cupboard doors: boxes and many strip models start here.'),
  origin: BASE_ORIGIN('A traditional base named after its two doors.', 'Традиционная базовая форма, названная по двум створкам.'),
  catalog: baseCatalog(['cupboard', 'doors'], ['origami.valley', 'origami.fold-unfold', 'origami.edge-to-line']),
  paper: BASE_PAPER,
  difficulty: 1,
  minutes: 2,
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br'), name: 'mid-v' })],
      say: bi('Белой стороной вверх сложите лист пополам слева направо и разверните.', 'White side up, fold the sheet in half from left to right and unfold it.'),
      check: bi('Вертикальная складка делит лист на две равные половины.', 'A vertical crease divides the sheet into two equal halves.'),
    },
    {
      do: [valley({ line: O3(L.edge('left'), L.crease('mid-v')), moving: P.corner('bl'), name: 'door-l' })],
      say: bi('Положите левый край на среднюю складку.', 'Lay the left edge on the middle crease.'),
      check: bi('Левый край лежит ровно вдоль средней складки.', 'The left edge lies exactly along the middle crease.'),
    },
    {
      do: [valley({ line: O3(L.edge('right'), L.crease('mid-v')), moving: P.corner('br'), name: 'door-r' })],
      say: bi('Так же положите на среднюю складку правый край.', 'Lay the right edge on the middle crease in the same way.'),
      check: bi('Края встретились на середине без щели и без нахлёста.', 'The edges meet in the middle, with no gap and no overlap.'),
    },
    {
      do: [
        { op: 'tag', name: 'flap.left', sel: { flapAt: P.corner('bl') } },
        { op: 'tag', name: 'flap.right', sel: { flapAt: P.corner('br') } },
      ],
      say: bi('Базовая форма «шкаф» готова.', 'The cupboard base is done.'),
    },
  ],
  expect: { flat: { silhouette: [[0.25, 0], [0.75, 0], [0.75, 1], [0.25, 1]], tol: 0.01 } },
};

import { bi } from '../../../../core/i18n';
import { O2 } from '../../../../engine/fold/axioms';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { BASE_ORIGIN, BASE_PAPER, baseCatalog } from './_common';

// Result: a square half the area of the sheet, turned 45°, the four corners
// meeting at the centre on top. Tags: flaps 'flap.bl', 'flap.br', 'flap.tr', 'flap.tl'.
export const blintz: ModelDef = {
  id: 'origami.base.blintz',
  title: bi('Базовая форма «блинчик»', 'Blintz base'),
  blurb: bi(
    'Четыре угла ложатся в центр: квадрат становится вдвое меньше и получает четыре клапана сверху.',
    'All four corners fold to the centre: the square halves in area and gains four flaps on top.',
  ),
  origin: BASE_ORIGIN('A traditional base named after the folded pancake.', 'Традиционная базовая форма, названная по сложенному блинчику.'),
  catalog: baseCatalog(['blintz', 'square'], ['origami.valley', 'origami.fold-unfold', 'origami.corner-to-point']),
  paper: BASE_PAPER,
  difficulty: 1,
  minutes: 3,
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'diag-a' }), foldUnfold({ line: L.diag('b'), moving: P.corner('bl'), name: 'diag-b' })],
      say: bi('Белой стороной вверх сложите лист по обеим диагоналям и разверните: центр листа там, где складки пересекаются.', 'White side up, fold along both diagonals and unfold: the centre of the sheet is where the creases cross.'),
      check: bi('Две диагональные складки пересекаются в центре листа.', 'Two diagonal creases cross at the centre of the sheet.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') }), valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') })],
      say: bi('Сложите нижний левый и верхний правый углы точно в центр.', 'Fold the bottom left and top right corners exactly to the centre.'),
      check: bi('Оба угла касаются центра, а их края лежат вплотную друг к другу.', 'Both corners touch the centre, and their edges lie right next to each other.'),
    },
    {
      do: [valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') }), valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') })],
      say: bi('Так же сложите в центр два оставшихся угла.', 'Fold the two remaining corners to the centre in the same way.'),
      check: bi('Четыре угла сошлись в центре, и получился квадрат вдвое меньше листа.', 'All four corners meet at the centre, and the result is a square half the size of the sheet.'),
    },
    {
      do: [
        { op: 'tag', name: 'flap.bl', sel: { flapAt: P.corner('bl') } },
        { op: 'tag', name: 'flap.br', sel: { flapAt: P.corner('br') } },
        { op: 'tag', name: 'flap.tr', sel: { flapAt: P.corner('tr') } },
        { op: 'tag', name: 'flap.tl', sel: { flapAt: P.corner('tl') } },
      ],
      say: bi('Базовая форма «блинчик» готова.', 'The blintz base is done.'),
    },
  ],
  expect: { flat: { silhouette: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], tol: 0.01 } },
};

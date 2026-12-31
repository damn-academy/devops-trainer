import { bi } from '../../../../core/i18n';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { foldUnfold, pleat } from '../../../../engine/fold/ops';
import { P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { DEMO_ORIGIN, DEMO_PAPER, demoCatalog } from './_common';

export const fan: ModelDef = {
  id: 'origami.demo.fan',
  title: bi('Складка-молния', 'Pleat'),
  blurb: bi('Складка-молния, которую ещё называют ступенькой, состоит из двух параллельных сгибов в разные стороны, и полоса бумаги между ними ложится сама на себя.', 'A pleat is two parallel folds in opposite directions, and the band of paper between them folds back over itself.'),
  origin: DEMO_ORIGIN('A traditional technique, shown in every manual.', 'Это традиционный приём, который показывают во всех руководствах по оригами.'),
  catalog: demoCatalog(['pleat'], ['origami.pleat', 'origami.precrease']),
  paper: DEMO_PAPER,
  difficulty: 1,
  minutes: 2,
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br'), name: 'mid' })],
      say: bi('Сложите лист пополам слева направо и разверните.', 'Fold the sheet in half from left to right and unfold it.'),
      check: bi('Вертикальная линия сгиба делит лист пополам.', 'A vertical crease divides the sheet in half.'),
    },
    {
      do: [pleat({ moving: P.corner('br'), lineA: O1(P.frac('bottom', 5, 8), P.frac('top', 5, 8)), lineB: O1(P.frac('bottom', 6, 8), P.frac('top', 6, 8)) })],
      say: bi('Сложите складку-молнию: правая полоса уходит назад по первой линии и возвращается вперёд по второй.', 'Fold a pleat: the right band goes back along the first line and comes forward again along the second.'),
      check: bi('Оба сгиба складки-молнии параллельны, и правая часть листа сдвинулась влево на ширину полосы.', 'The edges of the pleat are parallel, and the right part of the sheet has moved left by the width of the band.'),
    },
  ],
  expect: { flat: { silhouette: [[0, 0], [0.75, 0], [0.75, 1], [0, 1]], tol: 0.01 } },
};

import { bi } from '../../../../core/i18n';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { cut, unfold, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { DEMO_ORIGIN, DEMO_PAPER, demoCatalog } from './_common';

export const snowflakeCut: ModelDef = {
  id: 'origami.demo.snowflake-cut',
  title: bi('Один разрез', 'One cut'),
  blurb: bi('Лист складывают три раза и отрезают угол одним движением ножниц, а развёрнутый лист оказывается ромбом.', 'The sheet is folded three times and one straight cut removes the corners: unfolded, it is a diamond.'),
  origin: DEMO_ORIGIN('Fold-and-cut, a traditional paper-cutting technique.', 'Складывание с одним разрезом — традиционный приём вырезания из бумаги.'),
  catalog: demoCatalog(['cut', 'snowflake'], ['origami.fold-and-cut-practice', 'origami.valley']),
  paper: { ...DEMO_PAPER, cuts: true },
  difficulty: 1,
  minutes: 3,
  steps: [
    {
      do: [valley({ line: O2(P.corner('tl'), P.corner('bl')), moving: P.corner('tl') }), valley({ line: O2(P.corner('br'), P.corner('bl')), moving: P.corner('br') })],
      say: bi('Сложите лист пополам сверху вниз, затем ещё раз пополам справа налево.', 'Fold the sheet in half from top to bottom, then in half again from right to left.'),
      check: bi('Получился квадрат размером в четверть листа, и все четыре угла листа собрались в одном месте.', 'The result is a square a quarter of the sheet, with all four corners in one place.'),
    },
    {
      do: [valley({ line: L.through(P.corner('bl'), P.center()), moving: P.now(0.1, 0.45) })],
      say: bi('Сложите квадрат по диагонали, которая идёт от центра листа к собранным вместе углам.', 'Fold the square along the diagonal that runs from the centre of the sheet to the corners.'),
      check: bi('Получился треугольник в восемь слоёв.', 'The result is a triangle eight layers thick.'),
    },
    {
      do: [cut({ line: O1(P.now(0.5, 0), P.now(0, 0.5)), keep: P.now(0.3, 0.3) })],
      say: bi('Отрежьте уголок, в котором собрались углы листа, по прямой между серединами сторон треугольника.', 'Cut off the corner where the corners of the sheet meet, along the straight line between the middles of the sides.'),
      check: bi('Срез получился ровным и прошёл через все восемь слоёв.', 'The cut is straight and goes through every layer.'),
    },
    {
      do: [unfold({ all: true })],
      say: bi('Разверните лист полностью.', 'Unfold the sheet.'),
      check: bi('Лист стал ромбом, потому что один разрез срезал все четыре угла сразу.', 'The sheet has become a diamond: one cut removed all four corners.'),
    },
  ],
  expect: { flat: { silhouette: [[0, 0.5], [0.5, 0], [1, 0.5], [0.5, 1]], tol: 0.01 } },
};

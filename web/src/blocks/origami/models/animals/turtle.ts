// Turtle (turtle): a sea turtle seen from above, from the waterbomb base,
// package pass2-animals. The front flaps are folded up into a diamond, and the
// tips of the four flaps are folded out as two front flippers and two hind legs;
// the point of the base stays as the head and the bottom corner as the tail.
// Lines are given in the folded frame of the waterbomb base, whose point lies
// at (0.25, 0.75) and whose base runs from (-0.25, 0.25) to (0.75, 0.25).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, use, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';

const UP_L = L.now([0, 0.5], [0.25, 0.25]);
const UP_R = L.now([0.5, 0.5], [0.25, 0.25]);
const FLIPPER_L = L.now([0.102, 0.602], [0.25, 0.344]);
const FLIPPER_R = L.now([0.398, 0.602], [0.25, 0.37]);
const LEG_L = L.now([0.0598, 0.5598], [0.25, 0.41]);
const LEG_R = L.now([0.4402, 0.5598], [0.25, 0.42]);

export const turtle: ModelDef = {
  id: 'origami.model.turtle',
  title: bi('Морская черепаха', 'Sea turtle'),
  blurb: bi('Морская черепаха, которую видно сверху: широкие передние ласты, короткие задние лапы, голова и хвост.', 'A sea turtle seen from above: broad front flippers, short hind legs, a head and a tail.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['turtle', 'sea', 'reptile'], occasions: ['children'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.waterbomb-base', 'origami.valley', 'origami.mountain'] },
  paper: square('paper.green', ['kami'], [15, 25], 'paper.darkgreen'),
  difficulty: 2,
  minutes: 12,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе, когда в категории не хватало животных целиком. Из базовой формы «водяная бомбочка» передние и задние клапаны подняты к вершине, как в начале надувного шарика, и получается ромб с четырьмя остриями у вершины. Острия отогнуты наружу: передние стали широкими ластами, задние короткими лапами, а вершина базовой формы и нижний угол ромба остались головой и хвостом. В объёме панцирь выгнут куполом, ласты опускаются по его краям, а брюшко с задними лапами остаётся плоским. Каждая линия проверена тестом складываемости на движке курса.',
    'Designed for the course in the second pass, when the category lacked whole animals. From the waterbomb base the front and back flaps are lifted to the point, as at the start of the waterbomb balloon, which gives a diamond with four tips at the top. The tips are folded out: the front ones become broad flippers and the back ones short legs, while the point of the base and the bottom corner of the diamond stay as the head and the tail. In 3D the shell rises into a dome, the flippers slope down along its edges, and the belly with the hind legs stays flat. Every line is checked by the fold test on the course engine.',
  ),
  steps: [
    use('origami.base.waterbomb'),
    {
      do: [valley({ line: UP_L, moving: P.now(-0.2, 0.27), layers: { top: 1 } }), valley({ line: UP_R, moving: P.now(0.7, 0.27), layers: { top: 1 } })],
      say: bi('Поднимите нижние углы двух передних клапанов к вершине базовой формы: складка каждого клапана идёт от середины нижнего края к середине боковой стороны.', 'Lift the bottom corners of the two front flaps to the point of the base: the crease of each flap runs from the middle of the bottom edge to the middle of the side.'),
      check: bi('Спереди получился ромб, а оба поднятых угла сошлись у вершины.', 'The front now shows a diamond, and both lifted corners meet at the point.'),
    },
    {
      do: [mountain({ line: UP_L, moving: P.now(-0.2, 0.27), layers: { bottom: 1 } }), mountain({ line: UP_R, moving: P.now(0.7, 0.27), layers: { bottom: 1 } })],
      say: bi('Сзади поднимите к вершине два задних клапана так же, как передние, сгибая их назад.', 'Lift the two back flaps to the point at the back in the same way as the front ones, folding them behind.'),
      check: bi('Модель стала ромбом с двух сторон, и у вершины сходятся четыре острия.', 'The model is a diamond on both sides, and four tips meet at the point.'),
    },
    {
      do: [valley({ line: FLIPPER_L, moving: P.now(0.24, 0.72), layers: { top: 1 } })],
      say: bi('Отогните острие левого переднего клапана влево и чуть вниз: складка идёт от левого края к середине модели. Острие выйдет за край ромба и станет левым передним ластом.', 'Fold the tip of the left front flap out to the left and slightly down: the crease runs from the left edge to the middle of the model. The tip goes beyond the edge of the diamond and becomes the left front flipper.'),
      check: bi('Слева из-под верхней половины ромба торчит широкий острый ласт.', 'A broad pointed flipper sticks out to the left from the upper half of the diamond.'),
    },
    {
      do: [valley({ line: FLIPPER_R, moving: P.now(0.26, 0.72), layers: { top: 1 } })],
      say: bi('Так же отогните вправо острие правого переднего клапана, чтобы получился правый ласт.', 'In the same way, fold the tip of the right front flap out to the right to make the right flipper.'),
      check: bi('Оба передних ласта одинаковые и расходятся в стороны симметрично.', 'Both front flippers are the same and spread to the sides symmetrically.'),
    },
    {
      do: [mountain({ line: LEG_L, moving: P.now(0.24, 0.72), layers: { bottom: 1 } })],
      say: bi('Сзади отогните острие левого заднего клапана назад, влево и вниз, ниже ласта. Оно станет левой задней лапой.', 'At the back, fold the tip of the left back flap behind, out to the left and down, below the flipper. It becomes the left hind leg.'),
      check: bi('Под левым ластом видна вторая, более короткая лапа, и между ними остаётся вырез.', 'A second, shorter leg shows below the left flipper, with a notch between them.'),
    },
    {
      do: [mountain({ line: LEG_R, moving: P.now(0.26, 0.72), layers: { bottom: 1 } })],
      say: bi('Так же отогните назад острие правого заднего клапана: получится правая задняя лапа. Вершина базовой формы остаётся головой, а нижний угол ромба становится хвостом. Затем положите черепаху брюшком на стол и слегка сожмите ромб с боков, чтобы панцирь выгнулся куполом.', 'In the same way, fold the tip of the right back flap behind to make the right hind leg. The point of the base stays as the head, and the bottom corner of the diamond becomes the tail. Then lay the turtle on its belly and press the diamond gently from the sides so that the shell rises into a dome.'),
      check: bi('У черепахи голова сверху, по два выступа с каждой стороны и хвост снизу.', 'The turtle has its head at the top, two projections on each side and the tail at the bottom.'),
    },
  ],
  final: { shaping: [{ kind: 'puff', height: 0.6, dent: 0, under: 0 }], view: { yaw: 0, pitch: 50 } },
  expect: { flat: { silhouette: [[0.398, 0.602], [0.25, 0.75], [0.102, 0.602], [-0.1005, 0.549], [0.0127, 0.4828], [-0.0805, 0.3303], [0.1211, 0.3789], [0.25, 0.25], [0.3795, 0.3795], [0.565, 0.3215], [0.4829, 0.4783], [0.5946, 0.5302]] } },
};

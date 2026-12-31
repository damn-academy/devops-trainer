// Exam model: a house for a greeting card, four steps of valley and mountain folds.
// Hidden from the catalogue (R-P14-1); used by the part 1 exam and the level check
// (predict three steps; virtual folding, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const examHouseCard: ModelDef = {
  id: 'origami.model.exam-house-card',
  title: bi('Домик для открытки', 'House for a card'),
  blurb: bi(
    'Плоский домик с цветной крышей и белыми стенами, который приклеивают на новогоднюю открытку.',
    'A flat house with a coloured roof and white walls to glue onto a New Year card.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена из квадрата четырьмя складками по серединам сторон и четверти высоты: нижняя полоса уходит назад и укорачивает стены, а два верхних угла дают крышу. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from a square with four folds at the midpoints and the quarter height: the bottom strip goes behind to shorten the walls, and the two top corners make the roof. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'new-year', hidden: true, tags: ['exam', 'house', 'card'], occasions: ['new-year', 'children'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'],
  },
  paper: { shape: 'square', sizeCm: [7.5, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [foldUnfold({ line: O3(L.edge('bottom'), L.edge('top')), moving: P.corner('bl'), as: 'valley' })],
      say: bi(
        'Положите лист белой стороной вверх, сложите его пополам, совместив нижний край с верхним, и разверните. Средняя складка покажет, где кончаются стены и начинается крыша.',
        'Lay the sheet white side up, fold it in half bringing the bottom edge to the top one, and unfold. The middle crease shows where the walls end and the roof begins.',
      ),
      check: bi('Поперёк листа посередине проходит одна горизонтальная складка-долина.', 'One horizontal valley crease runs across the middle of the sheet.'),
    },
    {
      do: [mountain({ line: O2(P.corner('bl'), P.mid('left')), moving: P.corner('bl') })],
      say: bi(
        'Отогните нижнюю четверть листа горой назад: левый нижний угол должен лечь сзади точно на конец средней складки. Стены станут ниже, и домик не будет вытянутым.',
        'Mountain-fold the bottom quarter of the sheet behind: the bottom left corner should land at the back exactly on the end of the middle crease. The walls get lower, and the house is not stretched.',
      ),
      check: bi('Нижний край ровный, а спереди по-прежнему видна только белая сторона.', 'The bottom edge is straight, and only the white side is visible at the front.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('bl'), P.mid('left')), moving: P.corner('bl') })],
          why: bi('Полоса сложена вперёд долиной и легла на стены цветной лентой. Разверните её и отогните назад.', 'The strip is folded forward as a valley and lies across the walls as a coloured band. Unfold it and fold it behind.'),
        },
        {
          do: [mountain({ line: O3(L.edge('bottom'), L.edge('top')), moving: P.corner('bl') })],
          why: bi('Лист сложен назад по средней линии, и для стен не осталось места. Нижний угол должен лечь на конец средней складки, а не на верхний край.', 'The sheet is folded behind along the midline, leaving no room for the walls. The bottom corner should land on the end of the middle crease, not on the top edge.'),
        },
      ],
    },
    {
      do: [valley({ line: O1(P.mid('top'), P.mid('left')), moving: P.corner('tl') })],
      say: bi(
        'Сложите левый верхний угол долиной вниз по линии от середины верхнего края к концу средней складки на левом краю. Цветная изнанка угла станет левым скатом крыши.',
        'Valley-fold the top left corner down along the line from the middle of the top edge to the end of the middle crease on the left edge. The coloured back of the corner becomes the left slope of the roof.',
      ),
      check: bi('Угол лёг кончиком на середину листа, а край ската проходит точно через середину верхнего края.', 'The corner lies with its tip on the centre of the sheet, and the edge of the slope passes exactly through the middle of the top edge.'),
      mistakes: [
        {
          do: [mountain({ line: O1(P.mid('top'), P.mid('left')), moving: P.corner('tl') })],
          why: bi('Угол ушёл назад, и левый скат остался белым. Сложите угол к себе.', 'The corner went behind, and the left slope stayed white. Fold the corner towards you.'),
        },
        {
          do: [valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top') })],
          why: bi('Вниз сложен весь верхний край, а не угол, и крыша вышла плоской. Линия ската идёт наискось, от середины верхнего края к левому краю.', 'The whole top edge is folded down instead of the corner, and the roof came out flat. The slope line runs at a slant, from the middle of the top edge to the left edge.'),
        },
      ],
    },
    {
      do: [valley({ line: O1(P.mid('top'), P.mid('right')), moving: P.corner('tr') })],
      say: bi(
        'Сложите правый верхний угол так же, по линии от середины верхнего края к концу средней складки справа. Оба угла встречаются кончиками в середине, и крыша готова.',
        'Fold the top right corner the same way, along the line from the middle of the top edge to the end of the middle crease on the right. The tips of both corners meet in the middle, and the roof is done.',
      ),
      check: bi('Скаты симметричны, их кончики сходятся в центре листа, а конёк крыши — середина верхнего края.', 'The slopes are symmetric, their tips meet at the centre of the sheet, and the ridge of the roof is the middle of the top edge.'),
      mistakes: [
        {
          do: [mountain({ line: O1(P.mid('top'), P.mid('right')), moving: P.corner('tr') })],
          why: bi('Правый угол ушёл назад, и правый скат остался белым. Сложите его к себе, как левый.', 'The right corner went behind, and the right slope stayed white. Fold it towards you like the left one.'),
        },
        {
          do: [valley({ line: O2(P.corner('tr'), P.mid('top')), moving: P.corner('tr') })],
          why: bi('Сложена вертикальная полоса справа, а не угол, и дом стал уже. Линия ската идёт наискось к концу средней складки.', 'A vertical strip on the right is folded instead of the corner, and the house got narrower. The slope line runs at a slant to the end of the middle crease.'),
        },
      ],
    },
  ],
  // Silhouette by hand: the mountain fold at y = 1/4 leaves y from 1/4 to 1 (the strip
  // lies behind, inside); the roof lines y = x + 1/2 and y = −x + 3/2 send the top
  // corners to (1/2, 1/2), inside, and cut the top corners off.
  expect: { flat: { silhouette: [[0, 0.25], [1, 0.25], [1, 0.5], [0.5, 1], [0, 0.5]], tol: 0.01 } },
};

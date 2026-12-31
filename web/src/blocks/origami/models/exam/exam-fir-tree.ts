// Exam model: a fir tree in five steps, one side folded in front and one behind,
// then both tips turned back over the trunk as branches. The exam tasks use steps 1-3.
// Hidden from the catalogue (R-P14-1); used by the part 1 exam and the level check
// (virtual folding, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const examFirTree: ModelDef = {
  id: 'origami.model.exam-fir-tree',
  title: bi('Ёлка в снегу', 'Fir tree in the snow'),
  blurb: bi(
    'Ёлка складывается в пять шагов и получается зелёным треугольником с ветками по бокам и белым сугробом у основания.',
    'A fir tree folded in five steps: a green triangle with branches on both sides and a snowdrift at its foot.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена из квадрата двумя сгибами от середины верхнего края к нижним углам: левый бок согнут вперёд долиной, а правый бок отогнут назад горой, поэтому кончики боков не мешают друг другу. Затем оба кончика отгибают обратно по стволу: они выступают по бокам зелёными ветками, а белая изнанка остаётся видна только сугробом у основания. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'Built from a square with two folds from the middle of the top edge to the bottom corners: the left side is valley-folded to the front and the right side mountain-folded behind, so the tips of the sides do not get in each other’s way. Both tips are then folded back over the trunk: they stick out at the sides as green branches, and the white back shows only as a drift of snow at the foot. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  catalog: {
    category: 'new-year', hidden: true, tags: ['exam', 'tree', 'christmas'], occasions: ['new-year', 'children'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], start: 'colour-up', front: 'paper.green', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [foldUnfold({ line: O3(L.edge('left'), L.edge('right')), moving: P.corner('bl'), as: 'valley' })],
      say: bi(
        'Положите лист зелёной стороной вверх, сложите его пополам, совместив левый край с правым, и разверните. Вертикальная линия сгиба станет стволом ёлки.',
        'Lay the sheet green side up, fold it in half bringing the left edge to the right one, and unfold. The vertical crease becomes the trunk of the tree.',
      ),
      check: bi('Посередине листа сверху вниз проходит один сгиб долиной.', 'One valley crease runs down the middle of the sheet.'),
    },
    {
      do: [valley({ line: O1(P.mid('top'), P.corner('bl')), moving: P.corner('tl') })],
      say: bi(
        'Согните левый бок листа долиной по линии от верхнего конца среднего сгиба к левому нижнему углу. Белая изнанка ляжет на ёлку снегом, а кончик левого верхнего угла выйдет вправо за ствол.',
        'Valley-fold the left side along the line from the top end of the middle crease to the bottom left corner. The white back lies on the tree as snow, and the tip of the top left corner sticks out to the right beyond the trunk.',
      ),
      check: bi('Линия сгиба проходит точно через середину верхнего края и левый нижний угол.', 'The fold line passes exactly through the middle of the top edge and the bottom left corner.'),
      mistakes: [
        {
          do: [mountain({ line: O1(P.mid('top'), P.corner('bl')), moving: P.corner('tl') })],
          why: bi('Левый бок согнут назад, горой, и белого снега спереди нет. Левый бок нужно сгибать долиной, поверх листа, а правый бок потом отогнуть назад.', 'The left side is mountain-folded behind, so there is no white snow at the front. Valley-fold the left side over the top, and fold the right side behind afterwards.'),
        },
        {
          do: [valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') })],
          why: bi('К центру сложен только угол, и бок ёлки остался прямым. Линия сгиба должна идти от середины верхнего края до самого нижнего угла.', 'Only the corner is folded to the centre, and the side of the tree stayed straight. The line runs from the middle of the top edge all the way to the bottom corner.'),
        },
      ],
    },
    {
      do: [mountain({ line: O1(P.mid('top'), P.corner('br')), moving: P.corner('tr') })],
      say: bi(
        'Отогните правый бок листа горой назад по линии от середины верхнего края к правому нижнему углу. Сзади его кончик выйдет влево за ствол, и ёлка получит второй ярус веток.',
        'Mountain-fold the right side behind along the line from the middle of the top edge to the bottom right corner. At the back its tip sticks out to the left beyond the trunk, and the tree gets a second tier of branches.',
      ),
      check: bi('Ёлка симметрична по контуру: кончики боков выступают за края треугольника на одной высоте слева и справа.', 'The outline of the tree is symmetric: the tips of the sides stick out beyond the triangle at the same height on the left and on the right.'),
      mistakes: [
        {
          do: [mountain({ line: O1(P.mid('top'), P.mid('right')), moving: P.corner('tr') })],
          why: bi('Назад отогнут только правый верхний угол, от середины верхнего края к середине правого края, и правый бок ёлки остался прямым. Линия сгиба должна доходить до самого нижнего угла.', 'Only the top right corner is folded behind, from the middle of the top edge to the middle of the right edge, and the right side of the tree stayed straight. The line runs all the way to the bottom corner.'),
        },
      ],
    },
    {
      do: [valley({ line: O1(P.mid('top'), P.mid('bottom')), moving: P.corner('tl'), layers: 'top' })],
      say: bi(
        'Белый клапан спереди заходит кончиком за ствол. Отогните этот кончик обратно влево по среднему сгибу: он ляжет зелёной стороной наружу и станет левой веткой, а белым останется только сугроб у основания левого яруса.',
        'The white flap at the front reaches past the trunk. Fold its tip back to the left along the middle crease: the tip lies green side out and becomes the left branch, and only a drift of snow at the base of the left tier stays white.',
      ),
      check: bi('Верх ёлки снова зелёный, белый треугольник остался только внизу слева, а кончик ветки выступает влево.', 'The top of the tree is green again, a white triangle stays only at the bottom left, and the tip of the branch sticks out to the left.'),
    },
    {
      do: [mountain({ line: O1(P.mid('top'), P.mid('bottom')), moving: P.corner('tr'), layers: { bottom: 1 } })],
      say: bi(
        'Сзади так же заходит за ствол кончик правого бока. Отогните этот кончик назад вправо по среднему сгибу, и он выступит справа второй веткой.',
        'At the back the tip of the right side reaches past the trunk in the same way. Fold it behind to the right along the middle crease, and it sticks out on the right as the second branch.',
      ),
      check: bi('Ветки выступают слева и справа на одной высоте, и обе зелёные.', 'Branches stick out on the left and on the right at the same height, and both are green.'),
    },
  ],
  // Silhouette by hand (checked with an independent polygon simulator). The left
  // side reflected across y = 2x sends (0,1) to (4/5, 3/5); the right side across
  // y = 2 − 2x sends (1,1) to (1/5, 3/5). The tip edge y = 3x/4 crosses the right
  // side y = 2 − 2x at (8/11, 6/11), and by symmetry (3/11, 6/11) on the left.
  expect: {
    flat: { silhouette: [[0, 0], [1, 0], [8 / 11, 6 / 11], [0.8, 0.6], [0.5, 1], [0.2, 0.6], [3 / 11, 6 / 11]], tol: 0.01 },
  },
};

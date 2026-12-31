// Exam model: a fir tree in three steps, one side folded in front and one behind.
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
    'Ёлка из трёх складок: зелёный треугольник с ярусами веток, у которого одна сторона в снегу.',
    'A fir tree in three folds: a green triangle with tiers of branches and snow on one side.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена из квадрата двумя складками от середины верхнего края к нижним углам: левый бок сложен вперёд долиной, правый назад горой, поэтому кончики боков не мешают друг другу и выступают за ствол ярусами. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from a square with two folds from the middle of the top edge to the bottom corners: the left side is valley-folded to the front and the right side mountain-folded behind, so the tips of the sides do not get in each other’s way and stick out as tiers. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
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
        'Положите лист зелёной стороной вверх, сложите его пополам, совместив левый край с правым, и разверните. Вертикальная складка станет стволом ёлки.',
        'Lay the sheet green side up, fold it in half bringing the left edge to the right one, and unfold. The vertical crease becomes the trunk of the tree.',
      ),
      check: bi('Посередине листа сверху вниз проходит одна складка-долина.', 'One valley crease runs down the middle of the sheet.'),
    },
    {
      do: [valley({ line: O1(P.mid('top'), P.corner('bl')), moving: P.corner('tl') })],
      say: bi(
        'Сложите левый край долиной по линии от верхнего конца средней складки к левому нижнему углу. Белая изнанка ляжет на ёлку снегом, а кончик левого верхнего угла выйдет вправо за ствол.',
        'Valley-fold the left side along the line from the top end of the middle crease to the bottom left corner. The white back lies on the tree as snow, and the tip of the top left corner sticks out to the right beyond the trunk.',
      ),
      check: bi('Линия сгиба проходит точно через середину верхнего края и левый нижний угол.', 'The fold line passes exactly through the middle of the top edge and the bottom left corner.'),
      mistakes: [
        {
          do: [mountain({ line: O1(P.mid('top'), P.corner('bl')), moving: P.corner('tl') })],
          why: bi('Левый бок ушёл назад, и снега спереди нет. Этот бок складывают к себе, а правый потом назад.', 'The left side went behind, so there is no snow at the front. This side folds towards you, and the right one behind afterwards.'),
        },
        {
          do: [valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') })],
          why: bi('Сложен только угол к центру, и бок ёлки остался прямым. Линия идёт от середины верхнего края до самого нижнего угла.', 'Only the corner is folded to the centre, and the side of the tree stayed straight. The line runs from the middle of the top edge all the way to the bottom corner.'),
        },
      ],
    },
    {
      do: [mountain({ line: O1(P.mid('top'), P.corner('br')), moving: P.corner('tr') })],
      say: bi(
        'Отогните правый край горой назад по линии от середины верхнего края к правому нижнему углу. Сзади его кончик выйдет влево за ствол, и ёлка получит второй ярус веток.',
        'Mountain-fold the right side behind along the line from the middle of the top edge to the bottom right corner. At the back its tip sticks out to the left beyond the trunk, and the tree gets a second tier of branches.',
      ),
      check: bi('Ёлка симметрична по контуру: кончики боков выступают за края треугольника на одной высоте слева и справа.', 'The outline of the tree is symmetric: the tips of the sides stick out beyond the triangle at the same height on the left and on the right.'),
      mistakes: [
        {
          do: [mountain({ line: O1(P.mid('top'), P.mid('right')), moving: P.corner('tr') })],
          why: bi('Назад отогнут только правый верхний угол, от середины верхнего края к середине правого края, и правый бок ёлки остался прямым. Линия идёт до самого нижнего угла.', 'Only the top right corner is folded behind, from the middle of the top edge to the middle of the right edge, and the right side of the tree stayed straight. The line runs all the way to the bottom corner.'),
        },
      ],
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

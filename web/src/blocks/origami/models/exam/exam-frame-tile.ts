// Exam model: a colour-change frame tile, the four edges folded in by an eighth so
// that the back colour shows as a border. Hidden from the catalogue (R-P14-1); used
// by the part 5 exam (colour change) and the level check (predict three steps;
// virtual folding, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The quarter creases cross the midlines at (1/2, 1/4), (1/2, 3/4), (1/4, 1/2) and
// (3/4, 1/2); folding an edge midpoint onto that crossing gives the line at 1/8.
const V_MID = L.through(P.mid('bottom'), P.mid('top'));
const H_MID = L.through(P.mid('left'), P.mid('right'));
const LOW = P.intersect(V_MID, L.through(P.frac('left', 1, 4), P.frac('right', 1, 4)));
const HIGH = P.intersect(V_MID, L.through(P.frac('left', 3, 4), P.frac('right', 3, 4)));
const LEFT = P.intersect(H_MID, L.through(P.frac('bottom', 1, 4), P.frac('top', 1, 4)));
const RIGHT = P.intersect(H_MID, L.through(P.frac('bottom', 3, 4), P.frac('top', 3, 4)));

export const examFrameTile: ModelDef = {
  id: 'origami.model.exam-frame-tile',
  title: bi('Плитка-рамка', 'Frame tile'),
  blurb: bi(
    'Квадратная плитка с рамкой другого цвета: края, сложенные на одну восьмую, показывают изнанку бумаги.',
    'A square tile with a frame in the other colour: the edges, folded in by an eighth, show the back of the paper.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена на смене цвета: четыре края сложены к себе на одну восьмую стороны по опорным точкам на пересечении средних линий с линиями четвертей, поэтому рамка одинаковой ширины со всех сторон. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built on colour change: the four edges are folded in by an eighth of the side, to landmarks where the midlines cross the quarter lines, so the frame has the same width on every side. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'geometric', hidden: true, tags: ['exam', 'tile', 'frame', 'colour-change'], occasions: ['gift-wrap'],
    sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.colour-change', 'origami.reference-point'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], start: 'colour-up', front: 'paper.navy', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [
        foldUnfold({ line: O3(L.edge('bottom'), L.edge('top')), moving: P.corner('bl'), as: 'valley' }),
        foldUnfold({ line: O3(L.edge('left'), L.edge('right')), moving: P.corner('bl'), as: 'valley' }),
      ],
      say: bi('Положите лист цветной стороной вверх и наметьте обе средние линии: сложите лист пополам край к краю в одну и в другую сторону, каждый раз разворачивая.', 'Lay the sheet colour side up and crease both midlines: fold the sheet in half edge to edge one way and the other, unfolding each time.'),
      check: bi('Две складки-долины пересекаются в центре листа под прямым углом.', 'Two valley creases cross at the centre of the sheet at a right angle.'),
    },
    {
      do: [
        foldUnfold({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom'), as: 'valley' }),
        foldUnfold({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), as: 'valley' }),
      ],
      say: bi('Сложите нижний край к средней горизонтальной складке и разверните, затем так же верхний край. Это линии четвертей.', 'Fold the bottom edge to the horizontal midline and unfold, then the top edge the same way. These are the quarter lines.'),
      check: bi('Горизонтальные складки делят лист на четыре равные полосы.', 'The horizontal creases divide the sheet into four equal strips.'),
    },
    {
      do: [
        foldUnfold({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), as: 'valley' }),
        foldUnfold({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), as: 'valley' }),
      ],
      say: bi('Так же наметьте вертикальные линии четвертей: левый край к средней вертикали и правый край к ней же, каждый раз разворачивая.', 'Crease the vertical quarter lines the same way: the left edge to the vertical midline and the right edge to it, unfolding each time.'),
      check: bi('Складки образуют сетку четыре на четыре.', 'The creases make a four-by-four grid.'),
      mistakes: [
        {
          do: [foldUnfold({ line: O2(P.mid('left'), P.mid('right')), moving: P.mid('left'), as: 'valley' })],
          why: bi('Вместо двух линий четвертей ещё раз намечена средняя вертикаль, и сетки нет. Каждый край складывают к средней линии, а не к противоположному краю.', 'Instead of two quarter lines the vertical midline is creased again, and there is no grid. Each edge folds to the midline, not to the opposite edge.'),
        },
        {
          do: [foldUnfold({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), as: 'valley' })],
          why: bi('Намечена только левая линия четвертей. Наметьте и правую, иначе правый край рамки выйдет шире.', 'Only the left quarter line is creased. Crease the right one too, or the right side of the frame comes out wider.'),
        },
      ],
    },
    {
      do: [
        valley({ line: O2(P.mid('bottom'), LOW), moving: P.mid('bottom') }),
        valley({ line: O2(P.mid('top'), HIGH), moving: P.mid('top') }),
      ],
      say: bi(
        'Сложите нижний край долиной к ближней линии четвертей, затем верхний край к его линии. Белые полосы шириной в одну восьмую листа станут верхом и низом рамки.',
        'Valley-fold the bottom edge to the nearer quarter line, then the top edge to its own. The white strips, an eighth of the sheet wide, become the top and bottom of the frame.',
      ),
      check: bi('Края лежат на линиях четвертей, а белые полосы сверху и снизу одинаковой ширины.', 'The edges lie on the quarter lines, and the white strips at the top and bottom are equally wide.'),
      mistakes: [
        {
          do: [
            valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom') }),
            valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top') }),
          ],
          why: bi('Края сложены до средней линии, и белые полосы закрыли половину плитки. Опорная точка — линия четвертей.', 'The edges are folded to the midline, and the white strips cover half the tile. The landmark is the quarter line.'),
        },
        {
          do: [
            mountain({ line: O2(P.mid('bottom'), LOW), moving: P.mid('bottom') }),
            mountain({ line: O2(P.mid('top'), HIGH), moving: P.mid('top') }),
          ],
          why: bi('Полосы ушли назад, и рамки спереди нет. Смена цвета получается, только когда край складывают к себе.', 'The strips went behind, so there is no frame at the front. The colour changes only when the edge folds towards you.'),
        },
      ],
    },
    {
      do: [
        valley({ line: O2(P.mid('left'), LEFT), moving: P.mid('left'), layers: 'all' }),
        valley({ line: O2(P.mid('right'), RIGHT), moving: P.mid('right'), layers: 'all' }),
      ],
      say: bi(
        'Сложите левый и правый края долиной к ближним вертикальным линиям четвертей, захватив уже сложенные полосы. Рамка замкнулась.',
        'Valley-fold the left and right edges to the nearer vertical quarter lines, taking the strips already folded. The frame is closed.',
      ),
      check: bi('Белая рамка одинаковой ширины со всех четырёх сторон, а в углах полосы лежат друг на друге без щелей.', 'The white frame is equally wide on all four sides, and in the corners the strips lie on each other without gaps.'),
      mistakes: [
        {
          do: [
            valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), layers: 'all' }),
            valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), layers: 'all' }),
          ],
          why: bi('Боковые края доведены до средней вертикали, и окно рамки исчезло. Складывайте их к линиям четвертей.', 'The sides reach the vertical midline, and the window of the frame is gone. Fold them to the quarter lines.'),
        },
        {
          do: [
            valley({ line: O2(P.mid('left'), LEFT), moving: P.mid('left'), layers: 'top' }),
            valley({ line: O2(P.mid('right'), RIGHT), moving: P.mid('right'), layers: 'top' }),
          ],
          why: bi('Сложен только верхний слой, а полосы сверху и снизу остались торчать по углам. Захватывайте все слои края.', 'Only the top layer is folded, and the strips at the top and bottom stick out at the corners. Take all the layers of the edge.'),
        },
      ],
    },
  ],
  // Silhouette by hand: each pair of folds at 1/8 and 7/8 trims the sheet to
  // [1/8, 7/8] in that direction; every folded strip lies inside.
  expect: { flat: { silhouette: [[0.125, 0.125], [0.875, 0.125], [0.875, 0.875], [0.125, 0.875]], tol: 0.01 } },
};

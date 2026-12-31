// Exam model: a stand for business cards, four edges folded in and two walls
// raised. Hidden from the catalogue (R-P14-1); used by the part 2 exam and the
// level check (predict three steps; virtual folding, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, tag, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const examCardTray: ModelDef = {
  id: 'origami.model.exam-card-tray',
  title: bi('Подставка для визиток', 'Business card stand'),
  blurb: bi(
    'Квадратная подставка с двумя стенками, между которыми стоят визитки, из листа вдвое шире самой подставки.',
    'A square stand with two walls that hold business cards, from a sheet twice as wide as the stand.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена из квадрата: верхний и нижний края сложены к средней линии, затем левый и правый края к центру, и два боковых клапана поднимаются стенками. Подставка вдвое меньше листа по стороне, поэтому лист под визитку 9 × 5 см берут со стороной не меньше 20 см. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from a square: the top and bottom edges go to the midline, then the left and right edges to the centre, and the two side flaps rise as walls. The stand is half the sheet’s side, so for a 9 × 5 cm card the sheet is at least 20 cm. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'boxes', hidden: true, tags: ['exam', 'tray', 'office', 'stand'], occasions: ['table'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.precrease', 'origami.box-size-formula'],
  },
  paper: { shape: 'square', sizeCm: [20, 30], front: 'paper.teal', back: 'paper.white', kinds: ['kami', 'kraft'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [foldUnfold({ line: O3(L.edge('bottom'), L.edge('top')), moving: P.corner('bl'), as: 'valley' })],
      say: bi('Положите лист белой стороной вверх, сложите его пополам нижним краем к верхнему и разверните.', 'Lay the sheet white side up, fold it in half bottom edge to top edge, and unfold.'),
      check: bi('Поперёк листа посередине проходит горизонтальная складка-долина.', 'A horizontal valley crease runs across the middle of the sheet.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.mid('left')), moving: P.corner('bl') })],
      say: bi('Сложите нижний край долиной к средней складке.', 'Valley-fold the bottom edge to the middle crease.'),
      check: bi('Нижний край лежит точно на средней складке по всей длине.', 'The bottom edge lies exactly on the middle crease along its whole length.'),
    },
    {
      do: [valley({ line: O2(P.corner('tl'), P.mid('left')), moving: P.corner('tl') })],
      say: bi(
        'Сложите верхний край долиной к средней складке. Оба края встречаются посередине, и лист становится полосой вдвое ниже квадрата.',
        'Valley-fold the top edge to the middle crease. Both edges meet in the middle, and the sheet becomes a strip half as tall as the square.',
      ),
      check: bi('Края встречаются на средней складке без щели и без нахлёста.', 'The edges meet on the middle crease with no gap and no overlap.'),
      mistakes: [
        {
          do: [mountain({ line: O2(P.corner('tl'), P.mid('left')), moving: P.corner('tl') })],
          why: bi('Верхний край ушёл назад, и вместо симметричной полосы получилась ступенька. Оба края складывают к себе.', 'The top edge went behind, so instead of a symmetric strip you got a step. Both edges fold towards you.'),
        },
        {
          do: [valley({ line: O2(P.corner('tl'), P.corner('bl')), moving: P.corner('tl') })],
          why: bi('Верхний край сложен до самого низа, и полоса стала втрое толще с одной стороны. Опорная точка этого шага — средняя складка.', 'The top edge is folded all the way down, and one side of the strip is three layers thick. The landmark of this step is the middle crease.'),
        },
      ],
    },
    {
      do: [tag('wall-left', { flapAt: P.mid('left') }), valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), layers: 'all' })],
      say: bi(
        'Сложите левый край полосы долиной к центру листа, захватив все слои. Этот клапан потом станет левой стенкой.',
        'Valley-fold the left end of the strip to the centre of the sheet, taking all the layers. This flap later becomes the left wall.',
      ),
      check: bi('Левый край лежит на вертикали через центр листа.', 'The left edge lies on the vertical through the centre of the sheet.'),
      mistakes: [
        {
          do: [tag('wall-left', { flapAt: P.mid('left') }), mountain({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), layers: 'all' })],
          why: bi('Клапан ушёл назад, и края полосы оказались снаружи подставки. Сложите его к себе, поверх краёв.', 'The flap went behind, so the edges of the strip ended up outside the stand. Fold it towards you, over the edges.'),
        },
        {
          do: [tag('wall-left', { flapAt: P.mid('left') }), valley({ line: O2(P.mid('left'), P.mid('right')), moving: P.mid('left'), layers: 'all' })],
          why: bi('Полоса сложена пополам целиком, и для второй стенки не осталось места. Левый край кладут на центр листа, а не на правый край.', 'The whole strip is folded in half, leaving no room for the second wall. The left end goes to the centre of the sheet, not to the right end.'),
        },
      ],
    },
    {
      do: [tag('wall-right', { flapAt: P.mid('right') }), valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), layers: 'all' })],
      say: bi('Сложите правый край полосы так же к центру. Получился квадрат вдвое меньше листа по стороне.', 'Fold the right end of the strip to the centre the same way. You have a square with half the side of the sheet.'),
      check: bi('Оба клапана встречаются краями в центре, и фигура — ровный квадрат.', 'The edges of both flaps meet at the centre, and the figure is an even square.'),
      mistakes: [
        {
          do: [tag('wall-right', { flapAt: P.mid('right') }), mountain({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), layers: 'all' })],
          why: bi('Правый клапан ушёл назад. Сложите его к себе, как левый, иначе стенки окажутся с разных сторон.', 'The right flap went behind. Fold it towards you like the left one, or the walls end up on different sides.'),
        },
        {
          do: [tag('wall-right', { flapAt: P.mid('right') }), valley({ line: O2(P.mid('right'), P.mid('left')), moving: P.mid('right'), layers: 'all' })],
          why: bi('Правый клапан доведён до левого края и лёг поверх левого клапана. Его край должен встретиться с краем левого в центре.', 'The right flap reaches the left edge and lies over the left flap. Its edge should meet the edge of the left one at the centre.'),
        },
      ],
    },
  ],
  final: {
    shaping: [
      { kind: 'open', region: 'wall-left', angle: 90 },
      { kind: 'open', region: 'wall-right', angle: 90 },
    ],
    view: { yaw: 25, pitch: 35 },
  },
  // Silhouette by hand of the final flat state (before the walls are raised): the
  // folds at y = 1/4 and y = 3/4 leave the strip 1/4 ≤ y ≤ 3/4, and the folds at
  // x = 1/4 and x = 3/4 leave the square [1/4, 3/4]².
  expect: { flat: { silhouette: [[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]], tol: 0.01 } },
};

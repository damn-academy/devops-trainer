// Exam model: a three-panel folding screen, four edges folded in and two side
// panels opened (the id keeps its first name, a card stand, for exam/roles.ts). Hidden from the catalogue (R-P14-1); used by the part 2 exam and the
// level check (predict three steps; virtual folding, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const examCardTray: ModelDef = {
  id: 'origami.model.exam-card-tray',
  title: bi('Ширма', 'Folding screen'),
  blurb: bi(
    'Настольная ширма из трёх створок: широкая середина и две боковые створки, которые раскрываются, как дверцы шкафа.',
    'A desk folding screen of three panels: a wide middle and two side panels that open like the doors of a cupboard.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена из квадрата: верхний и нижний края сложены к средней линии, затем левый и правый края к центру, и два боковых клапана становятся створками. Ширму ставят на нижний край и раскрывают створки, как дверцы; это та же раскладка, которую называют базовой формой «шкаф». Прежде модель была подставкой для визиток, но без визитки две стенки на квадрате читались как кресло, поэтому мы оставили шаги и сменили предмет. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from a square: the top and bottom edges go to the midline, then the left and right edges to the centre, and the two side flaps become panels. The screen stands on its bottom edge with the panels opened like doors; this is the layout known as the cupboard base. The model used to be a business card stand, but without a card two walls on a square read as an armchair, so we kept the steps and changed the subject. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'boxes', hidden: true, tags: ['exam', 'screen', 'office', 'cupboard'], occasions: ['table'],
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
          do: [valley({ line: O2(P.corner('tl'), P.paper(0, 0.25)), moving: P.corner('tl') })],
          why: bi('Верхний край доведён до нижнего края полосы, и слои легли внахлёст. Опорная точка этого шага — средняя складка.', 'The top edge reaches the bottom edge of the strip, and the layers overlap. The landmark of this step is the middle crease.'),
        },
      ],
    },
    {
      do: [valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), layers: 'all', name: 'wall-l' })],
      say: bi(
        'Сложите левый край полосы долиной к центру листа, захватив все слои. Этот клапан потом станет левой створкой.',
        'Valley-fold the left end of the strip to the centre of the sheet, taking all the layers. This flap later becomes the left panel.',
      ),
      check: bi('Левый край лежит на вертикали через центр листа.', 'The left edge lies on the vertical through the centre of the sheet.'),
      mistakes: [
        {
          do: [mountain({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), layers: 'all' })],
          why: bi('Клапан ушёл назад, и края полосы оказались снаружи ширмы. Сложите его к себе, поверх краёв.', 'The flap went behind, so the edges of the strip ended up outside the screen. Fold it towards you, over the edges.'),
        },
        {
          do: [valley({ line: O2(P.mid('left'), P.mid('right')), moving: P.mid('left'), layers: 'all' })],
          why: bi('Полоса сложена пополам целиком, и для второй створки не осталось места. Левый край кладут на центр листа, а не на правый край.', 'The whole strip is folded in half, leaving no room for the second panel. The left end goes to the centre of the sheet, not to the right end.'),
        },
      ],
    },
    {
      do: [
        valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), layers: 'all', name: 'wall-r' }),
      ],
      say: bi('Сложите правый край полосы так же к центру. Получился квадрат вдвое меньше листа по стороне; поставьте ширму на нижний край и раскройте оба клапана, как дверцы: это створки ширмы.', 'Fold the right end of the strip to the centre the same way. You have a square with half the side of the sheet; stand the screen on its bottom edge and open both flaps like doors: they are the panels of the screen.'),
      check: bi('Оба клапана встречаются краями в центре, и фигура — ровный квадрат.', 'The edges of both flaps meet at the centre, and the figure is an even square.'),
      mistakes: [
        {
          do: [mountain({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), layers: 'all' })],
          why: bi('Правый клапан ушёл назад. Сложите его к себе, как левый, иначе створки окажутся с разных сторон.', 'The right flap went behind. Fold it towards you like the left one, or the panels end up on different sides.'),
        },
        {
          do: [valley({ line: O2(P.mid('right'), P.now(0.25, 0.5)), moving: P.mid('right'), layers: 'all' })],
          why: bi('Правый клапан заведён за центр до левого сгиба и лёг поверх левого клапана. Его край должен встретиться с краем левого клапана в центре.', 'The right flap goes past the centre to the left fold and lies over the left flap. Its edge should meet the edge of the left flap at the centre.'),
        },
      ],
    },
  ],
  // The 3D picture: the screen stands on its edge, the two side panels opened like doors.
  final: {
    shaping: [
      { kind: 'fold', crease: 'wall-l', angle: 70 },
      { kind: 'fold', crease: 'wall-r', angle: 70 },
      { kind: 'fold', crease: { from: P.paper(0, 0.25), to: P.paper(1, 0.25) }, angle: 176 },
      { kind: 'fold', crease: { from: P.paper(0, 0.75), to: P.paper(1, 0.75) }, angle: 176 },
      { kind: 'stand', up: { from: P.paper(0.5, 0.25), to: P.paper(0.5, 0.75) } },
    ],
    view: { yaw: 20, pitch: 75 },
  },
  // Silhouette by hand of the final flat state (the panels are opened by hand): the
  // folds at y = 1/4 and y = 3/4 leave the strip 1/4 ≤ y ≤ 3/4, and the folds at
  // x = 1/4 and x = 3/4 leave the square [1/4, 3/4]².
  expect: { flat: { silhouette: [[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]], tol: 0.01 } },
};

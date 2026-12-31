// Garland of flags from one strip, a course design (package P2, redesigned in the second pass).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, unfold, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The strip is 1 × 0.3. Two folds stack it into four layers a quarter wide; two
// cuts across the bottom corners of the stack make a V notch at every fold and
// a slanted end at both raw ends, so the opened strip carries four triangular
// flags under a band. The band is folded over the thread at the end.
const H = 0.3;
const APEX = 0.2;

export const garlandFlag: ModelDef = {
  id: 'origami.model.garland-flag',
  title: bi('Гирлянда из флажков', 'Garland of flags'),
  blurb: bi(
    'Четыре треугольных флажка из одной полоски: их вырезают двумя резами по сложенной полоске, а белую кромку загибают на нитку.',
    'Four triangular flags from one strip: two cuts across the folded strip make them, and a white hem is folded over the thread.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['garland', 'flag', 'bunting', 'decoration', 'cut'],
    occasions: ['new-year', 'party', 'birthday', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.fold-and-cut-practice', 'origami.garland'],
  },
  paper: { shape: 'strip', ratio: H, sizeCm: [30, 9], start: 'colour-up', front: 'paper.red', back: 'paper.white', kinds: ['kami', 'printer'], cuts: true },
  difficulty: 1,
  minutes: 6,
  designNote: bi(
    'Гирлянда складывается из полоски 10:3. Полоска дважды складывается пополам, и два прямых реза по нижним углам сложенной стопки дают на каждом сгибе выемку между флажками, а на концах полоски скошенные края. После того как полоску развернули, верхнюю кромку загибают на нитку цветом изнанки, и флажки держатся на нитке без клея. Приём с резом по сложенной бумаге тот же, что у бумажных снежинок и хоровода человечков; самостоятельных моделей-гирлянд по названию в базе Гилада Аарони (giladorigami.com) нужно сверить вручную, потому что сайт закрыт для автоматических запросов.',
    'The garland is folded from a 10:3 strip. The strip is folded in half twice, and two straight cuts across the bottom corners of the folded stack make a notch between flags at every fold and a slanted end at both ends of the strip. Once the strip is opened, the top edge is folded over the thread so that it shows the colour of the back, and the flags stay on the thread without glue. Cutting through folded paper is the same idea as in paper snowflakes and chains of paper dolls; garland models listed by title in the Gilad Aharoni database (giladorigami.com) need to be compared by hand, because the site refuses automated requests.',
  ),
  steps: [
    {
      do: [valley({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br') })],
      say: bi(
        'Положите полоску красной стороной вверх, длинной стороной вдоль стола. Сложите её пополам, совместив правый край с левым.',
        'Lay the strip red side up with its long side along the table. Fold it in half, bringing the right edge to the left edge.',
      ),
      check: bi('Полоска стала вдвое короче, а сгиб находится справа.', 'The strip is half as long, and the fold is on the right.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.mid('bottom')), moving: P.paper(0.45, 0.1), layers: 'all' })],
      say: bi(
        'Сложите полоску пополам ещё раз, тоже справа налево. Теперь это стопка из четырёх слоёв шириной в четверть полоски, и каждый слой станет одним флажком.',
        'Fold the strip in half once more, again from right to left. It is now a stack of four layers a quarter of the strip wide, and each layer will become one flag.',
      ),
      check: bi('Стопка почти квадратная, сгибы лежат и слева, и справа.', 'The stack is almost square, with folds on both the left and the right.'),
    },
    {
      do: [cut({ line: O1(P.now(0, APEX), P.now(0.125, 0)), keep: P.now(0.15, 0.2) })],
      say: bi(
        'Срежьте ножницами левый нижний угол стопки по прямой от точки на левом краю, на трети высоты от верха, к середине нижнего края.',
        'With scissors cut off the bottom left corner of the stack along a straight line from a point on the left edge a third of the height from the top to the middle of the bottom edge.',
      ),
      check: bi('Левый нижний угол срезан через все слои, и низ стопки стал острым с одной стороны.', 'The bottom left corner is cut off through all the layers, and the bottom of the stack has become pointed on one side.'),
      mistakes: [
        {
          do: [cut({ line: O1(P.now(0, 0.28), P.now(0.125, 0)), keep: P.now(0.15, 0.2) })],
          why: bi('Рез начат у самого верха и разрежет кромку, на которой держится гирлянда: флажки распадутся. Начинайте рез на трети высоты от верха.', 'The cut starts at the very top and will cut through the hem that holds the garland together, so the flags will fall apart. Start the cut a third of the height from the top.'),
        },
      ],
    },
    {
      do: [cut({ line: O1(P.now(0.25, APEX), P.now(0.125, 0)), keep: P.now(0.1, 0.2) })],
      say: bi(
        'Так же срежьте правый нижний угол: от точки на правом краю на той же высоте к середине нижнего края.',
        'Cut off the bottom right corner in the same way, from a point on the right edge at the same height to the middle of the bottom edge.',
      ),
      check: bi('Низ стопки стал треугольником с вершиной посередине.', 'The bottom of the stack is now a triangle with its point in the middle.'),
    },
    {
      do: [unfold({ all: true })],
      say: bi(
        'Разверните полоску. На каждом сгибе рез оставил выемку, и вдоль полоски висят четыре треугольных флажка.',
        'Open the strip. At every fold the cut left a notch, and four triangular flags hang along the strip.',
      ),
      check: bi('Четыре одинаковых флажка остриём вниз соединены сверху сплошной полосой.', 'Four identical flags pointing down are joined at the top by an unbroken band.'),
    },
    {
      do: [valley({ line: L.through(P.paper(0, 0.25), P.paper(1, 0.25)), moving: P.mid('top') })],
      say: bi(
        'Положите нитку вдоль верхнего края и загните на неё узкую полоску верха. Нитка окажется внутри сгиба, а белая изнанка ляжет поверх флажков ровной кромкой.',
        'Lay a thread along the top edge and fold a narrow strip of the top down over it. The thread ends up inside the fold, and the white back lies over the flags as an even hem.',
      ),
      check: bi('Вдоль верха гирлянды идёт белая кромка с ниткой внутри, а под ней висят четыре красных флажка.', 'A white hem with the thread inside runs along the top of the garland, and four red flags hang under it.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0.25], [1, 0.25], [1, 0.2], [0.875, 0], [0.75, 0.2], [0.625, 0], [0.5, 0.2], [0.375, 0], [0.25, 0.2], [0.125, 0], [0, 0.2]], tol: 0.01 },
  },
};

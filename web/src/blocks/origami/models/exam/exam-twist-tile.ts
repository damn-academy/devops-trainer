// Exam model: the square twist, a classic tessellation tile whose centre square
// rotates as the paper collapses. Hidden from the catalogue (R-P14-1); used by the
// final exam, part A (the collapse on a new model, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, foldUnfold } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

type Pt = [number, number];
// Crease pattern in paper coordinates, assignments seen from the side that faces
// up at step 0 (white). The centre square [1/4, 3/4]² has valley edges; from each
// of its corners a mountain ray runs to an edge midpoint (turning the same way round
// the square) and a valley ray runs to the sheet's corner. Every interior vertex
// has three valleys and one mountain (Maekawa) and sectors of 90°, 45°, 90° and
// 135°, whose alternate sums are 180° (Kawasaki); a face-by-face unfolding check gave a
// consistent fold.
const M = 'mountain' as const;
const V = 'valley' as const;
const seg = (a: Pt, b: Pt, as: typeof M | typeof V) => ({ a, b, assign: as === M ? ('M' as const) : ('V' as const) });
const TWIST_CP = [
  seg([0.25, 0.25], [0.75, 0.25], V), seg([0.75, 0.25], [0.75, 0.75], V),
  seg([0.75, 0.75], [0.25, 0.75], V), seg([0.25, 0.75], [0.25, 0.25], V),
  seg([0.25, 0.25], [0, 0.5], M), seg([0.25, 0.25], [0, 0], V),
  seg([0.75, 0.25], [0.5, 0], M), seg([0.75, 0.25], [1, 0], V),
  seg([0.75, 0.75], [1, 0.5], M), seg([0.75, 0.75], [1, 1], V),
  seg([0.25, 0.75], [0.5, 1], M), seg([0.25, 0.75], [0, 1], V),
];

export const examTwistTile: ModelDef = {
  id: 'origami.model.exam-twist-tile',
  title: bi('Скрученный квадрат', 'Square twist'),
  blurb: bi(
    'Плитка-тесселяция: средний квадрат остаётся на месте, а края листа поворачиваются вокруг него и складываются в четыре лопасти, как у вертушки.',
    'A tessellation tile: the centre square stays in place, and the edges of the sheet turn round it and fold into four blades like a pinwheel.',
  ),
  origin: {
    kind: 'mathematical',
    note: bi(
      'Скрученный квадрат служит базовым элементом тесселяций, его описал и развил Сюдзо Фудзимото. Узор задан геометрией, и сообщество свободно им пользуется.',
      'The square twist is a basic element of tessellations described and developed by Shuzo Fujimoto; the pattern is defined by geometry and used freely by the community.',
    ),
    sources: [],
  },
  designNote: bi(
    'Вариант скрученного квадрата для одного листа: квадрат в середине имеет сторону в половину листа, направление скручивания задают лучи к серединам сторон, а лучи к углам листа замыкают узор так, чтобы он складывался плоско. В каждой вершине узора выполняются теоремы Маэкавы и Кавасаки.',
    'A single-sheet version of the square twist: the centre square has half the side of the sheet, the rays to the edge midpoints set the direction of the twist, and the rays to the sheet’s corners close the pattern so that it folds flat. Every vertex of the pattern satisfies the Maekawa and Kawasaki theorems.',
  ),
  catalog: {
    category: 'tessellations', hidden: true, tags: ['exam', 'tessellation', 'twist', 'mathematical'], occasions: [],
    sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.collapse'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.teal', back: 'paper.white', kinds: ['kami', 'tant'] },
  difficulty: 3,
  minutes: 20,
  steps: [
    {
      do: [
        foldUnfold({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom'), as: 'valley' }),
        foldUnfold({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), as: 'valley' }),
      ],
      say: bi(
        'Положите лист белой стороной вверх. Сложите нижний край к центру листа и разверните, затем так же верхний край. Новые сгибы называются горизонтальными линиями четвертей.',
        'Lay the sheet white side up. Fold the bottom edge to the centre of the sheet and unfold, then the top edge the same way. The new creases are the horizontal quarter lines.',
      ),
      check: bi('Два горизонтальных сгиба лежат на четверти и трёх четвертях высоты листа.', 'Two horizontal creases lie at a quarter and three quarters of the sheet’s height.'),
    },
    {
      do: [
        foldUnfold({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), as: 'valley' }),
        foldUnfold({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), as: 'valley' }),
      ],
      say: bi('Так же наметьте вертикальные линии четвертей. Квадрат, который они ограничивают в середине листа, станет серединой плитки.', 'Crease the vertical quarter lines the same way. The square they enclose in the middle is the centre of the tile.'),
      check: bi('Четыре сгиба ограничивают квадрат в середине листа, сторона которого равна половине стороны листа.', 'Four creases enclose a square in the middle of the sheet with half the sheet’s side.'),
    },
    {
      do: [
        foldUnfold({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl'), as: 'valley' }),
        foldUnfold({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), as: 'valley' }),
      ],
      say: bi('Наметьте обе диагонали, складывая лист угол к углу и разворачивая.', 'Crease both diagonals, folding the sheet corner to corner and unfolding.'),
      check: bi('Диагонали проходят через углы среднего квадрата.', 'The diagonals pass through the corners of the centre square.'),
    },
    {
      do: [
        foldUnfold({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), as: 'valley' }),
        foldUnfold({ line: O2(P.corner('br'), P.center()), moving: P.corner('br'), as: 'valley' }),
        foldUnfold({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr'), as: 'valley' }),
        foldUnfold({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl'), as: 'valley' }),
      ],
      say: bi(
        'Сложите каждый угол листа к центру и разверните. Четыре новых сгиба соединяют середины соседних сторон и проходят через углы среднего квадрата.',
        'Fold each corner of the sheet to the centre and unfold. The four creases join the midpoints of neighbouring edges and pass through the corners of the centre square.',
      ),
      check: bi('На листе намечен квадрат, повёрнутый на 45°, вершины которого лежат в серединах сторон листа.', 'A square turned by 45° is creased on the sheet, with its corners at the midpoints of the sheet’s edges.'),
    },
    {
      do: [collapse({ cp: { creases: TWIST_CP } })],
      say: bi(
        'Сложите плитку по части намеченных сгибов. Стороны среднего квадрата и лучи к углам листа согните долиной, а от каждого угла квадрата согните горой только один луч к середине стороны, так чтобы все четыре луча шли по кругу в одну сторону. Прижмите средний квадрат ладонью и поворачивайте края листа вокруг него, и лопасти лягут сами.',
        'Collapse the tile along some of the creases. Fold the sides of the centre square and the rays to the sheet’s corners as valleys, and from each corner of the square fold only one ray to an edge midpoint as a mountain, all four turning the same way round. Press the centre square with your palm and turn the edges of the sheet round it, and the blades lie down on their own.',
      ),
      check: bi('Средний квадрат лежит плоско в середине, а вокруг него торчат четыре одинаковые лопасти вертушки.', 'The centre square lies flat in the middle, and four identical pinwheel blades stick out round it.'),
    },
  ],
  // Silhouette by hand (checked with an independent face-map unfolding): a pinwheel
  // of twelve vertices round the centre square, as seen from the side that faces
  // the viewer after the collapse (the blades turn clockwise from that side).
  expect: {
    flat: {
      silhouette: [
        [0.5, 1], [0.75, 0.75], [0.75, 0.5], [1, 0.5], [0.75, 0.25], [0.5, 0.25],
        [0.5, 0], [0.25, 0.25], [0.25, 0.5], [0, 0.5], [0.25, 0.75], [0.5, 0.75],
      ],
      tol: 0.01,
    },
  },
};

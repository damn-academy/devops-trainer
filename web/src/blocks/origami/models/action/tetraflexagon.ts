import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

// The tritetraflexagon: a flexagon of square faces with three faces, folded
// from a zigzag strip of six squares of side 0.2. The top row holds squares
// S0, S1, S2 (x from 0 to 0.6, y from 0.2 to 0.4), the bottom row S3, S4, S5
// (x from 0.4 to 1, y from 0 to 0.2); S2 and S3 share the edge y = 0.2.
// A mountain fold on x = 0.4 takes S0 and S1 behind S2, a valley fold on
// x = 0.8 lays S5 on S4, and the result is a square of 2 × 2 squares. The
// free edges of S0 and S5 meet on y = 0.2 and are taped together; then the
// square opens like a book along x = 0.6 and closes on its other faces.

export const tetraflexagon: ModelDef = {
  id: 'origami.model.tetraflexagon',
  title: bi('Тритетрафлексагон', 'Tritetraflexagon'),
  blurb: bi(
    'Квадрат из шести квадратиков бумаги, который раскрывается, как книжка, и показывает три разные стороны, хотя у листа их всего две.',
    'A square of six paper squares that opens like a book and shows three different faces, although the sheet itself has only two.',
  ),
  origin: {
    kind: 'mathematical',
    note: bi(
      'Тетрафлексагоны, то есть флексагоны с квадратными гранями, описал Мартин Гарднер в рубрике «Математические игры» журнала Scientific American в мае 1958 года, после того как в 1956 году рассказал о шестиугольных флексагонах Артура Стоуна и его друзей. Развёртка тритетрафлексагона из зигзагообразной полоски шести квадратов приведена в статье «Флексагон» английской Википедии.',
      'Tetraflexagons, flexagons with square faces, were described by Martin Gardner in his Mathematical Games column in Scientific American in May 1958, after his 1956 column on the hexagonal flexagons of Arthur Stone and his friends. The net of the tritetraflexagon, a zigzag strip of six squares, is shown in the English Wikipedia article “Flexagon”.',
    ),
    sources: ['flexagon-wiki', 'gardner-1956-flexagons'],
  },
  catalog: { category: 'action', tags: ['flexagon', 'math', 'toy', 'square'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.flexagon'] },
  paper: { shape: 'custom', polygon: [[0, 0.2], [0.4, 0.2], [0.4, 0], [1, 0], [1, 0.2], [0.6, 0.2], [0.6, 0.4], [0, 0.4]], sizeCm: [5, 25], front: 'paper.yellow', back: 'paper.purple', kinds: ['printer', 'card'], cuts: true },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [
        foldUnfold({ line: L.through(P.paper(0.2, 0.2), P.paper(0.2, 0.4)), moving: P.paper(0.1, 0.3), name: 'x1' }),
        foldUnfold({ line: L.through(P.paper(0.4, 0.2), P.paper(0.4, 0.4)), moving: P.paper(0.1, 0.3), name: 'x2' }),
        foldUnfold({ line: L.through(P.paper(0.6, 0), P.paper(0.6, 0.2)), moving: P.paper(0.9, 0.1), name: 'x3' }),
        foldUnfold({ line: L.through(P.paper(0.8, 0), P.paper(0.8, 0.2)), moving: P.paper(0.9, 0.1), name: 'x4' }),
      ],
      say: bi(
        'Расчертите полоску на квадраты со стороной 5\u00a0см: три квадрата в верхнем ряду и три в нижнем, причём нижний ряд сдвинут вправо на два квадрата, так что правый верхний квадрат стоит над левым нижним. Вырежьте эту зигзагообразную фигуру. Сложите и разверните её по каждой линии между соседними квадратами в ряду.',
        'Draw squares with 5 cm sides on the strip: three squares in the top row and three in the bottom row, with the bottom row shifted two squares to the right, so that the right square of the top row sits above the left square of the bottom row. Cut out this zigzag shape. Fold and unfold it along every line between neighbouring squares in a row.',
      ),
      check: bi('У вас зигзаг из шести квадратов, и между соседними квадратами каждого ряда есть складка.', 'You have a zigzag of six squares, and there is a crease between neighbouring squares in each row.'),
    },
    {
      do: [mountain({ line: L.crease('x2'), moving: P.paper(0.1, 0.3) })],
      say: bi(
        'Отогните два левых квадрата верхнего ряда назад горой по складке, которая отделяет их от третьего квадрата.',
        'Mountain-fold the two left squares of the top row backwards along the crease that separates them from the third square.',
      ),
      check: bi('Спереди в верхнем ряду виден один квадрат, а два других лежат за ним и выступают вправо на один квадрат.', 'One square of the top row shows at the front, and the other two lie behind it and stick out one square to the right.'),
      mistakes: [
        {
          do: [valley({ line: L.crease('x2'), moving: P.paper(0.1, 0.3) })],
          why: bi(
            'Квадраты загнули вперёд, а не назад. Флексагон тогда не раскроется на третью сторону: разверните их и отогните назад.',
            'The squares were folded forwards instead of backwards. The flexagon will then not open on its third face: unfold them and fold them backwards.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: L.crease('x4'), moving: P.paper(0.9, 0.1) })],
      say: bi(
        'Загните правый квадрат нижнего ряда вперёд долиной по его складке, на соседний квадрат. Получился квадрат из четырёх квадратиков. Скрепите скотчем правый край этого квадрата посередине, там, где сошлись свободные края заднего верхнего и переднего нижнего квадратиков.',
        'Valley-fold the right square of the bottom row forwards along its crease, onto the next square. You now have a square of four small squares. Tape the right edge of this square at its middle, where the free edges of the back top square and the front bottom square meet.',
      ),
      check: bi(
        'Тритетрафлексагон готов: это квадрат два на два квадратика. Если согнуть его пополам вертикально назад и раскрыть посередине, как книжку, покажется сторона, которой раньше не было видно.',
        'The tritetraflexagon is ready: a square of two by two small squares. If you fold it in half vertically backwards and open it in the middle like a book, a face appears that you could not see before.',
      ),
    },
  ],
  final: {
    // The flexagon in mid-flex: the square opens like a book along its vertical middle, the
    // crease between S0 and S1 at the back and the one between S3 and S4 at the front.
    shaping: [
      { kind: 'fold', crease: 'x1', angle: 70, sense: 'viewer' },
      { kind: 'fold', crease: 'x3', angle: 70, sense: 'viewer' },
    ],
    view: { yaw: 20, pitch: 50 },
    action: {
      kind: 'flap',
      frames: [10, 80].map((angle) => [
        { kind: 'fold' as const, crease: 'x1', angle, sense: 'viewer' as const },
        { kind: 'fold' as const, crease: 'x3', angle, sense: 'viewer' as const },
      ]),
    },
  },
  expect: {
    // Hand check: S1 and S0 go behind to x 0.4–0.8 of the top row, S5 onto
    // S4; the folded model is the square [0.4, 0.8] × [0, 0.4].
    flat: { silhouette: [[0.4, 0], [0.8, 0], [0.8, 0.4], [0.4, 0.4]], tol: 0.01 },
  },
};

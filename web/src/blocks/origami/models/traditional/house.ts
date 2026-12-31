// The house (and the barn on its way) from the 4 × 4 kindergarten grid.
// Traditional; the house is recorded in Kraus-Boelte and Kraus, The
// Kindergarten Guide, 1882 (Public Paperfolding History Project), and the
// steps follow Emily A. Weaver, Paper and Scissors in the Schoolroom, 1893,
// ch. I, p. 8, Fig. 10 «Barn» and Fig. 11 «House».
//
// Paper square [0, 1]², white side up. The grid creases are x, y = 1/4, 1/2,
// 3/4. Four short diagonals cross the middle squares of the outer columns:
// (3/4, 1/2)–(1, 3/4) and (3/4, 1/2)–(1, 1/4) on the right, (1/4, 1/2)–(0, 3/4)
// and (1/4, 1/2)–(0, 1/4) on the left. The top half folds down onto the bottom
// half; the front layer is the paper's top half, at frame (x, 1 − y). The
// barn roof is one collapse: the front layer's right column swings left about
// x = 3/4 (a mountain in paper terms) while the top right corner of both
// layers turns inside on the diagonal, which lies on the line (3/4, 1/2)–(1,
// 1/4) in the frame. The house roof on the left is an inside reverse fold of
// the top left corner on the same kind of diagonal.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, foldUnfold, insideReverse, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const vertical = (x: number) => foldUnfold({ line: L.now([x, 0], [x, 1]), moving: P.now(x / 2, 0.5) });
const horizontal = (y: number) => foldUnfold({ line: L.now([0, y], [1, y]), moving: P.now(0.5, y / 2) });
const diagonal = (a: [number, number], b: [number, number], corner: 'tl' | 'tr' | 'bl' | 'br') =>
  foldUnfold({ line: L.now(a, b), moving: P.corner(corner), from: P.paper(a[0], a[1]), to: P.paper(b[0], b[1]) });

export const house: ModelDef = {
  id: 'origami.model.house',
  title: bi('Домик', 'House'),
  blurb: bi(
    'Плоский домик с двускатной крышей из квадрата, расчерченного на шестнадцать клеток. По дороге получается амбар с крышей на одну сторону.',
    'A flat house with a gabled roof, folded from a square creased into sixteen cells. On the way it becomes a barn with its roof on one side.',
  ),
  origin: traditional(
    'Традиционная модель детских садов Фрёбеля. Домик записан в «Руководстве для детского сада» Краус-Бёльте и Крауса 1882 года, а шаги здесь следуют книге Эмили Уивер 1893 года, где из той же сетки сначала складывают амбар, а потом домик.',
    'A traditional model of the Froebel kindergartens. The house is recorded in Kraus-Boelte and Kraus’s Kindergarten Guide of 1882, and the steps here follow Emily Weaver’s book of 1893, where the same grid first becomes a barn and then a house.',
    ['pphp-house', 'weaver-1893'],
  ),
  catalog: { category: 'traditional', tags: ['house', 'building', 'kindergarten', 'card'], occasions: ['children', 'new-year'], sheets: 1, techniques: ['origami.precrease', 'origami.grid', 'origami.collapse', 'origami.inside-reverse'] },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'printer'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    st(
      [vertical(0.5), vertical(0.25), vertical(0.75)],
      [
        'Положите квадрат белой стороной вверх. Сложите его пополам справа налево и раскройте, затем подведите каждую боковую сторону к средней линии, прогладьте и тоже раскройте.',
        'Lay the square white side up. Fold it in half from right to left and open it, then bring each side edge to the middle line, crease, and open it again.',
      ],
      [
        'Лист разделён тремя вертикальными следами на четыре равные полосы.',
        'Three vertical creases divide the sheet into four equal strips.',
      ],
    ),
    st(
      [horizontal(0.5), horizontal(0.25), horizontal(0.75)],
      [
        'Так же разделите лист на четыре полосы в другую сторону: сложите его пополам снизу вверх, раскройте и подведите к средней линии верхний и нижний края.',
        'Divide the sheet into four strips the other way in the same manner: fold it in half from bottom to top, open it, and bring the top and bottom edges to the middle line.',
      ],
      [
        'Теперь на листе сетка из шестнадцати одинаковых клеток.',
        'The sheet now carries a grid of sixteen equal cells.',
      ],
    ),
    st(
      [diagonal([0.75, 0.5], [1, 0.75], 'br'), diagonal([0.75, 0.5], [1, 0.25], 'tr')],
      [
        'В правом столбце продавите две короткие диагонали. Первая идёт через клетку над серединой от центра левой стороны клетки к её правому верхнему углу, вторая через клетку под серединой к её правому нижнему углу, так что вместе они образуют угол, открытый вправо.',
        'In the right column, crease two short diagonals. The first runs across the cell above the middle from the middle of the column’s left edge to that cell’s top right corner, the second across the cell below the middle to its bottom right corner, so that together they form an angle that opens to the right.',
      ],
      [
        'Две диагонали сходятся в точке на средней линии и упираются в правый край листа на четверти и трёх четвертях его высоты.',
        'The two diagonals meet at a point on the middle line and reach the right edge of the sheet at a quarter and at three quarters of its height.',
      ],
    ),
    st(
      [diagonal([0.25, 0.5], [0, 0.75], 'bl'), diagonal([0.25, 0.5], [0, 0.25], 'tl')],
      [
        'Так же продавите две диагонали в левом столбце, зеркально правым.',
        'Crease two diagonals in the left column in the same way, as a mirror image of the right ones.',
      ],
      [
        'На листе четыре диагонали, которые образуют два угла, повёрнутых в разные стороны.',
        'The sheet has four diagonals that form two angles facing away from each other.',
      ],
    ),
    st(
      valley({ line: L.now([0, 0.5], [1, 0.5]), moving: P.corner('tl') }),
      [
        'Сложите лист пополам долиной, опустив верхний край на нижний.',
        'Valley fold the sheet in half by bringing the top edge down onto the bottom edge.',
      ],
      [
        'Получилась полоса, вдвое более широкая, чем высокая, со сгибом наверху, и цветная сторона смотрит на вас.',
        'The result is a strip twice as wide as it is tall, with the fold along the top and the coloured side facing you.',
      ],
    ),
    st(
      collapse({
        cp: {
          creases: [
            { a: [0.75, 0.5], b: [0.75, 1], assign: 'M' },
            { a: [0.75, 0.5], b: [1, 0.75], assign: 'V' },
            { a: [0.75, 0.5], b: [1, 0.25], assign: 'V' },
            { a: [0.75, 0.5], b: [1, 0.5], assign: 'F' },
          ],
        },
        fixed: P.now(0.25, 0.25),
      }),
      [
        'Возьмите передний слой правого столбца и переложите его влево по вертикальному следу. Верхний правый угол полосы при этом уйдёт внутрь по диагоналям, и над столбцом встанет скат крыши. Прижмите.',
        'Take the front layer of the right column and swing it to the left along the vertical crease. The top right corner of the strip goes inside along the diagonals as you do it, and a slope of the roof rises over the column. Press flat.',
      ],
      [
        'Справа стоит треугольная крыша над двумя правыми столбцами, а слева верх полосы ещё прямой. Это амбар.',
        'On the right a triangular roof stands over the two right columns, and on the left the top of the strip is still straight. This is the barn.',
      ],
    ),
    st(
      insideReverse({ line: L.now([0.25, 0.5], [0, 0.25]), moving: P.now(0.03, 0.48) }),
      [
        'Вдавите верхний левый угол полосы внутрь, между слоями, по левым диагоналям.',
        'Push the top left corner of the strip inside, between the layers, along the left diagonals.',
      ],
      [
        'Слева появился второй скат крыши, и у домика теперь двускатная крыша над стеной из четырёх клеток.',
        'A second slope of the roof appears on the left, and the house now has a gabled roof above a wall of four cells.',
      ],
    ),
  ],
  final: { view: { yaw: 15, pitch: 10 } },
  expect: {
    flat: { silhouette: [[0, 0], [1, 0], [1, 0.25], [0.75, 0.5], [0.25, 0.5], [0, 0.25]], tol: 0.01 },
  },
};

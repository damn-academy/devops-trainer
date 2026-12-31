// The lotus (water lily): the four corners to the centre twice over on the
// same side, the model turned over, the corners to the centre once more,
// then the corners pulled out from underneath as petals, row after row. Known
// as a napkin fold from a German book with a foreword of October 1876; Isao
// Honda's versions of 1944 start from a doubly or triply blintzed square
// (Public Paperfolding History Project).
//
// The blintzes give in turn the diamond with the edge midpoints as corners,
// the square [0.25, 0.75]², and after the model is turned over the back
// corners fold along x + y = 0.74 and its three mirror images, which leaves
// the octagon (0.25, 0.49), (0.49, 0.25), (0.51, 0.25), (0.75, 0.49), … as
// the flat silhouette. The petals are
// pulled out in the shaped ending.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, turnOver, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

type C = 'bl' | 'br' | 'tl' | 'tr';
const first = (['bl', 'br', 'tr', 'tl'] as C[]).map((c) => valley({ line: O2(P.corner(c), P.center()), moving: P.corner(c) }));
const second = [
  valley({ line: L.now([0.25, 0.25], [0.75, 0.25]), moving: P.now(0.45, 0.1) }),
  valley({ line: L.now([0.75, 0.25], [0.75, 0.75]), moving: P.now(0.9, 0.45) }),
  valley({ line: L.now([0.75, 0.75], [0.25, 0.75]), moving: P.now(0.55, 0.9) }),
  valley({ line: L.now([0.25, 0.75], [0.25, 0.25]), moving: P.now(0.1, 0.55) }),
];
// The back corners stop 1 % of the sheet short of the centre, so that
// neighbouring flaps do not lie edge to edge (engine request 12).
const G = 0.01;
const third = [
  valley({ line: L.now([0.25, 0.5 - G], [0.5 - G, 0.25]), moving: P.now(0.3, 0.3), layers: 'all' }),
  valley({ line: L.now([0.5 + G, 0.25], [0.75, 0.5 - G]), moving: P.now(0.7, 0.3), layers: 'all' }),
  valley({ line: L.now([0.75, 0.5 + G], [0.5 + G, 0.75]), moving: P.now(0.7, 0.7), layers: 'all' }),
  valley({ line: L.now([0.5 - G, 0.75], [0.25, 0.5 + G]), moving: P.now(0.3, 0.7), layers: 'all' }),
];

export const lotus: ModelDef = {
  id: 'origami.model.lotus',
  title: bi('Лотос', 'Lotus'),
  blurb: bi('Цветок с рядами лепестков, который складывают из одних и тех же складок к центру, а потом раскрывают снизу.', 'A flower with rows of petals, folded from the same folds to the centre again and again and then opened from below.'),
  origin: traditional(
    'Традиционная модель, известная как способ складывания салфетки по немецкой книге, предисловие к которой датировано октябрём 1876 года. Исао Хонда в 1944 году опубликовал свои варианты из квадрата, сложенного к центру дважды и трижды.',
    'A traditional model, known as a napkin fold from a German book whose foreword is dated October 1876. In 1944 Isao Honda published his own versions from a square folded to the centre twice and three times.',
    ['pphp-lotus'],
  ),
  catalog: { category: 'traditional', tags: ['lotus', 'water lily', 'flower', 'napkin', '3d'], occasions: ['party', 'table', 'new-year'], sheets: 1, bases: ['origami.base.blintz'], techniques: ['origami.valley', 'origami.turn-over', 'origami.precrease'] },
  paper: { shape: 'square', sizeCm: [20, 30], front: 'paper.pink', back: 'paper.white', kinds: ['kami', 'printer'] },
  difficulty: 2,
  minutes: 20,
  steps: [
    st(
      [foldUnfold({ line: L.diag('a'), moving: P.corner('br') }), foldUnfold({ line: L.diag('b'), moving: P.corner('bl') })],
      ['Положите квадрат цветной стороной вниз, сложите его по обеим диагоналям и разверните.', 'Lay the square coloured side down, fold it along both diagonals and unfold.'],
      ['Диагонали отмечают центр листа, и к нему пойдут все углы.', 'The diagonals mark the centre of the sheet, and all the corners will go to it.'],
    ),
    st(
      first,
      ['Сложите все четыре угла к центру.', 'Fold all four corners to the centre.'],
      ['Получился ромб вдвое меньше листа.', 'This is a diamond half the size of the sheet.'],
    ),
    st(
      second,
      ['Не переворачивая модель, снова сложите все четыре угла к центру.', 'Without turning the model over, fold all four corners to the centre again.'],
      ['Модель стала квадратом в четверть листа, и сверху лежат четыре новых клапана.', 'The model is a square a quarter of the sheet, with four new flaps on top.'],
      [[second.slice(0, 3), 'Сложены только три угла. Каждый ряд лепестков получается из всех четырёх углов, поэтому сложите и четвёртый.', 'Only three corners are folded. Every row of petals comes from all four corners, so fold the fourth as well.']],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(
      third,
      ['С этой стороны сложите все четыре угла почти до центра и крепко прогладьте складки.', 'On this side, fold all four corners almost to the centre and crease firmly.'],
      ['Получился маленький плотный ромб, и на его гладкой стороне почти сходятся четыре угла.', 'This is a small tight diamond, and four corners nearly meet on its smooth side.'],
      [[third.slice(0, 2), 'Сложены только два угла. Без всех четырёх складок лепестки не удержатся, поэтому сложите и остальные углы.', 'Only two corners are folded. Without all four folds the petals will not hold, so fold the other corners too.']],
    ),
    st(turnOver(), ['Переверните модель обратно. Придерживая центр, вытяните из-под модели по очереди каждый угол, и он раскроется лепестком; затем вытяните следующий ряд.', 'Turn the model back over. Holding the centre, pull each corner out from underneath in turn, and it opens into a petal; then pull out the next row.']),
  ],
  final: { view: { yaw: 0, pitch: 45 } },
  expect: {
    flat: { silhouette: [[0.25, 0.49], [0.49, 0.25], [0.51, 0.25], [0.75, 0.49], [0.75, 0.51], [0.51, 0.75], [0.49, 0.75], [0.25, 0.51]], tol: 0.01 },
  },
};

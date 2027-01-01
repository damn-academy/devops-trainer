import { bi } from '../../../../core/i18n';
import type { ModelDef, Shaping } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A matchbox: a box with a sliding drawer, from two squares of the same size.
// The steps fold the drawer: two edges go to the centre line (the cupboard
// fold), the other two ends turn in to meet in the middle as double end
// walls, and two lengthwise creases at the quarters of the strip mark the
// side walls. The drawer is half the side long, a quarter wide and an eighth
// high, the proportions of a matchbox. The second sheet is folded into a
// sleeve around the finished drawer: its sides turn in almost to the middle,
// so it is slightly longer than the drawer, and four lengthwise creases a little
// outside the drawer's edges wrap it round, with the last strip tucked inside.
// The second sheet lies to the right of and above the first (paper x + 2, sheet.ts).

/** The sleeve's creases across the second sheet: top, side, bottom and side, each a little wider than the drawer, then the tucked strip. */
const CLEAR = 0.01;
const SW = 1 / 4 + CLEAR;
const SH = 1 / 8 + 2 * CLEAR;
const SY = [SW, SW + SH, 2 * SW + SH, 2 * SW + 2 * SH];
const X1 = 2;
/** The sleeve's sheet lies above the drawer's on the table, clear of the drawer's bend lines. */
const Y1 = 1.2;
const SLEEVE_TUCK = 2;
const sleeveFold = (y: number, angle: number): Shaping => ({ kind: 'bend', line: L.now([X1, Y1 + y], [X1 + 1, Y1 + y]), angle });

export const drawerBox: ModelDef = {
  id: 'origami.model.drawer-box',
  title: bi('Коробка с выдвижным ящиком', 'Box with a sliding drawer'),
  blurb: bi(
    'Спичечный коробок из двух одинаковых квадратов: из одного складывается ящик, из другого чехол, в котором ящик выдвигается.',
    'A matchbox from two identical squares: one becomes the drawer and the other the sleeve in which the drawer slides.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: [],
  },
  designNote: bi(
    'Ящик и чехол складываются из одинаковых квадратов, и поэтому чехол сам выходит чуть больше ящика: ящик занимает половину стороны листа в длину, четверть в ширину и восьмую часть в высоту, а чехол охватывает его по четырём продольным сгибам, намеченным по самому ящику. Двойные торцевые стенки держат ящик без клея, а за загнутый край торца его удобно выдвигать. Из квадратов со стороной 15\u00a0см выходит коробок 7,5 на 3,75\u00a0см высотой около 1,9\u00a0см, чуть больше спичечного. Коробки с выдвижным ящиком из двух квадратов складывают давно, и эта разметка из сгибов к средним линиям самая простая из возможных, поэтому мы не считаем её своим изобретением. Чехол цветной снаружи, а ящик внутри белый, поэтому на объёмной картинке выдвинутый ящик хорошо виден.',
    'The drawer and the sleeve are folded from identical squares, so the sleeve naturally comes out slightly larger than the drawer: the drawer is half the side of the sheet long, a quarter wide and an eighth high, and the sleeve wraps it along four lengthwise creases made around the drawer itself. Double end walls hold the drawer together without glue, and the turned-in end gives a grip for pulling it out. Squares with a 15\u00a0cm side give a box of 7.5 by 3.75\u00a0cm and about 1.9\u00a0cm high, slightly larger than a matchbox. Drawer boxes from two squares have been folded for a long time, and this layout of folds to the middle lines is the simplest possible, so we do not count it as our invention. The sleeve is coloured outside and the drawer is white inside, so the pulled-out drawer stands out in the 3D picture.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'drawer', 'desk', 'useful'], occasions: ['gift-wrap', 'table'], sheets: 2, bases: ['origami.base.cupboard'], techniques: ['origami.valley', 'origami.precrease', 'origami.lock'] },
  paper: {
    shape: 'square',
    sizeCm: [15, 30],
    front: 'paper.blue',
    back: 'paper.white',
    kinds: ['kami', 'kraft', 'card'],
    start: 'colour-up',
    sheets: [{ shape: 'square', front: 'paper.gold' }, { shape: 'square', at: [X1, Y1] }],
  },
  difficulty: 3,
  minutes: 20,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'h' })],
      say: bi(
        'Возьмите первый квадрат, положите его белой стороной вверх, сложите пополам и разверните.',
        'Take the first square, lay it white side up, fold it in half and unfold.',
      ),
      check: bi('Посередине листа проходит горизонтальная линия сгиба.', 'A horizontal crease runs along the middle of the sheet.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom'), name: 'side-b' }),
        valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), name: 'side-t' }),
      ],
      say: bi(
        'Поднимите нижний край к средней линии сгиба, затем опустите к ней верхний край. Получится базовая форма «шкаф»: две створки сходятся посередине, как дверцы.',
        'Bring the bottom edge up to the centre crease, then bring the top edge down to it. This is called the cupboard fold: two doors meet in the middle.',
      ),
      check: bi('Края встретились на средней линии сгиба, и лист стал вдвое ниже.', 'The edges have met on the centre crease, and the sheet is half as tall.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('left'), P.now(0.5, 0.5)), moving: P.mid('left'), layers: 'all', name: 'end-l' }),
        valley({ line: O2(P.mid('right'), P.now(0.5, 0.5)), moving: P.mid('right'), layers: 'all', name: 'end-r' }),
      ],
      say: bi(
        'Загните левый конец полосы через все слои к середине её длины, затем так же правый конец: концы встретятся посередине. Из сложенных концов получатся двойные торцевые стенки ящика.',
        'Fold the left end of the strip through all the layers to the middle of its length, then the right end in the same way: the ends meet in the middle. These will be the double end walls of the drawer.',
      ),
      check: bi('Полоса стала вдвое короче и превратилась в квадрат, а концы сошлись посередине.', 'The strip is half as long and has become a square, and the ends meet in the middle.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.mid('left'), P.now(0.3333, 0.5)), moving: P.mid('left'), layers: 'all' })],
          why: bi(
            'Конец загнули на шестую часть длины, а не до середины. Торцевая стенка выйдет ниже боковых, и ящик не будет держать форму: разверните и загните конец так, чтобы его край лёг на середину полосы.',
            'The end was folded in by a sixth of the length instead of to the middle. The end wall will be lower than the sides and the drawer will not keep its shape: unfold and fold the end so that its edge lies on the middle of the strip.',
          ),
        },
      ],
    },
    {
      do: [
        foldUnfold({ line: O1(P.now(0.3, 0.375), P.now(0.7, 0.375)), moving: P.now(0.5, 0.3), layers: 'all', name: 'wall-b' }),
        foldUnfold({ line: O1(P.now(0.3, 0.625), P.now(0.7, 0.625)), moving: P.now(0.5, 0.7), layers: 'all', name: 'wall-t' }),
      ],
      say: bi(
        'Сложите нижний край полосы к средней линии, прогладьте и разверните, затем так же верхний. Поднимите боковые стенки по этим линиям сгиба, а торцы раскройте, поставьте вертикально и заправьте их уголки внутрь: ящик готов.',
        'Fold the bottom edge of the strip to the centre line, crease and unfold, then do the same with the top edge. Raise the side walls along these creases, open the ends, stand them upright and tuck their corners inside: the drawer is done.',
      ),
      check: bi('Ящик стоит на дне, и все его стенки одной высоты.', 'The drawer stands on its bottom, and all its walls have the same height.'),
    },
    {
      do: [
        mountain({ line: O1(P.now(X1 + 0.24, Y1), P.now(X1 + 0.24, Y1 + 1)), moving: P.sheet(1, 0, 1 / 2), name: 'sleeve-l' }),
        mountain({ line: O1(P.now(X1 + 0.76, Y1), P.now(X1 + 0.76, Y1 + 1)), moving: P.sheet(1, 1, 1 / 2), name: 'sleeve-r' }),
      ],
      say: bi(
        'Возьмите второй квадрат, положите его цветной стороной вверх и загните левый и правый края назад, на белую сторону, так, чтобы между ними посередине осталась щель шириной в полсантиметра. Теперь лист чуть длиннее ящика, а загнутые края окажутся внутри чехла.',
        'Take the second square, lay it coloured side up and fold the left and right edges back onto the white side leaving a gap of half a centimetre between them in the middle. The sheet is now slightly longer than the drawer, and the folded edges will end up inside the sleeve.',
      ),
      check: bi('Второй лист стал почти вдвое уже и чуть длиннее ящика.', 'The second sheet is almost half as wide and slightly longer than the drawer.'),
    },
    {
      do: SY.map((y, i) => foldUnfold({ line: O1(P.now(X1 + 0.3, Y1 + y), P.now(X1 + 0.7, Y1 + y)), moving: P.now(X1 + 0.5, Y1 + y + 0.02), layers: 'all', name: `sleeve-${i}` })),
      say: bi(
        'Положите ящик дном вверх на лист у его нижнего края и оберните лист вокруг ящика, прогладив сгиб у каждого из четырёх продольных рёбер; оставьте между листом и ящиком зазор толщиной в лист, чтобы ящик потом скользил. Разверните лист, сверните его по намеченным сгибам в трубку цветной стороной наружу и заправьте последнюю узкую полосу внутрь, под первую широкую полосу: чехол готов. Вставьте в него ящик.',
        'Lay the drawer bottom up on the sheet at its lower edge and wrap the sheet around the drawer, creasing a fold at each of its four long edges; leave a gap as thick as the paper between the sheet and the drawer, so that the drawer slides later. Unfold the sheet, roll it along the creases into a tube with the coloured side outside and tuck the last narrow strip inside, under the first wide strip: the sleeve is done. Slide the drawer into it.',
      ),
      check: bi(
        'Ящик выдвигается из чехла без усилия и не болтается.',
        'The drawer slides out of the sleeve easily without rattling.',
      ),
    },
  ],
  final: {
    shaping: [
      { kind: 'bend', line: L.now([0, 0.375], [1, 0.375]), angle: 90 },
      { kind: 'bend', line: L.now([0, 0.625], [1, 0.625]), angle: 90 },
      // The sleeve closes into a tube, coloured side outside; the last strip folds a little
      // further, so it lies inside the first wide strip.
      ...SY.slice(0, 3).map((y) => sleeveFold(y, -90)),
      sleeveFold(SY[3], -(90 + SLEEVE_TUCK)),
      // The turned-in sides stand a hair off the inside of the tube, so they do not show through it.
      { kind: 'fold', crease: 'sleeve-l', angle: 178 },
      { kind: 'fold', crease: 'sleeve-r', angle: 178 },
      // Each piece stands on its bottom, and the drawer is half pulled out of the sleeve.
      { kind: 'stand', sheet: 0, at: P.paper(0.5, 0.5) },
      { kind: 'stand', sheet: 1, at: P.paper(X1 + 0.5, SW + SH + SW / 2) },
      { kind: 'place', sheet: 1, move: { from: P.paper(X1 + 0.5, SW + SH + SW / 2), to: P.paper(0.5, 0.5), offset: [0.26, 0, -0.005] } },
    ],
    view: { yaw: -35, pitch: 40 },
  },
  expect: {
    // Hand check (the sheet is the unit square): the cupboard fold leaves the strip
    // [0, 1] × [1/4, 3/4]; the ends turn in to meet at x = 1/2, leaving the square
    // [1/4, 3/4] × [1/4, 3/4]; the wall creases do not change the outline. The sleeve's
    // sheet, with only its sides turned in to 0.24 and 0.76, lies apart: [2.24, 2.76] × [1.2, 2.2].
    flat: {
      silhouette: [[0.25, 0.25], [0.25, 0.75], [0.75, 0.75], [0.75, 0.25]],
      others: [[[2.24, 1.2], [2.76, 1.2], [2.76, 2.2], [2.24, 2.2]]],
      tol: 0.01,
    },
  },
};

import { bi } from '../../../../core/i18n';
import type { ModelDef, Shaping } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A long box with a sliding drawer, from two 3:2 rectangles of the same size
// ([0, 1.5] × [0, 1]). The steps fold the drawer: the long edges go to the
// centre line (the cupboard fold), the short ends turn in as double end
// walls, and two lengthwise creases mark the side walls. The second sheet is
// folded into a sleeve around the finished drawer: its ends turn in the same
// way, so it is as long as the drawer, and four lengthwise creases a little
// outside the drawer's edges wrap it round, with the last strip tucked inside.
// The second sheet lies to the right of the first (paper x + 2, sheet.ts).

/** The sleeve's creases across the second sheet: top, side, bottom and side, each a little wider than the drawer, then the tucked strip. */
const CLEAR = 0.01;
const SW = 1 / 6 + CLEAR;
const SH = 1 / 12 + CLEAR;
const SY = [SW, SW + SH, 2 * SW + SH, 2 * SW + 2 * SH];
const X1 = 2;
/** The sleeve's sheet lies above the drawer's on the table, clear of the drawer's bend lines. */
const Y1 = 1;
const SLEEVE_TUCK = 3;
const sleeveFold = (y: number, angle: number): Shaping => ({ kind: 'bend', line: L.now([X1, Y1 + y], [X1 + 1, Y1 + y]), angle });

export const drawerBox: ModelDef = {
  id: 'origami.model.drawer-box',
  title: bi('Коробка с выдвижным ящиком', 'Box with a sliding drawer'),
  blurb: bi(
    'Пенал из двух одинаковых листов: из одного складывается ящик, из другого чехол, в котором ящик выдвигается, как в спичечном коробке.',
    'A pencil box from two identical sheets: one becomes the drawer and the other the sleeve in which the drawer slides like a matchbox.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: [],
  },
  designNote: bi(
    'Ящик и чехол складываются из одинаковых листов, и поэтому чехол сам выходит чуть больше ящика: ящик занимает две трети длины листа и восьмую часть его ширины в высоту, а чехол обнимает его по четырём продольным складкам, сделанным по самому ящику. Двойные торцевые стенки держат ящик без клея, а за загнутый край торца его удобно выдвигать. Из листов 15 на 22,5\u00a0см выходит пенал длиной 15\u00a0см для карандашей и ручек. Поиск по сети показал коробки с ящиком из двух квадратов, а не пенал из двух прямоугольников с такой разметкой.',
    'The drawer and the sleeve are folded from identical sheets, so the sleeve naturally comes out slightly larger than the drawer: the drawer takes two thirds of the sheet’s length and an eighth of its width in height, and the sleeve wraps it along four lengthwise creases made around the drawer itself. Double end walls hold the drawer together without glue, and the turned-in end gives a grip for pulling it out. Sheets of 15 by 22.5\u00a0cm give a 15\u00a0cm pencil box for pencils and pens. A web search showed drawer boxes from two squares, not a pencil box from two rectangles marked out this way.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'drawer', 'desk', 'useful'], occasions: ['gift-wrap', 'table'], sheets: 2, bases: ['origami.base.cupboard'], techniques: ['origami.valley', 'origami.precrease', 'origami.lock'] },
  paper: {
    shape: 'rect',
    ratio: 1.5,
    sizeCm: [15, 30],
    front: 'paper.blue',
    back: 'paper.white',
    kinds: ['kami', 'kraft', 'card'],
    start: 'colour-up',
    sheets: [{ shape: 'rect', ratio: 1.5 }, { shape: 'rect', ratio: 1.5, at: [X1, Y1] }],
  },
  difficulty: 3,
  minutes: 20,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'h' })],
      say: bi(
        'Возьмите первый лист, положите его горизонтально белой стороной вверх, сложите пополам вдоль и разверните.',
        'Take the first sheet, lay it landscape white side up, fold it in half lengthwise and unfold.',
      ),
      check: bi('Посередине вдоль листа идёт складка.', 'A crease runs lengthwise along the middle of the sheet.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom'), name: 'side-b' }),
        valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), name: 'side-t' }),
      ],
      say: bi(
        'Поднимите нижний край к средней складке, затем опустите к ней верхний. Это сложение называют «шкафом»: две створки сходятся посередине.',
        'Bring the bottom edge up to the centre crease, then bring the top edge down to it. This is called the cupboard fold: two doors meet in the middle.',
      ),
      check: bi('Края встретились на средней складке, и лист стал вдвое ниже.', 'The edges have met on the centre crease, and the sheet is half as tall.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('left'), P.now(0.3333, 0.3333)), moving: P.mid('left'), layers: 'all', name: 'end-l' }),
        valley({ line: O2(P.mid('right'), P.now(0.6667, 0.3333)), moving: P.mid('right'), layers: 'all', name: 'end-r' }),
      ],
      say: bi(
        'Загните левый конец полосы внутрь на шестую часть её длины через все слои: проще всего наметить треть длины лёгким сгибом и загнуть край до него. Так же загните правый конец. Это будущие двойные торцевые стенки ящика.',
        'Fold the left end of the strip in by a sixth of its length through all the layers: the easiest way is to mark a third of the length with a light pinch and fold the edge to it. Fold the right end in the same way. These will be the double end walls of the drawer.',
      ),
      check: bi('Полоса укоротилась на треть, оба загнутых конца одинаковой длины.', 'The strip is a third shorter, and both turned-in ends have the same length.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.mid('left'), P.now(0.1667, 0.3333)), moving: P.mid('left'), layers: 'all' })],
          why: bi(
            'Конец загнули на двенадцатую часть, а не на шестую. Торцевая стенка выйдет ниже боковых, и ящик не будет держать форму: разверните и загните конец до отметки трети.',
            'The end was folded in by a twelfth instead of a sixth. The end wall will be lower than the sides and the drawer will not keep its shape: unfold and fold the end to the one-third mark.',
          ),
        },
      ],
    },
    {
      do: [
        foldUnfold({ line: O1(P.now(0.3333, 0.25), P.now(0.6667, 0.25)), moving: P.now(0.5, 0.2), layers: 'all', name: 'wall-b' }),
        foldUnfold({ line: O1(P.now(0.3333, 0.4167), P.now(0.6667, 0.4167)), moving: P.now(0.5, 0.4667), layers: 'all', name: 'wall-t' }),
      ],
      say: bi(
        'Сложите нижний край полосы к средней линии, прогладьте и разверните, затем так же верхний. Поднимите боковые стенки по этим складкам, а торцы раскройте, поставьте вертикально и заправьте их уголки внутрь: ящик готов.',
        'Fold the bottom edge of the strip to the centre line, crease and unfold, then do the same with the top edge. Raise the side walls along these creases, open the ends, stand them upright and tuck their corners inside: the drawer is done.',
      ),
      check: bi('Ящик стоит на дне, и все его стенки одной высоты.', 'The drawer stands on its bottom, and all its walls have the same height.'),
    },
    {
      do: [
        mountain({ line: O1(P.now(X1 + 1 / 6, Y1), P.now(X1 + 1 / 6, Y1 + 1)), moving: P.sheet(1, 0, 1 / 3), name: 'sleeve-l' }),
        mountain({ line: O1(P.now(X1 + 5 / 6, Y1), P.now(X1 + 5 / 6, Y1 + 1)), moving: P.sheet(1, 1, 1 / 3), name: 'sleeve-r' }),
      ],
      say: bi(
        'Возьмите второй лист, положите его горизонтально цветной стороной вверх и загните оба коротких края назад, на белую сторону, на шестую часть длины. Теперь лист такой же длины, как ящик, а загнутые края окажутся внутри чехла.',
        'Take the second sheet, lay it landscape coloured side up and fold both short edges back onto the white side by a sixth of the length. The sheet is now as long as the drawer, and the folded edges will end up inside the sleeve.',
      ),
      check: bi('Второй лист укоротился на треть, и его длина совпадает с длиной ящика.', 'The second sheet is a third shorter, and its length matches the drawer’s.'),
    },
    {
      do: SY.map((y, i) => foldUnfold({ line: O1(P.now(X1 + 1 / 6, Y1 + y), P.now(X1 + 5 / 6, Y1 + y)), moving: P.now(X1 + 0.5, Y1 + y + 0.02), layers: 'all', name: `sleeve-${i}` })),
      say: bi(
        'Положите ящик дном вверх на лист у его нижнего края и оберните лист вокруг ящика, прогладив сгиб у каждого из четырёх продольных рёбер; оставьте между листом и ящиком зазор толщиной в лист, чтобы ящик потом скользил. Разверните лист, сверните его по складкам в трубку цветной стороной наружу и заправьте последнюю узкую полосу внутрь, под первую широкую полосу: чехол готов. Вставьте в него ящик.',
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
      { kind: 'bend', line: L.now([0, 0.25], [1, 0.25]), angle: 90 },
      { kind: 'bend', line: L.now([0, 0.4167], [1, 0.4167]), angle: 90 },
      // The sleeve closes into a tube, coloured side outside; the last strip folds a little
      // further, so it lies inside the first wide strip.
      ...SY.slice(0, 3).map((y) => sleeveFold(y, -90)),
      sleeveFold(SY[3], -(90 + SLEEVE_TUCK)),
      // Each piece stands on its bottom, and the drawer is half pulled out of the sleeve.
      { kind: 'stand', sheet: 0, at: P.paper(0.5, 1 / 3) },
      { kind: 'stand', sheet: 1, at: P.paper(X1 + 0.5, SW + SH + SW / 2) },
      { kind: 'place', sheet: 1, move: { from: P.paper(X1 + 0.5, SW + SH + SW / 2), to: P.paper(0.5, 1 / 3), offset: [0.3, 0, -0.005] } },
    ],
    view: { yaw: 35, pitch: 30 },
  },
  expect: {
    // Hand check (the sheet is [0, 1] × [0, 2/3]): the cupboard fold leaves the strip
    // [0, 1] × [1/6, 1/2]; the ends turn in by a sixth to x = 1/6 and x = 5/6, leaving a
    // rectangle 2/3 × 1/3; the wall creases do not change the outline. The sleeve's sheet,
    // with only its ends turned in, lies apart: [2 + 1/6, 2 + 5/6] × [1, 5/3].
    flat: {
      silhouette: [[0.1666, 0.1667], [0.1667, 0.5000], [0.8333, 0.5000], [0.8334, 0.1667], [0.6667, 0.1666], [0.6667, 0.1667], [0.3333, 0.1667], [0.3333, 0.1666]],
      others: [[[2 + 1 / 6, 1], [2 + 5 / 6, 1], [2 + 5 / 6, 5 / 3], [2 + 1 / 6, 5 / 3]]],
      tol: 0.01,
    },
  },
};

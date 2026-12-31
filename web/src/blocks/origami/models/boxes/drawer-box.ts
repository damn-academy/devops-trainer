import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A long box with a sliding drawer, from two 3:2 rectangles of the same size
// ([0, 1.5] × [0, 1]). The steps fold the drawer: the long edges go to the
// centre line (the cupboard fold), the short ends turn in as double end
// walls, and two lengthwise creases mark the side walls. The second sheet is
// folded into a sleeve around the finished drawer.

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
  paper: { shape: 'rect', ratio: 1.5, sizeCm: [15, 30], front: 'paper.blue', back: 'paper.white', kinds: ['kami', 'kraft', 'card'], start: 'colour-up' },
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
        'Сложите нижний край полосы к средней линии, прогладьте и разверните, затем так же верхний. Поднимите боковые стенки по этим складкам, а торцы раскройте, поставьте вертикально и заправьте их уголки внутрь: ящик готов. Второй лист сложите вдоль вокруг ящика четырьмя складками по его рёбрам и вставьте край в край, чтобы получился чехол.',
        'Fold the bottom edge of the strip to the centre line, crease and unfold, then do the same with the top edge. Raise the side walls along these creases, open the ends, stand them upright and tuck their corners inside: the drawer is done. Fold the second sheet lengthwise around the drawer with four creases along its edges and slip one edge into the other to make the sleeve.',
      ),
      check: bi(
        'Ящик стоит на дне со всех сторон одной высоты, а в чехле он выдвигается без усилия и не болтается.',
        'The drawer stands on its bottom with all sides of the same height, and it slides in the sleeve easily without rattling.',
      ),
    },
  ],
  final: {
    shaping: [
      { kind: 'bend', line: L.now([0, 0.25], [1, 0.25]), angle: 90 },
      { kind: 'bend', line: L.now([0, 0.4167], [1, 0.4167]), angle: 90 },
    ],
    view: { yaw: 35, pitch: 30 },
  },
  expect: {
    // Hand check: the cupboard fold leaves [0, 1.5] × [0.25, 0.75]; the ends
    // turn in to x = 0.25 and x = 1.25, leaving a rectangle 1.0 × 0.5; the
    // wall creases do not change the outline.
    flat: { silhouette: [[0.1666, 0.1667], [0.1667, 0.5000], [0.8333, 0.5000], [0.8334, 0.1667], [0.6667, 0.1666], [0.6667, 0.1667], [0.3333, 0.1667], [0.3333, 0.1666]], tol: 0.01 },
  },
};

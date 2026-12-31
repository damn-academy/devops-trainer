// Model «Звезда одним разрезом» (One-cut star), category `geometric`, package P8.
// Fold and cut: fold the sheet so that the whole outline lies on one line,
// cut along it and unfold. Steps are written by hand; the expected silhouette is
// the unfolded shape.

import { bi } from '../../../../core/i18n';
import { cut, unfold, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { PAPER } from '../tessellations/cp-lib';

export const starCut: ModelDef = {
  id: 'origami.model.star-cut',
  title: bi("Звезда одним разрезом", "One-cut star"),
  blurb: bi("Квадрат складывают четыре раза и разрезают одним прямым движением ножниц: развернув лист, вы получаете восьмиконечную звезду.", "The square is folded four times and cut with one straight snip: unfold it and you have an eight-pointed star."),
  origin: {
    kind: 'mathematical',
    note: bi("Складывание с разрезом — старая забава, и самая ранняя известная запись о ней встречается в японской книге загадок 1721 года. В 1998–1999 годах Эрик Демейн с соавторами двумя разными способами доказал, что так можно вырезать любую фигуру из прямых отрезков.", "Fold and cut is an old pastime: the earliest known record is in a Japanese puzzle book of 1721. In 1998–1999 Erik Demaine and his co-authors proved, by two different methods, that any figure made of straight segments can be cut out this way."),
    sources: ['foldcut'],
  },
  catalog: { category: 'geometric', tags: ["fold-and-cut", "star", "beginner"], occasions: ["new-year", "children", "party"], sheets: 1, bases: [], techniques: ['origami.fold-and-cut-practice'] },
  paper: { shape: 'square', sizeCm: [15, 20], front: PAPER.crimson, back: PAPER.white, kinds: ['kami', 'printer'], cuts: true } as ModelDef['paper'],
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [valley({ line: L.through(P.mid('left' as never), P.mid('right' as never)), moving: P.corner('bl' as never), name: 'half' } as never)],
      say: bi("Сложите лист пополам долиной, подняв нижний край к верхнему.", "Fold the sheet in half with a valley fold, bringing the bottom edge up to the top edge."),
      check: bi("Перед вами прямоугольник вдвое ниже листа, и сгиб проходит по его нижнему краю.", "You have a rectangle half the height of the sheet with the fold at the bottom."),
    },
    {
      do: [valley({ line: L.through(P.center(), P.mid('top' as never)), moving: P.now(0.25, 0.75), layers: 'all', name: 'quarter' } as never)],
      say: bi("Сложите прямоугольник пополам, переложив левую половину на правую.", "Fold the rectangle in half, laying the left half onto the right."),
      check: bi("Получился квадрат размером в четверть листа, и центр листа оказался в его левом нижнем углу.", "You have a square a quarter of the sheet; the centre of the sheet is at its bottom-left corner."),
    },
    {
      do: [valley({ line: L.through(P.center(), P.corner('tr' as never)), moving: P.now(0.9, 0.6), layers: 'all', name: 'diag' } as never)],
      say: bi("Сложите квадрат по диагонали, которая выходит из центра листа, переложив нижний правый треугольник на верхний левый.", "Fold the square along the diagonal leaving the centre of the sheet, laying the lower-right triangle onto the upper-left one."),
      check: bi("Получился треугольник в восемь слоёв, и его острый угол в 45° приходится на центр листа.", "You have a triangle of eight layers; its sharp 45° corner is the centre of the sheet."),
    },
    {
      do: [valley({ line: L.through(P.center(), P.now(0.70711, 1)), moving: P.now(0.672, 0.746), layers: 'all', name: 'bisect' } as never)],
      say: bi("Разделите острый угол треугольника пополам: переложите длинную сторону на сторону со сгибом, чтобы новый сгиб вышел из центра листа.", "Halve the sharp corner of the triangle: lay the long edge onto the folded edge, so that the new fold leaves the centre of the sheet."),
      check: bi("Получился узкий клин с углом 22,5° у центра листа и шестнадцатью слоями.", "You have a narrow wedge of sixteen layers with a 22.5° angle at the centre of the sheet."),
    },
    {
      do: [cut({ line: L.through(P.now(0.5, 1), P.now(0.59567, 0.73097)), keep: P.center() } as never)],
      say: bi("Разрежьте клин одним прямым разрезом от широкого конца сгиба, который проходит через середину стороны листа, к точке на противоположном краю клина, отстоящей от центра на четверть стороны листа. Оставьте часть с центром листа.", "Cut the wedge with one straight cut from the wide end of the folded edge that passes through the midpoint of the side of the sheet to the point on the opposite edge of the wedge a quarter of the sheet side from the centre. Keep the part with the centre of the sheet."),
      check: bi("В руках осталась узкая острая треугольная пачка слоёв, а обрезки можно отложить.", "A narrow sharp triangular stack is left in your hands; put the scraps aside."),
      mistakes: [{ do: [cut({ line: L.through(P.now(0.5, 0.9), P.now(0.59567, 0.73097)), keep: P.center() } as never), unfold({ all: true } as never)], why: bi("Здесь разрез начат ниже конца сгиба. Лучи звезды тогда получаются короче и толще, потому что вершина каждого луча лежит там, где разрез пересекает сгиб.", "Here the cut starts below the end of the folded edge. The points of the star then come out shorter and wider, because the tip of each point lies where the cut crosses the fold.") }],
    },
    {
      do: [unfold({ all: true } as never)],
      say: bi("Аккуратно разверните пачку до плоского листа.", "Carefully unfold the stack back to a flat sheet."),
      check: bi("Перед вами восьмиконечная звезда с восемью одинаковыми лучами, и её центр совпадает с центром листа.", "You have an eight-pointed star; all eight points are equal, and its centre is the centre of the sheet."),
    },
  ] as unknown as ModelDef['steps'],
  expect: { flat: { silhouette: [[0.5, 1.0], [0.4043, 0.731], [0.1464, 0.8536], [0.269, 0.5957], [0.0, 0.5], [0.269, 0.4043], [0.1464, 0.1464], [0.4043, 0.269], [0.5, 0.0], [0.5957, 0.269], [0.8536, 0.1464], [0.731, 0.4043], [1.0, 0.5], [0.731, 0.5957], [0.8536, 0.8536], [0.5957, 0.731]], tol: 0.01 } } as ModelDef['expect'],
} as unknown as ModelDef;

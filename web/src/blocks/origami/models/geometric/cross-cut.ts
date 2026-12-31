// Model «Крест одним разрезом» (One-cut cross), category `geometric`, package P8.
// Fold and cut: fold the sheet so that the whole outline lies on one line,
// cut along it and unfold. Steps are written by hand; the expected silhouette is
// the unfolded shape.

import { bi } from '../../../../core/i18n';
import { cut, unfold, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { PAPER } from '../tessellations/cp-lib';

export const crossCut: ModelDef = {
  id: 'origami.model.cross-cut',
  title: bi("Крест одним разрезом", "One-cut cross"),
  blurb: bi("Ещё один сгиб перед разрезом превращает прямой разрез в контур креста с прямыми углами.", "One more fold before the cut turns a straight cut into the outline of a cross with right angles."),
  origin: {
    kind: 'mathematical',
    note: bi("Складывание с разрезом — старая забава, и самая ранняя известная запись о ней встречается в японской книге загадок 1721 года. В 1998–1999 годах Эрик Демейн с соавторами двумя разными способами доказал, что так можно вырезать любую фигуру из прямых отрезков.", "Fold and cut is an old pastime: the earliest known record is in a Japanese puzzle book of 1721. In 1998–1999 Erik Demaine and his co-authors proved, by two different methods, that any figure made of straight segments can be cut out this way."),
    sources: ['foldcut'],
  },
  catalog: { category: 'geometric', tags: ["fold-and-cut", "cross"], occasions: ["children", "party"], sheets: 1, bases: [], techniques: ['origami.fold-and-cut-practice'] },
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
      do: [valley({ line: L.through(P.now(0.5, 0.75), P.now(0.75, 1)), moving: P.now(0.55, 0.95), layers: 'all', name: 'tip' } as never)],
      say: bi("Согните острый конец треугольника долиной по линии, параллельной длинной стороне. Эта линия начинается на сгибе, на расстоянии четверти стороны листа от центра, и идёт к верхнему краю.", "Fold the sharp tip of the triangle back with a valley fold along a line parallel to the long edge: it starts on the folded edge a quarter of the sheet side from the centre and runs to the top edge."),
      check: bi("Угол треугольника у верхнего края теперь загнут, и внешний край пачки стал ступенчатым.", "The corner of the triangle at the top edge is now folded over, and the outer edge of the stack is stepped."),
    },
    {
      do: [cut({ line: L.through(P.now(0.625, 0.5), P.now(0.625, 1)), keep: P.center() } as never)],
      say: bi("Разрежьте все слои одним прямым разрезом. Разрез идёт параллельно сгибу, который проходит через центр листа, на расстоянии одной восьмой стороны листа от этого сгиба. Оставьте ту часть, в которой находится центр листа.", "Cut the whole stack with one straight cut parallel to the fold through the centre of the sheet, one eighth of the sheet side away from it. Keep the part with the centre of the sheet."),
      check: bi("У вас осталась узкая полоска, в которой находится центр листа, а обрезки можно отложить.", "A narrow strip with the centre of the sheet is left; put the scraps aside."),
    },
    {
      do: [unfold({ all: true } as never)],
      say: bi("Разверните сложенную полоску до плоского листа.", "Unfold the stack back to a flat sheet."),
      check: bi("Перед вами ровный крест с четырьмя одинаковыми плечами шириной в четверть стороны листа.", "You have an even cross with four equal arms a quarter of the sheet side wide."),
    },
  ] as unknown as ModelDef['steps'],
  expect: { flat: { silhouette: [[0.375, 0.125], [0.625, 0.125], [0.625, 0.375], [0.875, 0.375], [0.875, 0.625], [0.625, 0.625], [0.625, 0.875], [0.375, 0.875], [0.375, 0.625], [0.125, 0.625], [0.125, 0.375], [0.375, 0.375]], tol: 0.01 } } as ModelDef['expect'],
} as unknown as ModelDef;

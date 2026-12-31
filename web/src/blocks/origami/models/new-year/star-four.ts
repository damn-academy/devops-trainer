// Four-point star, a course model of package P2 (module 4).
// Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const starFour: ModelDef = {
  id: 'origami.model.star-four',
  title: bi('Четырёхлучевая звезда', 'Four-point star'),
  blurb: bi('Плоская двухцветная звезда из одного квадрата: четыре угла к центру и четыре кончика обратно наружу.', 'A flat two-colour star from one square: four corners to the centre and four tips back out.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса как первая звезда модуля: она строится на складке «углы к центру» и учит отгибать кончик по опорной линии.', 'Designed for the course as the module’s first star: it is built on the corners-to-the-centre fold and teaches folding a tip back along a reference crease.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['star', 'decoration', 'flat'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: ['origami.base.blintz'],
    techniques: ['origami.valley', 'origami.precrease', 'origami.landmark'],
  },
  paper: { shape: 'square', sizeCm: [10, 20], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 6,
  designNote: bi('Углы квадрата складываются к центру попарно, и после каждой пары кончик каждого клапана отгибается наружу по линии, проведённой на трёх четвертях его высоты (поперечная линия, намеченная перед этим, совмещается с наружной складкой, это операция O3). Выступающий кончик показывает белую сторону, так что звезда получается двухцветной. В базе Гилада Аарони (giladorigami.com) по запросу «star square» нашлось 2000 записей (это предел выдачи); база перечисляет публикации без самих схем, поэтому совпадение последовательности по ней исключить нельзя. Ход этот — общий приём, и модель подаётся как упражнение курса, а не как новое решение (проверка 31.12.2026).', 'The corners of the square are folded to the centre in two pairs, and after each pair each flap’s tip is folded back out along a line at three quarters of its height (the cross crease marked just before is laid on the outer crease, an O3 fold). The protruding tip shows the white side, so the star is two-coloured. Gilad Aharoni’s database (giladorigami.com) returns 2,000 entries (the limit of the listing) for “star square”; it lists publications without the diagrams, so a matching sequence cannot be ruled out. The move is a common one, and the model is presented as a course exercise rather than a new design (checked 31.12.2026).'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), as: 'valley' }), foldUnfold({ line: O2(P.corner('br'), P.corner('tl')), moving: P.corner('br'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам по одной диагонали и разверните, затем так же по другой. Диагонали пересекаются в центре листа, и этот центр понадобится в следующем шаге.', 'Lay the square white side up. Fold it in half along one diagonal and unfold it, then do the same along the other diagonal. The diagonals cross at the centre of the sheet, and the next step needs that centre.'),
      check: bi('На листе видны две диагональные линии, которые пересекаются ровно посередине.', 'Two diagonal creases are visible on the sheet, crossing in the middle.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') }), valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') })],
      say: bi('Сложите левый нижний угол точно к центру, где пересекаются диагонали, а потом так же сложите правый верхний угол.', 'Fold the lower left corner exactly to the centre, where the diagonals cross, then fold the upper right corner there in the same way.'),
      check: bi('Два противоположных угла сложены к центру и касаются друг друга вершинами, а складки проходят через середины сторон.', 'Two opposite corners are folded to the centre and touch each other at their tips, and the creases run through the middles of the edges.'),
      mistakes: [{ do: [valley({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl') })], why: bi('Угол сложен до противоположного угла, и квадрат превратился в треугольник. Угол нужно вести только до центра, тогда складка пройдёт через середины двух сторон.', 'The corner was folded all the way to the opposite corner, and the square became a triangle. Take the corner only to the centre, so the crease runs through the middles of two edges.') }],
    },
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.paper(0.25, 0.25)), moving: P.now(0.48, 0.48), as: 'valley' }), foldUnfold({ line: O2(P.corner('tr'), P.paper(0.75, 0.75)), moving: P.now(0.52, 0.52), as: 'valley' }), valley({ line: O3(L.through(P.frac('bottom', 1, 4), P.frac('left', 1, 4)), L.through(P.mid('bottom'), P.mid('left'))), moving: P.now(0.48, 0.48) }), valley({ line: O3(L.through(P.frac('top', 3, 4), P.frac('right', 3, 4)), L.through(P.mid('top'), P.mid('right'))), moving: P.now(0.52, 0.52) })],
      say: bi('Возьмите левый нижний треугольник, сложите его вершину к середине его наружной складки и разверните: поперёк треугольника останется линия. Теперь отогните вершину наружу так, чтобы эта линия легла точно на наружную складку. Кончик выйдет за край и станет лучом звезды. Повторите то же с правым верхним треугольником.', 'Take the lower left triangle, fold its tip to the middle of its outer crease and unfold it: a crease is left across the triangle. Now fold the tip outwards so that this crease lies exactly on the outer crease. The tip goes past the edge and becomes a point of the star. Repeat this with the upper right triangle.'),
      check: bi('Из двух противоположных сторон выступают белые треугольные лучи одинаковой величины, а вершины треугольников больше не сходятся в центре.', 'White triangular points of the same size stick out on two opposite sides, and the tips of the triangles no longer meet at the centre.'),
      mistakes: [{ do: [valley({ line: O2(P.corner('bl'), P.paper(0.25, 0.25)), moving: P.now(0.48, 0.48) })], why: bi('Вершина сложена только до наружной складки, и луч не выступает за край. Сгиб должен лежать дальше от вершины: на наружную складку ложится поперечная линия, а не сама вершина.', 'The tip was folded only as far as the outer crease, so no point sticks out. The fold must lie further from the tip: the cross crease goes onto the outer crease, not the tip itself.') }],
    },
    {
      do: [valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') }), valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') })],
      say: bi('Сложите к центру два оставшихся угла, правый нижний и левый верхний. Новые треугольники ложатся между лучами и сходятся вершинами в центре.', 'Fold the two remaining corners, the lower right and the upper left, to the centre. The new triangles lie between the points, and their tips meet at the centre.'),
      check: bi('Получился квадрат поменьше, поставленный на угол, и из двух его сторон выступают лучи. Края новых треугольников не заходят на лучи.', 'The result is a smaller square standing on its corner, with points sticking out of two of its sides. The edges of the new triangles do not overlap the points.'),
    },
    {
      do: [foldUnfold({ line: O2(P.corner('br'), P.paper(0.75, 0.25)), moving: P.now(0.52, 0.48), as: 'valley' }), foldUnfold({ line: O2(P.corner('tl'), P.paper(0.25, 0.75)), moving: P.now(0.48, 0.52), as: 'valley' }), valley({ line: O3(L.through(P.frac('bottom', 3, 4), P.frac('right', 1, 4)), L.through(P.mid('bottom'), P.mid('right'))), moving: P.now(0.52, 0.48) }), valley({ line: O3(L.through(P.frac('top', 1, 4), P.frac('left', 3, 4)), L.through(P.mid('top'), P.mid('left'))), moving: P.now(0.48, 0.52) })],
      say: bi('Отогните вершины двух новых треугольников так же, как первые: сначала наметьте поперечную линию, сложив вершину к середине наружной складки и развернув, потом отогните вершину наружу, совместив эту линию с наружной складкой.', 'Fold the tips of the two new triangles out in the same way as the first ones: first mark the cross crease by folding the tip to the middle of the outer crease and unfolding it, then fold the tip outwards, laying that crease on the outer crease.'),
      check: bi('Из середины каждой стороны квадрата выступает белый треугольный луч, и все четыре луча одинаковы.', 'A white triangular point sticks out of the middle of every side of the square, and all four points are the same size.'),
      mistakes: [{ do: [valley({ line: O3(L.through(P.frac('bottom', 3, 4), P.frac('right', 1, 4)), L.through(P.mid('bottom'), P.mid('right'))), moving: P.now(0.52, 0.48) })], why: bi('Отогнута только одна вершина, и у звезды три луча. Вершину второго треугольника нужно отогнуть так же.', 'Only one tip was folded out, so the star has three points. Fold the tip of the second triangle out in the same way.') }],
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0.5], [0.125, 0.625], [0.125, 0.875], [0.375, 0.875], [0.5, 1], [0.625, 0.875], [0.875, 0.875], [0.875, 0.625], [1, 0.5], [0.875, 0.375], [0.875, 0.125], [0.625, 0.125], [0.5, 0], [0.375, 0.125], [0.125, 0.125], [0.125, 0.375]], tol: 0.01 },
    layersAt: [{ at: [0.513, 0.521], count: 1 }],
  },
};

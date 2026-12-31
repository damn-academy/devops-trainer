// Folded snowflake from a hexagon, a course model of package P2 (module 4).
// Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const snowflakeFolded: ModelDef = {
  id: 'origami.model.snowflake-folded',
  title: bi('Сложенная снежинка', 'Folded snowflake'),
  blurb: bi('Снежинка из шестиугольника без ножниц: шесть коротких белых лучей по краям и белая звёздочка в середине.', 'A snowflake from a hexagon without scissors: six short white points round the edge and a small white star in the middle.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса: приём четырёхлучевой звезды перенесён на шестиугольник, сложенный из квадрата в первом уроке модуля, и даёт шестилучевую снежинку.', 'Designed for the course: the method of the four-point star moved onto the hexagon folded from a square in the module’s first lesson, giving a six-point snowflake.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['snowflake', 'hexagon', 'decoration', 'window'],
    occasions: ['new-year'],
    sheets: 1,
    bases: [],
    techniques: ['origami.hexagon-from-square', 'origami.valley', 'origami.precrease', 'origami.landmark'],
  },
  paper: { shape: 'hexagon', sizeCm: [15, 25], front: 'paper.blue', back: 'paper.white', kinds: ['kami', 'foil'] },
  difficulty: 2,
  minutes: 10,
  designNote: bi('Шестиугольник складывается по трём осям, затем шесть углов складываются по линиям, соединяющим середины соседних сторон (операция O1); вершины не доходят до центра, и между клапанами остаётся белая шестилучевая звёздочка. Кончики отгибаются наружу по линии на трёх четвертях высоты клапана (операция O3). В базе Гилада Аарони (giladorigami.com) по запросам «snowflake», «folded snowflake» и «hexagon star» модели с такой последовательностью не найдено; поиск 31.12.2026.', 'The hexagon is creased along its three axes, then the six corners are folded along lines joining the middles of neighbouring edges (an O1 fold); the tips stop short of the centre, leaving a small white six-pointed star between the flaps. The tips are folded back out along a line at three quarters of the flap’s height (an O3 fold). A search of Gilad Aharoni’s database (giladorigami.com) for “snowflake”, “folded snowflake” and “hexagon star” found no model with this sequence; searched 31.12.2026.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('v0'), P.corner('v3')), moving: P.corner('v0'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v1'), P.corner('v4')), moving: P.corner('v1'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v2'), P.corner('v5')), moving: P.corner('v2'), as: 'valley' })],
      say: bi('Положите шестиугольник белой стороной вверх. Сложите его пополам, совместив один угол с противоположным, и разверните; так же сложите и разверните его ещё дважды по двум другим парам углов. Три линии пересекаются в центре и отмечают середины всех шести сторон.', 'Lay the hexagon white side up. Fold it in half, bringing one corner to the opposite corner, and unfold it; fold and unfold it twice more along the other two pairs of corners. The three creases cross at the centre and mark the middle of all six edges.'),
      check: bi('Три линии делят шестиугольник на шесть одинаковых частей и выходят на середины сторон, а не на углы.', 'Three creases divide the hexagon into six equal parts and end at the middles of the edges, not at the corners.'),
    },
    {
      do: [valley({ line: O1(P.mid('e5'), P.mid('e0')), moving: P.corner('v0') }), valley({ line: O1(P.mid('e1'), P.mid('e2')), moving: P.corner('v2') }), valley({ line: O1(P.mid('e3'), P.mid('e4')), moving: P.corner('v4') })],
      say: bi('Сложите один угол внутрь по линии, которая соединяет середины двух соседних сторон. Пропустите следующий угол и сложите так же третий и пятый.', 'Fold one corner in along the line joining the middles of the two neighbouring edges. Skip the next corner and fold the third and the fifth corners the same way.'),
      check: bi('Три сложенных угла не доходят до центра и не касаются друг друга, а между ними остаются три несложенных угла.', 'The three folded corners stop short of the centre and do not touch each other, and three unfolded corners remain between them.'),
      mistakes: [{ do: [valley({ line: O2(P.corner('v0'), P.center()), moving: P.corner('v0') })], why: bi('Угол сложен точно к центру, и складка прошла мимо середин сторон. У шестиугольника такие клапаны залезают друг на друга, поэтому складка должна идти через середины сторон, а вершина остановится ближе к краю.', 'The corner was folded right to the centre, and the crease missed the middles of the edges. On a hexagon such flaps overlap each other, so the crease must run through the middles of the edges, and the tip stops short of the centre.') }],
    },
    {
      do: [valley({ line: O1(P.mid('e0'), P.mid('e1')), moving: P.corner('v1') }), valley({ line: O1(P.mid('e2'), P.mid('e3')), moving: P.corner('v3') }), valley({ line: O1(P.mid('e4'), P.mid('e5')), moving: P.corner('v5') })],
      say: bi('Сложите так же три оставшихся угла. Получился шестиугольник поменьше, повёрнутый относительно прежнего, а в середине между цветными треугольниками видна белая шестилучевая звёздочка.', 'Fold the three remaining corners the same way. The result is a smaller hexagon, turned relative to the original one, and a small white six-pointed star shows in the middle between the coloured triangles.'),
      check: bi('Шесть цветных треугольников одинаковы, их вершины смотрят в центр, а белая звёздочка в середине симметрична.', 'The six coloured triangles are equal, their tips point to the centre, and the small white star in the middle is symmetrical.'),
    },
    {
      do: [foldUnfold({ line: O2(P.corner('v0'), P.on(L.through(P.mid('e5'), P.mid('e0')), 0.5)), moving: P.corner('v0'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v1'), P.on(L.through(P.mid('e0'), P.mid('e1')), 0.5)), moving: P.corner('v1'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v2'), P.on(L.through(P.mid('e1'), P.mid('e2')), 0.5)), moving: P.corner('v2'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v3'), P.on(L.through(P.mid('e2'), P.mid('e3')), 0.5)), moving: P.corner('v3'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v4'), P.on(L.through(P.mid('e3'), P.mid('e4')), 0.5)), moving: P.corner('v4'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v5'), P.on(L.through(P.mid('e4'), P.mid('e5')), 0.5)), moving: P.corner('v5'), as: 'valley' })],
      say: bi('Сложите вершину каждого треугольника к середине его наружной складки и разверните. На каждом треугольнике останется поперечная линия посередине его высоты.', 'Fold the tip of each triangle to the middle of its outer crease and unfold it. Each triangle is left with a crease across the middle of its height.'),
      check: bi('На всех шести треугольниках видна линия, параллельная наружному краю.', 'All six triangles show a crease parallel to the outer edge.'),
    },
    {
      do: [valley({ line: O3(L.through(P.on(L.edge('e5'), 0.75), P.on(L.edge('e0'), 0.25)), L.through(P.mid('e5'), P.mid('e0'))), moving: P.corner('v0') }), valley({ line: O3(L.through(P.on(L.edge('e0'), 0.75), P.on(L.edge('e1'), 0.25)), L.through(P.mid('e0'), P.mid('e1'))), moving: P.corner('v1') }), valley({ line: O3(L.through(P.on(L.edge('e1'), 0.75), P.on(L.edge('e2'), 0.25)), L.through(P.mid('e1'), P.mid('e2'))), moving: P.corner('v2') }), valley({ line: O3(L.through(P.on(L.edge('e2'), 0.75), P.on(L.edge('e3'), 0.25)), L.through(P.mid('e2'), P.mid('e3'))), moving: P.corner('v3') }), valley({ line: O3(L.through(P.on(L.edge('e3'), 0.75), P.on(L.edge('e4'), 0.25)), L.through(P.mid('e3'), P.mid('e4'))), moving: P.corner('v4') }), valley({ line: O3(L.through(P.on(L.edge('e4'), 0.75), P.on(L.edge('e5'), 0.25)), L.through(P.mid('e4'), P.mid('e5'))), moving: P.corner('v5') })],
      say: bi('Отогните вершину каждого треугольника наружу так, чтобы его поперечная линия легла на наружную складку. Кончики выходят за края шестиугольника и становятся лучами снежинки.', 'Fold the tip of each triangle outwards so that its cross crease lies on the outer crease. The tips go past the edges of the hexagon and become the points of the snowflake.'),
      check: bi('Из середины каждой из шести сторон выступает белый луч, все лучи одинаковы, а белая звёздочка в центре стала больше.', 'A white point sticks out of the middle of each of the six sides, all points are equal, and the little star in the centre has grown.'),
      mistakes: [{ do: [valley({ line: O2(P.corner('v0'), P.on(L.through(P.mid('e5'), P.mid('e0')), 0.5)), moving: P.corner('v0') })], why: bi('Вершина сложена только до наружной складки и наружу не выступает. На наружную складку должна лечь поперечная линия, тогда кончик выйдет за край.', 'The tip was folded only as far as the outer crease and does not stick out. It is the cross crease that must lie on the outer crease; then the tip goes past the edge.') }],
    },
  ],
  expect: {
    flat: { silhouette: [[0.0625, 0.5], [0.125, 0.6083], [0.125, 0.7165], [0.2188, 0.7706], [0.2813, 0.8789], [0.4062, 0.8789], [0.5, 0.933], [0.5938, 0.8789], [0.7187, 0.8789], [0.7812, 0.7706], [0.875, 0.7165], [0.875, 0.6083], [0.9375, 0.5], [0.875, 0.3917], [0.875, 0.2835], [0.7812, 0.2294], [0.7187, 0.1211], [0.5938, 0.1211], [0.5, 0.067], [0.4062, 0.1211], [0.2813, 0.1211], [0.2188, 0.2294], [0.125, 0.2835], [0.125, 0.3917]], tol: 0.01 },
    layersAt: [{ at: [0.5, 0.5], count: 1 }],
  },
};

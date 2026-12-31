// Six-point tree-top star from a hexagon, a course model of package P2 (module 4).
// Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const starSix: ModelDef = {
  id: 'origami.model.star-six',
  title: bi('Шестилучевая звезда на макушку', 'Six-point tree-top star'),
  blurb: bi('Белая шестилучевая звезда в золотой рамке, сложенная из шестиугольника: её ставят на макушку ёлки или вешают на нитку.', 'A white six-point star in a gold frame folded from a hexagon, to put on the top of the tree or hang on a thread.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса: звезда здесь не вырезана и не выступает за край, она складывается из белой стороны листа между цветными клапанами шестиугольника, сложенного в первом уроке модуля.', 'Designed for the course: the star is neither cut nor sticking out; it is the white side of the sheet showing between the coloured flaps of the hexagon folded in the module’s first lesson.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['star', 'tree-top', 'hexagon', 'decoration'],
    occasions: ['new-year'],
    sheets: 1,
    bases: [],
    techniques: ['origami.hexagon-from-square', 'origami.valley', 'origami.precrease', 'origami.landmark'],
  },
  paper: { shape: 'hexagon', sizeCm: [15, 25], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 6,
  designNote: bi('Шестиугольник складывается по трём осям, затем шесть углов складываются по линиям, соединяющим середины соседних сторон (операция O1); вершины не доходят до центра, и между клапанами остаётся белая шестилучевая звёздочка. Модель нарочно короткая: это первая модель на шестиугольнике, и всё её внимание отдано точной складке через середины сторон. В базе Гилада Аарони (giladorigami.com) по запросу «star hexagon» нашлись 202 записи; база перечисляет публикации без самих схем, поэтому совпадение последовательности по ней исключить нельзя. Ход этот — общий приём, и модель подаётся как упражнение курса, а не как новое решение (проверка 31.12.2026).', 'The hexagon is creased along its three axes, then the six corners are folded along lines joining the middles of neighbouring edges (an O1 fold); the tips stop short of the centre, leaving a small white six-pointed star between the flaps. The model is short on purpose: it is the first model on a hexagon, and all its attention goes to the exact fold through the middles of the edges. Gilad Aharoni’s database (giladorigami.com) returns 202 entries for “star hexagon”; it lists publications without the diagrams, so a matching sequence cannot be ruled out. The move is a common one, and the model is presented as a course exercise rather than a new design (checked 31.12.2026).'),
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
      say: bi('Сложите так же три оставшихся угла. Получился шестиугольник поменьше, повёрнутый относительно прежнего, а в середине между цветными треугольниками видна белая шестилучевая звезда.', 'Fold the three remaining corners the same way. The result is a smaller hexagon, turned relative to the original one, and a white six-pointed star shows in the middle between the coloured triangles.'),
      check: bi('Шесть цветных треугольников одинаковы, их вершины смотрят в центр, а лучи белой звезды упираются точно в углы нового шестиугольника.', 'The six coloured triangles are equal, their tips point to the centre, and the points of the white star reach exactly into the corners of the new hexagon.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.125, 0.7165], [0.5, 0.933], [0.875, 0.7165], [0.875, 0.2835], [0.5, 0.067], [0.125, 0.2835]], tol: 0.01 },
    layersAt: [{ at: [0.513, 0.521], count: 1 }],
  },
};

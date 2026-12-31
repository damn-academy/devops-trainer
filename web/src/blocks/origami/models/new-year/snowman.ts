// Snowman, a course design of package P2 (new-year category; also version 1 of the gallery snowman).
// Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const snowman: ModelDef = {
  id: 'origami.model.snowman',
  title: bi('Снеговик', 'Snowman'),
  blurb: bi('Белый снеговик из одного квадрата: голова вырастает над туловищем благодаря ступеньке-складке.', 'A white snowman from one square: the head rises above the body thanks to a stepped pleat.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса: домик из квадрата превращается в снеговика одной ступенькой.', 'Designed for the course: a house shape from a square turns into a snowman with one stepped pleat.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['snowman', 'character', 'winter'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.pleat'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.blue', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 6,
  designNote: bi('Без базовой формы: верхние углы отгибаются назад, получается домик, а ступенька из двух параллельных складок поднимает узкую крышу над туловищем и делает из неё голову. Для ступеньки взяты средняя линия и линия на четверти, поэтому все складки ложатся по опорным линиям. В базе моделей Гилада Аарони (giladorigami.com) проверено, что снеговика с таким способом складывания там нет.', 'No base: the top corners are folded behind into a house shape, and a step of two parallel folds lifts the narrow roof above the body and turns it into the head. The step uses the centre crease and the quarter crease, so every fold lands on a reference line. The Gilad Aharoni origami database (giladorigami.com) was checked for a snowman folded this way, and none is listed.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('bl'), as: 'valley' }), foldUnfold({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам снизу вверх и разверните, а потом сложите верхний край к получившейся средней линии и тоже разверните. На листе останутся две горизонтальные линии: посередине и на четверти от верхнего края.', 'Lay the square white side up. Fold it in half from bottom to top and unfold, then fold the top edge to the centre crease and unfold it too. Two horizontal creases are left on the sheet: one across the middle and one a quarter of the way down from the top edge.'),
      check: bi('Средняя линия делит квадрат пополам, а вторая линия лежит ровно посередине между средней линией и верхним краем.', 'The centre crease divides the square in half, and the second crease lies exactly halfway between the centre crease and the top edge.'),
    },
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), as: 'valley' }), foldUnfold({ line: O2(P.corner('br'), P.center()), moving: P.corner('br'), as: 'valley' })],
      say: bi('Сложите левый нижний угол к центру квадрата и разверните, потом так же сложите и разверните правый нижний угол. Эти косые линии понадобятся в конце, когда вы будете скруглять туловище.', 'Fold the lower left corner to the centre of the square and unfold it, then fold and unfold the lower right corner in the same way. You will need these slanting creases at the end, when you round off the body.'),
      check: bi('Внизу на листе видны две косые линии, каждая соединяет середину нижнего края с серединой бокового.', 'Two slanting creases are visible at the bottom of the sheet; each joins the middle of the bottom edge with the middle of a side edge.'),
    },
    {
      do: [mountain({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') }), mountain({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') })],
      say: bi('Отогните оба верхних угла назад, к центру квадрата, складкой горой. Спереди лист стал похож на домик с острой крышей.', 'Fold both top corners back to the centre of the square with mountain folds. From the front the sheet now looks like a house with a pointed roof.'),
      check: bi('Крыша домика начинается от концов средней линии, а её вершина приходится на середину верхнего края.', 'The roof of the house starts at the ends of the centre crease, and its peak is at the middle of the top edge.'),
      mistakes: [{ do: [valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') }), valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') })], why: bi('Углы сложены вперёд долиной, и цветная сторона оказалась спереди. Снеговик должен остаться белым, поэтому разверните углы и отогните их назад горой.', 'The corners were folded forward as valleys, so the coloured side came to the front. The snowman must stay white, so unfold the corners and fold them back as mountains.') }],
    },
    {
      do: [valley({ line: O1(P.mid('left'), P.mid('right')), moving: P.mid('top') })],
      say: bi('Сложите крышу вниз по средней линии, на туловище.', 'Fold the roof down along the centre crease onto the body.'),
      check: bi('Вершина крыши указывает вниз и касается середины нижнего края, а сверху лист стал прямоугольником.', 'The peak of the roof points down and touches the middle of the bottom edge, and the sheet has become a rectangle at the top.'),
    },
    {
      do: [valley({ line: O3(L.through(P.on(L.through(P.on(L.edge('left'), 0.25), P.on(L.edge('right'), 0.75)), 0.25), P.on(L.through(P.on(L.edge('left'), 0.25), P.on(L.edge('right'), 0.75)), 0.75)), L.through(P.mid('left'), P.mid('right'))), moving: P.mid('top') })],
      say: bi('Поднимите вершину обратно вверх так, чтобы линия на четверти от края легла на среднюю линию. Получается ступенька: над туловищем выступает голова, уже его вдвое.', 'Bring the peak back up so that the quarter crease lies on the centre crease. This makes a step: a head half as wide as the body sticks up above it.'),
      check: bi('Голова начинается ровно от средней линии и вдвое уже туловища, а под ней лежит узкая полоска двойного слоя.', 'The head starts exactly at the centre crease and is half as wide as the body, with a narrow double-layer band under it.'),
      mistakes: [{ do: [valley({ line: O1(P.on(L.through(P.on(L.edge('left'), 0.25), P.on(L.edge('right'), 0.75)), 0.25), P.on(L.through(P.on(L.edge('left'), 0.25), P.on(L.edge('right'), 0.75)), 0.75)), moving: P.mid('top') })], why: bi('Вершина поднята по самой линии на четверти, и голова почти целиком спряталась за туловищем. Ступенька получается, только когда эта линия ложится на среднюю, а не служит линией сгиба.', 'The peak was lifted along the quarter crease itself, so the head is almost hidden behind the body. The step appears only when that crease is laid on the centre crease rather than used as the fold line.') }],
    },
    {
      do: [mountain({ line: O2(P.mid('top'), P.on(L.through(P.mid('bottom'), P.mid('top')), 0.875)), moving: P.mid('top') })],
      say: bi('Отогните острую верхушку головы назад, до середины её высоты.', 'Fold the sharp top of the head back to half its height.'),
      check: bi('Голова стала трапецией с плоской макушкой.', 'The head has become a trapezoid with a flat top.'),
    },
    {
      do: [mountain({ line: O2(P.corner('bl'), P.on(L.through(P.mid('left'), P.mid('bottom')), 0.5)), moving: P.corner('bl') }), mountain({ line: O2(P.corner('br'), P.on(L.through(P.mid('bottom'), P.mid('right')), 0.5)), moving: P.corner('br') })],
      say: bi('Отогните нижние углы назад так, чтобы каждый угол коснулся середины своей косой линии со второго шага. Туловище внизу скруглится.', 'Fold the bottom corners back so that each corner touches the middle of its slanting crease from step 2. The bottom of the body becomes rounded.'),
      check: bi('Снеговик стоит на ровном основании, у туловища срезаны нижние углы, а сверху на нём сидит голова поменьше.', 'The snowman stands on a flat base, the bottom corners of the body are cut off, and a smaller head sits on top.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0.5], [0.25, 0.5], [0.4375, 0.6875], [0.5625, 0.6875], [0.75, 0.5], [1, 0.5], [1, 0.25], [0.75, 0], [0.25, 0], [0, 0.25]], tol: 0.01 },
    layersAt: [{ at: [0.5, 0.25], count: 1 }],
  },
};

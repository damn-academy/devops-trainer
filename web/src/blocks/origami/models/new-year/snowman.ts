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
  origin: { kind: 'course', note: bi('Модель придумана для курса: одна ступенька-складка отделяет голову снеговика от туловища.', 'Designed for the course: one stepped pleat separates the snowman’s head from the body.'), sources: [] },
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
  designNote: bi('Без базовой формы: ступенька из двух параллельных складок поднимает верхнюю полосу листа над туловищем, а косые складки назад превращают эту полосу в голову. Косые складки начинаются на линии ступеньки, отступив от края, поэтому по бокам головы остаются плечи. Все складки ложатся по опорным линиям: средней, линии на четверти и линии посередине между ними.', 'No base: a step of two parallel folds lifts the top band of the sheet above the body, and slanting folds behind turn that band into the head. The slanting folds start on the edge of the step, set in from the side, so shoulders are left on either side of the head. Every fold lands on a reference line: the centre crease, the quarter crease or the crease halfway between them.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('bl'), as: 'valley' }), foldUnfold({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам снизу вверх и разверните, а потом сложите верхний край к получившейся средней линии и тоже разверните. На листе останутся две горизонтальные линии: посередине и на четверти от верхнего края.', 'Lay the square white side up. Fold it in half from bottom to top and unfold, then fold the top edge to the centre crease and unfold it too. Two horizontal creases are left on the sheet: one across the middle and one a quarter of the way down from the top edge.'),
      check: bi('Средняя линия делит квадрат пополам, а вторая линия лежит ровно посередине между средней линией и верхним краем.', 'The centre crease divides the square in half, and the second crease lies exactly halfway between the centre crease and the top edge.'),
    },
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), as: 'valley' }), foldUnfold({ line: O2(P.corner('br'), P.center()), moving: P.corner('br'), as: 'valley' })],
      say: bi('Сложите левый нижний угол к центру квадрата и разверните, потом так же сложите и разверните правый нижний угол. Эти косые линии понадобятся в конце, когда вы будете срезать нижние углы туловища.', 'Fold the lower left corner to the centre of the square and unfold it, then fold and unfold the lower right corner in the same way. You will need these slanting creases at the end, when you trim the lower corners of the body.'),
      check: bi('Внизу на листе видны две косые линии, каждая соединяет середину нижнего края с серединой бокового.', 'Two slanting creases are visible at the bottom of the sheet; each joins the middle of the bottom edge with the middle of a side edge.'),
    },
    {
      do: [foldUnfold({ line: O3(L.through(P.frac('left', 3, 4), P.frac('right', 3, 4)), L.through(P.mid('left'), P.mid('right'))), moving: P.mid('top'), as: 'valley' })],
      say: bi('Сложите верх листа вниз так, чтобы линия на четверти легла на среднюю линию, и разверните. Новая линия пройдёт посередине между ними.', 'Fold the top of the sheet down so that the quarter crease lies on the centre crease, and unfold. The new crease runs halfway between them.'),
      check: bi('Над средней линией теперь три горизонтальные линии на равных расстояниях: средняя, новая и линия на четверти.', 'Above the centre there are now three evenly spaced horizontal creases: the centre crease, the new one and the quarter crease.'),
    },
    {
      do: [valley({ line: O1(P.mid('left'), P.mid('right')), moving: P.mid('top') })],
      say: bi('Сложите верхнюю половину листа вниз по средней линии, на нижнюю.', 'Fold the upper half of the sheet down along the centre crease onto the lower half.'),
      check: bi('Лист стал прямоугольником вдвое ниже квадрата, а его верхний край лёг на нижний.', 'The sheet has become a rectangle half the height of the square, and its top edge lies on the bottom edge.'),
    },
    {
      do: [valley({ line: O3(L.through(P.paper(0.25, 0.75), P.paper(0.75, 0.75)), L.through(P.mid('left'), P.mid('right'))), moving: P.now(0.5, 0.1) })],
      say: bi('Поднимите верхний край обратно вверх, сгибая по новой линии с третьего шага, так чтобы линия на четверти легла на среднюю. Получится ступенька, и над туловищем поднимется полоса, из которой выйдет голова.', 'Bring the top edge back up, folding along the new crease from step 3 so that the quarter crease lies on the centre crease. This makes a step, and a band rises above the body that will become the head.'),
      check: bi('Над туловищем выступает белая полоса шириной во весь лист, а между полосой и туловищем видна линия ступеньки, под которой спрятана сложенная полоска бумаги.', 'A white band as wide as the sheet sticks up above the body, and between the band and the body you can see the edge of the step, which hides a folded strip of paper.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.25, 0.75), P.paper(0.75, 0.75)), moving: P.now(0.5, 0.1) })], why: bi('Край поднят по самой линии на четверти, и полоса почти целиком спряталась за туловищем. Ступенька получается, только когда линия на четверти ложится на среднюю, а сгиб проходит по новой линии.', 'The edge was lifted along the quarter crease itself, so the band is almost hidden behind the body. The step appears only when the quarter crease lies on the centre crease and the fold runs along the new crease.') }],
    },
    {
      do: [mountain({ line: O1(P.frac('left', 5, 8), P.frac('top', 3, 8)), moving: P.now(0.03, 0.72), layers: 'all' }), mountain({ line: O1(P.frac('right', 5, 8), P.frac('top', 5, 8)), moving: P.now(0.97, 0.72), layers: 'all' })],
      say: bi('Отогните верхние углы полосы назад горой под углом 45 градусов. Косой сгиб начинается на линии ступеньки, на одну восьмую ширины от бокового края, и полоса превращается в голову, по бокам которой остаются плечи.', 'Fold the top corners of the band back with mountain folds at 45 degrees. Each slanting fold starts on the edge of the step, an eighth of the width in from the side, and the band turns into a head with shoulders left on either side.'),
      check: bi('Голова сужается кверху до плоской макушки шириной в четверть листа, а у её основания с обеих сторон видны узкие плечи туловища.', 'The head narrows upward to a flat top a quarter of the sheet wide, and narrow shoulders of the body show on both sides of its base.'),
      mistakes: [{ do: [valley({ line: O1(P.frac('left', 5, 8), P.frac('top', 3, 8)), moving: P.now(0.03, 0.72), layers: 'all' }), valley({ line: O1(P.frac('right', 5, 8), P.frac('top', 5, 8)), moving: P.now(0.97, 0.72), layers: 'all' })], why: bi('Углы сложены вперёд долиной, и на голове появились цветные треугольники. Снеговик должен остаться белым, поэтому разверните углы и отогните их назад горой.', 'The corners were folded forward as valleys, so coloured triangles appeared on the head. The snowman must stay white, so unfold the corners and fold them back as mountains.') }],
    },
    {
      do: [mountain({ line: O2(P.corner('bl'), P.paper(0.25, 0.25)), moving: P.corner('bl') }), mountain({ line: O2(P.corner('br'), P.paper(0.75, 0.25)), moving: P.corner('br') })],
      say: bi('Отогните нижние углы назад так, чтобы каждый угол коснулся середины своей косой линии со второго шага. Туловище внизу станет круглее.', 'Fold the bottom corners back so that each corner touches the middle of its slanting crease from step 2. The bottom of the body looks rounder.'),
      check: bi('Снеговик стоит на ровном основании, у туловища срезаны нижние углы, а сверху на нём сидит голова поменьше.', 'The snowman stands on a flat base, the bottom corners of the body are cut off, and a smaller head sits on top.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0.375], [0.375, 0.75], [0.625, 0.75], [1, 0.375], [1, 0.25], [0.75, 0], [0.25, 0], [0, 0.25]], tol: 0.01 },
    layersAt: [{ at: [0.5, 0.25], count: 1 }],
  },
};

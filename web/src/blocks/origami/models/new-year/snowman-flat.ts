// Snowman, a course design of package P2 (new-year category; also version 1 of the gallery snowman).
// Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const snowmanFlat: ModelDef = {
  id: 'origami.model.snowman-flat',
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
  designNote: bi('Без базовой формы: верхние углы отгибаются назад, получается домик с плоской крышей, а ступенька из двух параллельных складок поднимает верх домика над туловищем и делает из него голову. Косые складки начинаются выше ступеньки, поэтому по бокам головы остаются плечи. Все складки ложатся по опорным линиям: средней, линии на четверти от низа и линии, которая получается, когда верхний край складывают к ней.', 'No base: the top corners are folded behind into a flat-roofed house shape, and a step of two parallel folds lifts the top of the house above the body and turns it into the head. The slanting folds start above the step, so shoulders are left on either side of the head. Every fold lands on a reference line: the centre crease, the crease a quarter up from the bottom, or the crease made by folding the top edge down to it.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('bl'), as: 'valley' }), foldUnfold({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам снизу вверх и разверните, а потом сложите нижний край к получившейся средней линии и тоже разверните. На листе останутся две горизонтальные линии: посередине и на четверти от нижнего края.', 'Lay the square white side up. Fold it in half from bottom to top and unfold, then fold the bottom edge to the centre crease and unfold it too. Two horizontal creases are left on the sheet: one across the middle and one a quarter of the way up from the bottom edge.'),
      check: bi('Средняя линия делит квадрат пополам, а нижняя линия лежит посередине между средней линией и нижним краем.', 'The centre crease divides the square in half, and the lower crease lies halfway between the centre crease and the bottom edge.'),
    },
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), as: 'valley' }), foldUnfold({ line: O2(P.corner('br'), P.center()), moving: P.corner('br'), as: 'valley' })],
      say: bi('Сложите левый нижний угол к центру квадрата и разверните, потом так же сложите и разверните правый нижний угол. Эти косые линии понадобятся в конце, когда вы будете срезать нижние углы туловища.', 'Fold the lower left corner to the centre of the square and unfold it, then fold and unfold the lower right corner in the same way. You will need these slanting creases at the end, when you trim the lower corners of the body.'),
      check: bi('Внизу на листе видны две косые линии, каждая соединяет середину нижнего края с серединой бокового.', 'Two slanting creases are visible at the bottom of the sheet; each joins the middle of the bottom edge with the middle of a side edge.'),
    },
    {
      do: [foldUnfold({ line: O2(P.mid('top'), P.paper(0.5, 0.25)), moving: P.mid('top'), as: 'valley' })],
      say: bi('Сложите верхний край вниз до нижней линии и разверните. Новая линия пройдёт над средней, на трёх восьмых высоты от верхнего края.', 'Fold the top edge down to the lower crease and unfold. The new crease runs above the centre crease, three eighths of the height down from the top edge.'),
      check: bi('Над средней линией появилась ещё одна горизонтальная линия, и она ближе к средней линии, чем к верхнему краю.', 'Another horizontal crease has appeared above the centre crease, closer to the centre crease than to the top edge.'),
    },
    {
      do: [mountain({ line: O1(P.frac('left', 5, 8), P.frac('top', 3, 8)), moving: P.corner('tl') }), mountain({ line: O1(P.frac('right', 5, 8), P.frac('top', 5, 8)), moving: P.corner('tr') })],
      say: bi('Отогните верхние углы назад горой так, чтобы верхняя часть бокового края легла на новую линию. Сверху лист сузится и станет похож на домик с плоской крышей.', 'Fold the top corners back with mountain folds so that the upper part of each side edge lies on the new crease. The top of the sheet narrows and looks like a house with a flat roof.'),
      check: bi('Косые края начинаются на новой линии и поднимаются к плоскому верху шириной в четверть стороны квадрата.', 'The slanting edges start on the new crease and rise to a flat top a quarter of the square’s side wide.'),
      mistakes: [{ do: [valley({ line: O1(P.frac('left', 5, 8), P.frac('top', 3, 8)), moving: P.corner('tl') }), valley({ line: O1(P.frac('right', 5, 8), P.frac('top', 5, 8)), moving: P.corner('tr') })], why: bi('Углы сложены вперёд долиной, и спереди оказалась цветная сторона. Снеговик должен остаться белым, поэтому разверните углы и отогните их назад горой.', 'The corners were folded forward as valleys, so the coloured side came to the front. The snowman must stay white, so unfold the corners and fold them back as mountains.') }],
    },
    {
      do: [mountain({ line: O1(P.mid('left'), P.mid('right')), moving: P.mid('top') })],
      say: bi('Отогните верхнюю часть с крышей назад по средней линии, за туловище.', 'Fold the top part with the roof back along the centre crease, behind the body.'),
      check: bi('Крыша спряталась сзади, а спереди виден белый прямоугольник туловища вдвое ниже квадрата.', 'The roof is hidden at the back, and the front shows a white rectangle of the body half the height of the square.'),
    },
    {
      do: [mountain({ line: O1(P.frac('left', 5, 8), P.frac('right', 5, 8)), moving: P.mid('top') })],
      say: bi('Отогните крышу обратно вверх, сгибая её назад по линии с третьего шага. Крыша выйдет из-за туловища ступенькой, и над туловищем появится голова, которая уже туловища.', 'Fold the roof back up, bending it backward along the crease from step 3. The roof comes out from behind the body as a step, and a head narrower than the body appears above it.'),
      check: bi('Голова начинается от средней линии, по бокам от неё остаются узкие плечи туловища, а верхний край туловища закрывает сложенную полоску бумаги, спрятанную за ним.', 'The head starts at the centre crease with narrow shoulders of the body on either side, and the top edge of the body covers a folded strip of paper hidden behind it.'),
      mistakes: [{ do: [mountain({ line: O1(P.frac('left', 5, 8), P.frac('right', 5, 8)), moving: P.mid('top'), layers: 'all' })], why: bi('Назад сложены все слои сразу, и низ туловища тоже загнулся. Разверните его: отгибать нужно только крышу, которая лежит сзади.', 'All the layers were folded back together, so the bottom of the body folded too. Unfold it: only the roof lying at the back is folded.') }],
    },
    {
      do: [mountain({ line: O2(P.corner('bl'), P.paper(0.25, 0.25)), moving: P.corner('bl') }), mountain({ line: O2(P.corner('br'), P.paper(0.75, 0.25)), moving: P.corner('br') })],
      say: bi('Отогните нижние углы назад так, чтобы каждый угол коснулся середины своей косой линии со второго шага. Туловище внизу станет круглее.', 'Fold the bottom corners back so that each corner touches the middle of its slanting crease from step 2. The bottom of the body looks rounder.'),
      check: bi('Снеговик стоит на ровном основании, у туловища срезаны нижние углы, а сверху на нём сидит голова поменьше.', 'The snowman stands on a flat base, the bottom corners of the body are cut off, and a smaller head sits on top.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0.25], [0, 0.5], [0.125, 0.5], [0.375, 0.75], [0.625, 0.75], [0.875, 0.5], [1, 0.5], [1, 0.25], [0.75, 0], [0.25, 0]], tol: 0.01 },
    layersAt: [{ at: [0.513, 0.271], count: 1 }],
  },
};

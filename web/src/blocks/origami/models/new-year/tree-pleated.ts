// Three-tier tree from a slim kite, a course model of package P2 (module 4).
// Moving points near folded tips are P.now points just inside the flap (P0 seeds from a face interior).
// Checked by the P2 reference simulator and the P0 kernel.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, turnOver, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const treePleated: ModelDef = {
  id: 'origami.model.tree-pleated',
  title: bi('Ёлка в три яруса', 'Three-tier tree'),
  blurb: bi('Узкий «воздушный змей» и две складки в складку дают ёлку с тремя ярусами на ровном основании.', 'A slim kite and two pleats give a tree with three tiers on a straight base.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса как продолжение ёлки со снегом: змей сложен вдвое уже, а ярусы получаются двумя складками в складку, которые укорачивают верхнюю часть.', 'Designed for the course as a sequel to the tree with snow: the kite is folded half as wide, and the tiers come from two pleats that shorten the upper part.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['tree', 'kite', 'pleat', 'card'],
    occasions: ['new-year'],
    sheets: 1,
    bases: ['origami.base.kite'],
    techniques: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.pleat'],
  },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.green', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 12,
  designNote: bi('Квадрат складывается в «воздушный змей» по диагонали, а затем наружные края змея ещё раз ложатся на среднюю линию (операция O3), и змей становится вдвое уже. После переворота и поворота острым углом вверх две складки в складку укорачивают верхнюю часть: каждая опускает макушку и тут же поднимает её обратно чуть ниже первого сгиба, так что над сгибом выступает более узкая часть змея, и получается уступ. Нижний угол уходит назад и даёт ровное основание. Складки ярусов не имеют опорных точек, поэтому в тексте даны расстояния для листа 15 см. В базе Гилада Аарони (giladorigami.com) по запросу «christmas tree» нашлись 282 записи; база перечисляет публикации без самих схем, поэтому совпадение последовательности по ней исключить нельзя. Ход этот — общий приём, и модель подаётся как упражнение курса, а не как новое решение (проверка 31.12.2026).', 'The square is folded into a kite along the diagonal, then the kite’s outer edges are laid onto the middle line once more (an O3 fold), and the kite becomes half as wide. Turned over and stood with its sharp corner up, it gets two pleats that shorten the upper part: each lowers the top and lifts it back just below the first fold, so a narrower part of the kite sticks out above the fold and a step forms. The lower corner goes behind and gives a straight base. The tier pleats have no landmarks, so the texts give distances for a 15 cm sheet. Gilad Aharoni’s database (giladorigami.com) returns 282 entries for “christmas tree”; it lists publications without the diagrams, so a matching sequence cannot be ruled out. The move is a common one, and the model is presented as a course exercise rather than a new design (checked 31.12.2026).'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам по диагонали, которая идёт от левого нижнего угла к правому верхнему, и разверните.', 'Lay the square white side up. Fold it in half along the diagonal from the lower left corner to the upper right one, and unfold it.'),
      check: bi('Через лист наискосок проходит одна складка, и она станет средней линией ёлки.', 'One crease runs diagonally across the sheet, and it will become the middle line of the tree.'),
    },
    {
      do: [valley({ line: O3(L.edge('top'), L.diag('a'), 0), moving: P.corner('tl') }), valley({ line: O3(L.edge('right'), L.diag('a'), 0), moving: P.corner('br') })],
      say: bi('Сложите верхний край к диагональной складке так, чтобы он лёг на неё по всей длине, а затем так же сложите правый край. Оба сгиба начинаются в правом верхнем углу.', 'Fold the top edge onto the diagonal crease so that it lies along it all the way, then fold the right edge in the same way. Both folds start at the upper right corner.'),
      check: bi('Получился «воздушный змей»: острый угол справа вверху, а два края сходятся на средней линии без зазора.', 'The result is a kite: the sharp corner is at the upper right, and the two edges meet on the middle line with no gap.'),
    },
    {
      do: [valley({ line: O3(L.through(P.corner('tr'), P.paper(0, 0.585786437627)), L.diag('a'), 0), moving: P.now(0.08, 0.55) }), valley({ line: O3(L.through(P.corner('tr'), P.paper(0.585786437627, 0)), L.diag('a'), 0), moving: P.now(0.55, 0.08) })],
      say: bi('Сложите ещё раз оба наружных края змея к средней линии, каждый вместе со всеми слоями под ним. Сгибы снова начинаются в остром углу.', 'Fold both outer edges of the kite to the middle line once more, each together with all the layers under it. The folds again start at the sharp corner.'),
      check: bi('Змей стал вдвое уже: от острого угла к боковым уголкам идут две длинные узкие полосы, которые сходятся на средней линии.', 'The kite is now half as wide: two long narrow strips run from the sharp corner to the side corners and meet on the middle line.'),
      mistakes: [{ do: [valley({ line: O3(L.through(P.corner('tr'), P.paper(0, 0.585786437627)), L.diag('a'), 0), moving: P.now(0.08, 0.55) })], why: bi('Сложен только один край, и змей перекосился: одна половина вдвое уже другой. Второй край складывается так же, тогда змей останется симметричным.', 'Only one edge was folded, so the kite is lopsided: one half is half as wide as the other. Fold the second edge in the same way, so that the kite stays symmetrical.') }],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните модель на другую сторону.', 'Turn the model over.'),
      check: bi('Сверху теперь гладкая зелёная сторона узкого змея, без швов.', 'The smooth green side of the slim kite, with no seams, is now on top.'),
    },
    {
      do: [rotate({ deg: -45 })],
      say: bi('Поверните модель так, чтобы острый угол смотрел вверх.', 'Turn the model on the table so that the sharp corner points up.'),
      check: bi('Средняя линия стоит вертикально, острая макушка вверху, тупой нижний угол внизу.', 'The middle line is vertical, the sharp top is at the top, and the blunt lower corner is at the bottom.'),
    },
    {
      do: [valley({ line: L.through(P.now(0.45, 0.75), P.now(0.55, 0.75)), moving: P.now(0.505, 1.15) })],
      say: bi('Сложите макушку вниз по горизонтальной линии примерно в 7 см от неё (на листе 15 см).', 'Fold the top down along a horizontal line about 7 cm below it (on a 15 cm sheet).'),
      check: bi('Верх модели стал плоским, а опущенный кончик лежит на средней линии остриём вниз.', 'The top of the model is now flat, and the lowered tip lies on the middle line, pointing down.'),
    },
    {
      do: [valley({ line: L.through(P.now(0.45, 0.6465), P.now(0.55, 0.6465)), moving: P.now(0.505, 0.35) })],
      say: bi('Отогните кончик обратно вверх по горизонтальной линии примерно на 1,5 см ниже предыдущего сгиба. Кончик выйдет выше верхнего края, и получится складка в складку.', 'Fold the tip back up along a horizontal line about 1.5 cm below the previous fold. The tip comes out above the top edge, and the result is a pleat.'),
      check: bi('Над плоским верхом снова поднимается макушка, а у её основания по бокам видны две маленькие ступеньки: это верхний ярус.', 'The top rises above the flat edge again, and two small steps show at the sides of its base: this is the top tier.'),
      mistakes: [{ do: [valley({ line: L.through(P.now(0.45, 0.5), P.now(0.55, 0.5)), moving: P.now(0.505, 0.35) })], why: bi('Обратный сгиб сделан слишком низко, и кончик спрятался под верхним краем. Сгиб должен лежать всего на 1,5 см ниже первого, тогда кончик выйдет наружу.', 'The return fold is too low, so the tip is hidden under the top edge. The fold must lie only 1.5 cm below the first one, so that the tip comes out.') }],
    },
    {
      do: [valley({ line: L.through(P.now(0.45, 0.35), P.now(0.55, 0.35)), moving: P.now(0.503, 0.95) })],
      say: bi('Сложите всю верхнюю часть вместе с ярусом вниз по горизонтальной линии примерно в 10 см от макушки.', 'Fold the whole upper part, tier included, down along a horizontal line about 10 cm below the top.'),
      check: bi('Макушка теперь смотрит вниз и выступает под нижним углом модели.', 'The top now points down and sticks out below the lower corner of the model.'),
    },
    {
      do: [valley({ line: L.through(P.now(0.45, 0.275), P.now(0.55, 0.275)), moving: P.now(0.503, -0.25) })],
      say: bi('Отогните верхнюю часть обратно вверх по горизонтальной линии примерно на 1 см ниже предыдущего сгиба.', 'Fold the upper part back up along a horizontal line about 1 cm below the previous fold.'),
      check: bi('У ёлки три яруса: под каждым уступом ёлка становится шире, и макушка снова смотрит вверх.', 'The tree has three tiers: it gets wider below each step, and the top points up again.'),
    },
    {
      do: [mountain({ line: L.through(P.now(0.45, 0.06), P.now(0.55, 0.06)), moving: P.now(0.51, -0.15) })],
      say: bi('Отогните нижний угол назад, за модель, по горизонтальной линии примерно в 4 см от него, чуть выше боковых уголков.', 'Fold the lower corner back, behind the model, along a horizontal line about 4 cm above it, just above the side corners.'),
      check: bi('Ёлка стоит на ровном нижнем крае, а все три яруса расширяются книзу.', 'The tree stands on a straight bottom edge, and all three tiers widen downwards.'),
      mistakes: [{ do: [valley({ line: L.through(P.now(0.45, 0.06), P.now(0.55, 0.06)), moving: P.now(0.51, -0.15) })], why: bi('Угол сложен вперёд, и спереди виден его белый треугольник. Этот угол складывают назад, за модель.', 'The corner was folded forward, and its white triangle shows at the front. This corner is folded back, behind the model.') }],
    },
  ],
  expect: {
    flat: { silhouette: [[0.2654, 0.0925], [0.2815, 0.1086], [0.3295, 0.35], [0.3593, 0.35], [0.4091, 0.6], [0.4503, 0.6], [0.5, 0.8501], [0.5497, 0.6], [0.5909, 0.6], [0.6407, 0.35], [0.6705, 0.35], [0.7185, 0.1086], [0.7346, 0.0925], [0.7282, 0.06], [0.2718, 0.06]], tol: 0.01 },
  },
};

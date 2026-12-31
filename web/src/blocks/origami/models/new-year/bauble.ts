// Christmas bauble, a course design. Package P2. Checked by the P2 reference simulator.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, turnOver, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const bauble: ModelDef = {
  id: 'origami.model.bauble',
  title: bi('Ёлочный шар', 'Christmas bauble'),
  blurb: bi('Плоский ёлочный шар с колпачком: углы квадрата складываются к центру на разную глубину.', 'A flat Christmas bauble with a cap: the corners of the square are folded towards the centre to different depths.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['bauble', 'ornament', 'tree'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.precrease', 'origami.landmark', 'origami.turn-over'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 5,
  designNote: bi('Шар сложен из квадрата: верхние углы складываются к центру, нижние на половину этой глубины по опорным точкам на диагоналях, а вершина подворачивается колпачком. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): в ней много ёлочных игрушек, но это модульные и объёмные шары, например шар Паоло Баскетты из тридцати модулей, а плоских шаров из одного квадрата среди них нет. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу.', 'The ball is folded from a square: the top corners go to the centre, the bottom ones half as deep using landmarks on the diagonals, and the top point is turned down as a cap. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists many Christmas ornaments, but they are modular or three-dimensional balls, such as the thirty-unit ball by Paolo Bascetta, and none is a flat ball from one square. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), as: 'valley' }), foldUnfold({ line: O2(P.corner('br'), P.corner('tl')), moving: P.corner('br'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его по одной диагонали и разверните, потом по другой и тоже разверните. Диагонали пересекутся в центре квадрата.', 'Lay the square white side up. Fold it along one diagonal and unfold it, then along the other and unfold it as well. The diagonals cross at the centre of the square.'),
      check: bi('На белой стороне видны две диагонали, которые пересекаются в центре.', 'Two diagonals crossing at the centre show on the white side.'),
    },
    {
      do: [valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') }), valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') })],
      say: bi('Сложите оба верхних угла к центру. Верх квадрата становится острым углом, как у домика.', 'Fold both top corners to the centre. The top of the square becomes a point, like the roof of a house.'),
      check: bi('Оба верхних угла касаются центра, а их края встречаются на вертикальной оси.', 'Both top corners touch the centre, and their edges meet on the vertical axis.'),
    },
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), as: 'valley' }), foldUnfold({ line: O2(P.corner('br'), P.center()), moving: P.corner('br'), as: 'valley' })],
      say: bi('Сложите к центру нижние углы и разверните их. Новые складки пересекают диагонали в точках, которые понадобятся в следующем шаге.', 'Fold the bottom corners to the centre and unfold them. The new creases cross the diagonals at points needed in the next step.'),
      check: bi('Внизу остались две наклонные складки, каждая из которых пересекает свою диагональ.', 'Two slanted creases are left at the bottom, each crossing its diagonal.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.paper(0.25, 0.25)), moving: P.corner('bl') }), valley({ line: O2(P.corner('br'), P.paper(0.75, 0.25)), moving: P.corner('br') })],
      say: bi('Сложите каждый нижний угол до точки, где его складка пересекает диагональ. Углы становятся маленькими треугольниками, а низ шара закругляется.', 'Fold each bottom corner to the point where its crease crosses the diagonal. The corners become small triangles, and the bottom of the ball becomes rounded.'),
      check: bi('Нижние углы срезаны вдвое меньше, чем верхние, и низ фигуры похож на дугу.', 'The bottom corners are cut half as deep as the top ones, and the bottom of the shape looks like an arc.'),
      mistakes: [{ do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') }), valley({ line: O2(P.corner('br'), P.paper(0.75, 0.25)), moving: P.corner('br') })], why: bi('Левый нижний угол сложен до самого центра, как верхние, и шар выйдет квадратным. Разверните угол и сложите его только до пересечения складки с диагональю.', 'The lower left corner was folded all the way to the centre, like the top ones, and the ball will come out square. Unfold the corner and fold it only to where the crease crosses the diagonal.') }],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните заготовку.', 'Turn the piece over.'),
      check: bi('С этой стороны шар гладкий и одного цвета, а вверху у него острый угол.', 'On this side the ball is smooth and one colour, with a point at the top.'),
    },
    {
      do: [foldUnfold({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), as: 'valley' })],
      say: bi('Сложите верхний угол вниз, к центру, и разверните.', 'Fold the top point down to the centre and unfold it.'),
      check: bi('Поперёк верхней части шара осталась горизонтальная складка.', 'A horizontal crease is left across the upper part of the ball.'),
    },
    {
      do: [valley({ line: O2(P.mid('top'), P.paper(0.5, 0.75)), moving: P.mid('top') })],
      say: bi('Сложите верхний угол вниз до точки, где новая складка пересекает вертикальную ось. Сложенный треугольник наверху станет колпачком игрушки, за который её вешают на ёлку.', 'Fold the top point down to where the new crease crosses the vertical axis. The folded triangle at the top becomes the cap of the ornament, from which it hangs on the tree.'),
      check: bi('Наверху шара лежит маленький треугольник колпачка, а верх стал ровным.', 'A small cap triangle lies at the top of the ball, and the top has become straight.'),
      mistakes: [{ do: [valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top') })], why: bi('Угол сложен до самого центра, и колпачок вышел огромным. Разверните его и сложите только до складки.', 'The point was folded all the way to the centre, and the cap came out huge. Unfold it and fold it only to the crease.') }],
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0.5], [0.375, 0.875], [0.625, 0.875], [1, 0.5], [1, 0.25], [0.75, 0], [0.25, 0], [0, 0.25]], tol: 0.01 },
    layersAt: [{ at: [0.5, 0.3], count: 1 }],
  },
};

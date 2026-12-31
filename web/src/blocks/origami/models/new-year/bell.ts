// Bell, a course design. Package P2. Checked by the P2 reference simulator.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, turnOver, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const bell: ModelDef = {
  id: 'origami.model.bell',
  title: bi('Колокольчик', 'Bell'),
  blurb: bi('Плоский колокольчик с куполом и белым ободком, который складывают за пять шагов.', 'A flat bell with a dome and a white rim, folded in five steps.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['bell', 'ornament'],
    occasions: ['new-year', 'children', 'gift-wrap'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.turn-over'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 5,
  designNote: bi('Колокольчик сложен из квадрата простыми складками: стороны заводятся внутрь по наклонным линиям к отметкам четвертей, верхние углы отгибаются назад, а нижний край образует ободок цветом изнанки. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): в ней есть колокольчики Таико Нивы, Норико Нагаты и Янни ван Схёйленбург. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу.', 'The bell is folded from a square with simple folds: the sides go in along slanted lines to the quarter marks, the top corners are folded behind, and the bottom edge makes a rim in the colour of the reverse side. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists bells by Niwa Taiko, Nagata Noriko and Jannie van Schuylenburg. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('bl'), as: 'valley' }), foldUnfold({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), as: 'valley' }), foldUnfold({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам, совместив левый край с правым, и разверните, а потом сложите к средней линии сначала левый край, затем правый и тоже разверните. На верхнем крае появятся отметки четвертей.', 'Lay the square white side up. Fold it in half, bringing the left edge to the right edge, and unfold it; then fold the left edge and then the right edge to the centre crease and unfold them as well. The top edge now carries quarter marks.'),
      check: bi('Три вертикальные линии делят квадрат на четыре равные полосы.', 'Three vertical creases divide the square into four equal strips.'),
    },
    {
      do: [valley({ line: O1(P.frac('top', 1, 4), P.corner('bl')), moving: P.corner('tl') }), valley({ line: O1(P.frac('top', 3, 4), P.corner('br')), moving: P.corner('tr') })],
      say: bi('Сложите левый край по наклонной линии от левого нижнего угла к первой отметке четверти на верхнем крае, а правый край так же, к правой отметке. Квадрат становится трапецией, широкой внизу.', 'Fold the left edge along the slanted line from the lower left corner to the first quarter mark on the top edge, and the right edge the same way to the right mark. The square becomes a trapezoid, wide at the bottom.'),
      check: bi('Верх трапеции вдвое уже низа, а цветные клапаны лежат вдоль боковых сторон.', 'The top of the trapezoid is half as wide as the bottom, and the coloured flaps lie along the slanted sides.'),
      mistakes: [{ do: [valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left') }), valley({ line: O1(P.frac('top', 3, 4), P.corner('br')), moving: P.corner('tr') })], why: bi('Левый край сложен по вертикальной линии четверти, а не по наклонной. Колокольчик выйдет прямым, как стакан. Разверните и сложите край от нижнего угла к отметке на верхнем крае.', 'The left edge was folded along the vertical quarter crease instead of the slanted line, so the bell will come out straight like a glass. Unfold it and fold the edge from the bottom corner to the mark on the top edge.') }],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните заготовку.', 'Turn the piece over.'),
      check: bi('С этой стороны трапеция гладкая и одного цвета.', 'On this side the trapezoid is smooth and one colour.'),
    },
    {
      do: [mountain({ line: O1(P.frac('top', 3, 8), P.paper(0.1875, 0.75)), moving: P.frac('top', 1, 4) }), mountain({ line: O1(P.frac('top', 5, 8), P.paper(0.8125, 0.75)), moving: P.frac('top', 3, 4) })],
      say: bi('Отогните назад оба верхних угла. Каждая линия сгиба идёт от точки на верхнем крае, отстоящей от угла на четверть его длины, к точке на боковой стороне, тоже отстоящей от угла на четверть её длины. Верх колокольчика становится покатым, как купол.', 'Fold both top corners behind. Each fold line runs from a point on the top edge a quarter of its length from the corner to a point on the slanted side also a quarter of its length from the corner. The top of the bell becomes rounded like a dome.'),
      check: bi('Верхние углы срезаны, и спереди их не видно, потому что они ушли назад.', 'The top corners are cut off and cannot be seen from the front, because they have gone behind.'),
      mistakes: [{ do: [valley({ line: O1(P.frac('top', 3, 8), P.paper(0.1875, 0.75)), moving: P.frac('top', 1, 4) }), valley({ line: O1(P.frac('top', 5, 8), P.paper(0.8125, 0.75)), moving: P.frac('top', 3, 4) })], why: bi('Углы сложены вперёд, и на куполе видны два белых треугольника. Разверните их и отогните назад.', 'The corners were folded to the front, so two white triangles show on the dome. Unfold them and fold them behind.') }],
    },
    {
      do: [valley({ line: O2(P.mid('bottom'), P.paper(0.5, 0.25)), moving: P.mid('bottom') })],
      say: bi('Сложите нижний край вверх так, чтобы середина нижнего края легла на нижнюю четверть средней линии. Внизу колокольчика появится белый ободок.', 'Fold the bottom edge up so that the middle of the bottom edge lands on the lower quarter of the centre crease. A white rim appears at the bottom of the bell.'),
      check: bi('Внизу колокольчика лежит ровная белая полоса во всю ширину.', 'A straight white band runs across the whole width of the bottom of the bell.'),
      mistakes: [{ do: [mountain({ line: O2(P.mid('bottom'), P.paper(0.5, 0.25)), moving: P.mid('bottom') })], why: bi('Полоса отогнута назад, и ободка спереди не видно. Разверните её и сложите вперёд.', 'The band was folded behind, so no rim shows on the front. Unfold it and fold it to the front.') }],
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0.25], [0.0625, 0.25], [0.1875, 0.75], [0.375, 1], [0.625, 1], [0.8125, 0.75], [0.9375, 0.25], [1, 0.25], [0.9687, 0.125], [0.0313, 0.125]], tol: 0.01 },
    layersAt: [{ at: [0.5, 0.06], count: 0 }],
  },
};

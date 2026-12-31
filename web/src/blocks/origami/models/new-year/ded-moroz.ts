// Ded Moroz, a course design of package P2 (new-year category; also version 1 of the gallery Ded Moroz).
// Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const dedMoroz: ModelDef = {
  id: 'origami.model.ded-moroz',
  title: bi('Дед Мороз', 'Ded Moroz'),
  blurb: bi('Высокий Дед Мороз в шубе до пола и с длинной белой бородой, сложенный из прямоугольника 1 : 2.', 'A tall Ded Moroz in a floor-length coat with a long white beard, folded from a 1 : 2 rectangle.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса: из узкого прямоугольника получается высокая фигура, а белая борода появляется, когда вершину складывают вниз.', 'Designed for the course: a narrow rectangle gives a tall figure, and the white beard appears when the point is folded down.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['ded-moroz', 'character', 'new-year'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'],
  },
  paper: { shape: 'rect', ratio: 2, sizeCm: [10, 20], front: 'paper.blue', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 4,
  designNote: bi('Без базовой формы. Пропорция листа 1 : 2 делает фигуру вдвое выше Санты из квадрата, поэтому силуэты двух персонажей легко различить: Дед Мороз высокий, в длинной шубе, а Санта коренастый и в остром колпаке. Верхние углы складываются к середине белой стороной наружу, а затем вся вершина опрокидывается вниз, и белая сторона выходит наружу бородой.', 'No base. The 1 : 2 sheet makes the figure twice as tall as the Santa folded from a square, so the two characters are easy to tell apart: Ded Moroz is tall and wears a long coat, while Santa is stocky and wears a pointed cap. The top corners are folded to the middle white side out, then the whole point is turned down, and the white side comes out as the beard.'),
  steps: [
    {
      do: [rotate({ deg: 90 }), foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('bl'), as: 'valley' })],
      say: bi('Положите прямоугольник цветной стороной вверх и поставьте его вертикально. Сложите его пополам вдоль, правый край к левому, и разверните: вертикальная линия разделит лист на две половины.', 'Lay the rectangle coloured side up and stand it upright. Fold it in half lengthwise, right edge to left edge, and unfold: a vertical crease divides the sheet into two halves.'),
      check: bi('Линия идёт вдоль всего листа, от середины верхнего края к середине нижнего.', 'The crease runs the full length of the sheet, from the middle of the top edge to the middle of the bottom edge.'),
    },
    {
      do: [valley({ line: O2(P.corner('tr'), P.paper(0.75, 0.25)), moving: P.corner('tr') }), valley({ line: O2(P.corner('br'), P.paper(0.75, 0.25)), moving: P.corner('br') })],
      say: bi('Сложите оба верхних угла к средней линии так, чтобы верхний край лёг вдоль неё. Наверху получится белый треугольник, похожий на крышу.', 'Fold both top corners to the centre crease so that the top edge lies along it. A white triangle like a roof appears at the top.'),
      check: bi('Края белых треугольников встречаются на средней линии, а вершина крыши острая.', 'The edges of the white triangles meet on the centre crease, and the top of the roof is a sharp point.'),
    },
    {
      do: [valley({ line: O1(P.frac('bottom', 3, 4), P.frac('top', 3, 4)), moving: P.now(0.5, 0.65), layers: 'all' })],
      say: bi('Сложите всю крышу вниз по линии, которая соединяет нижние концы белых треугольников. Белая сторона вершины окажется сверху и станет длинной бородой Деда Мороза.', 'Fold the whole roof down along the line joining the lower ends of the white triangles. The white side of the point comes to the front and becomes Ded Moroz’s long beard.'),
      check: bi('Верх фигуры теперь прямой, а от него вниз свисает белый треугольник бороды, острый конец которого смотрит вниз.', 'The top of the figure is now straight, and the white triangle of the beard hangs down from it with its point toward the bottom.'),
      mistakes: [{ do: [mountain({ line: O1(P.frac('bottom', 3, 4), P.frac('top', 3, 4)), moving: P.now(0.5, 0.65), layers: 'all' })], why: bi('Крыша ушла назад, и бороды спереди не видно. Разверните её и сложите вперёд, на шубу, чтобы белая сторона легла сверху.', 'The roof went behind, so there is no beard on the front. Unfold it and fold it forward onto the coat so that the white side lies on top.') }],
    },
    {
      do: [mountain({ line: O1(P.frac('top', 5, 8), P.paper(0.75, 0.375)), moving: P.now(0.26, 0.49), layers: 'all' }), mountain({ line: O1(P.frac('bottom', 5, 8), P.paper(0.75, 0.125)), moving: P.now(0.74, 0.49), layers: 'all' })],
      say: bi('Отогните верхние углы назад, примерно на четверть ширины фигуры. Верх станет округлым, как шапка, и над бородой появятся плечи.', 'Fold the top corners back by about a quarter of the figure’s width. The top becomes rounded like a fur hat, and shoulders appear above the beard.'),
      check: bi('Дед Мороз стоит высокой фигурой в длинной шубе до пола, сверху у него округлая шапка, а на груди белая борода.', 'Ded Moroz stands as a tall figure in a long coat down to the floor, with a rounded hat on top and a white beard on his chest.'),
      mistakes: [{ do: [valley({ line: O1(P.frac('top', 5, 8), P.paper(0.75, 0.375)), moving: P.now(0.26, 0.49), layers: 'all' }), valley({ line: O1(P.frac('bottom', 5, 8), P.paper(0.75, 0.125)), moving: P.now(0.74, 0.49), layers: 'all' })], why: bi('Уголки сложены вперёд и легли поверх бороды. Отогните их назад, за фигуру, чтобы борода осталась целой.', 'The corners were folded forward over the beard. Fold them back behind the figure so that the beard stays whole.') }],
    },
  ],
  expect: {
    flat: { silhouette: [[0.25, -0.25], [0.25, 0.375], [0.375, 0.5], [0.625, 0.5], [0.75, 0.375], [0.75, -0.25]], tol: 0.01 },
  },
};

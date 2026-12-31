// Fold-and-cut snowflake from a hexagon, a course model of package P2 (module 4, lesson origami.snowflakes).
// Checked by the P2 reference simulator and the P0 kernel.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, mountain, unfold, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const snowflakeCutHexagon: ModelDef = {
  id: 'origami.model.snowflake-cut-hexagon',
  title: bi('Снежинка одним резом: шестиугольник', 'Snowflake by cutting: hexagon'),
  blurb: bi('Шестиугольник складывается в клин из двенадцати слоёв, и три прямых реза дают шестилучевую снежинку.', 'A hexagon is folded into a wedge of twelve layers, and three straight cuts give a six-point snowflake.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса как практика складывания с разрезом: последовательность складок задаёт симметрию снежинки, а прямые резы — её узор. Теорема об одном разрезе разбирается в модуле 16.', 'Designed for the course as fold-and-cut practice: the folding sequence sets the snowflake’s symmetry and the straight cuts set its pattern. The fold-and-cut theorem is covered in module 16.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['snowflake', 'cut', 'hexagon', 'window'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.hexagon-from-square', 'origami.fold-and-cut-practice', 'origami.mountain'],
  },
  paper: { shape: 'hexagon', sizeCm: [15, 30], front: 'paper.white', back: 'paper.white', kinds: ['printer', 'kami'], cuts: true },
  difficulty: 1,
  minutes: 8,
  designNote: bi('Шестиугольник складывается в клин двенадцатой части: пополам, на трети и ещё раз пополам, так что каждый рез повторяется двенадцать раз с отражением. Первый рез идёт от угла шестиугольника к точке на двух третях пути от центра к середине стороны, и при развёртке получается правильная шестиконечная звезда; второй делает вырез на конце каждого луча, третий вырезает отверстие в середине. Бумажные снежинки из сложенного листа — общее народное ремесло, а эта последовательность резов составлена для курса. В базе Гилада Аарони (giladorigami.com) по запросу «snowflake» нашлись 74 записи, и ни одна из них не отмечена как модель с резами (проверка 31.12.2026).', 'The hexagon is folded into a twelfth-part wedge: in half, into thirds and in half again, so every cut is repeated twelve times with reflection. The first cut runs from a corner of the hexagon to the point two thirds of the way from the centre to the middle of an edge, and the unfolded result is a regular six-pointed star; the second notches the end of every point and the third cuts a hole in the middle. Paper snowflakes from a folded sheet are a common folk craft, and this sequence of cuts was composed for the course. Gilad Aharoni’s database (giladorigami.com) returns 74 entries for “snowflake”, and none of them is marked as using cuts (checked 31.12.2026).'),
  steps: [
    {
      do: [valley({ line: O2(P.corner('v1'), P.corner('v5')), moving: P.corner('v1') })],
      say: bi('Положите шестиугольник белой стороной вверх и сложите его пополам, совместив верхний правый угол с нижним правым. Получилась трапеция в два слоя, длинной стороной вверх.', 'Lay the hexagon white side up and fold it in half, bringing the upper right corner onto the lower right one. The result is a two-layer trapezoid with its long side at the top.'),
      check: bi('Длинная сторона трапеции проходит через два противоположных угла шестиугольника, и все углы верхней половины легли на углы нижней.', 'The long side of the trapezoid runs through two opposite corners of the hexagon, and every corner of the upper half lies on a corner of the lower half.'),
    },
    {
      do: [valley({ line: O2(P.corner('v0'), P.corner('v4')), moving: P.corner('v0') })],
      say: bi('Сложите правую треть трапеции вперёд так, чтобы правый угол лёг на нижний левый. Сгиб пройдёт от середины длинной стороны к нижнему правому углу.', 'Fold the right third of the trapezoid forward so that the right corner lies on the lower left one. The fold runs from the middle of the long side to the lower right corner.'),
      check: bi('Правая треть лежит поверх средней, и её края совпадают с краями средней трети.', 'The right third lies on top of the middle third, and its edges match the middle third’s edges.'),
    },
    {
      do: [mountain({ line: O2(P.corner('v3'), P.corner('v5')), moving: P.corner('v3') })],
      say: bi('Левую треть сложите назад, за модель, так, чтобы её угол лёг на нижний правый угол. Получился равносторонний треугольник в шесть слоёв.', 'Fold the left third back, behind the model, so that its corner lies on the lower right corner. The result is an equilateral triangle six layers thick.'),
      check: bi('Треугольник ровный, все три стороны равны, и ни один слой не выступает за его края.', 'The triangle is even, its three sides are equal, and no layer sticks out past its edges.'),
      mistakes: [{ do: [mountain({ line: O2(P.corner('v3'), P.center()), moving: P.corner('v3') })], why: bi('Левый угол сложен назад только до центра, и вместо треугольника получилась трапеция с прямым левым краем. Угол нужно вести дальше, до нижнего правого угла, тогда все стороны треугольника выровняются.', 'The left corner was folded back only as far as the centre, so the shape is a trapezoid with a straight left edge instead of a triangle. Take the corner further, to the lower right corner, so that all sides of the triangle line up.') }],
    },
    {
      do: [valley({ line: O2(P.corner('v5'), P.corner('v4')), moving: P.corner('v5'), layers: 'all' })],
      say: bi('Сложите треугольник пополам, совместив два нижних угла. Получился узкий клин в двенадцать слоёв, и его острый угол приходится на центр будущей снежинки.', 'Fold the triangle in half, bringing the two lower corners together. The result is a narrow wedge twelve layers thick, and its sharp corner falls at the centre of the snowflake.'),
      check: bi('Клин прямоугольный: прямой угол лежит у середины прежней стороны, а острый угол приходится на центр шестиугольника.', 'The wedge has a right angle at the middle of the former side and its sharp corner at the centre of the hexagon.'),
    },
    {
      do: [cut({ line: O1(P.corner('v4'), P.paper(0.5, 0.2113)), keep: P.center() })],
      say: bi('Отметьте на сгибе, который идёт от центра к середине стороны, точку на двух третях его длины, считая от центра. Разрежьте все слои по прямой от угла клина, который был углом шестиугольника, до этой точки и отложите отрезанный треугольник.', 'On the fold that runs from the centre to the middle of an edge, mark the point two thirds of the way from the centre. Cut through all the layers in a straight line from the corner of the wedge that was a corner of the hexagon to this point, and set the cut-off triangle aside.'),
      check: bi('Клин стал острее, а его наружный край идёт косо от угла к сгибу.', 'The wedge is now sharper, and its outer edge runs at a slant from the corner to the fold.'),
      mistakes: [{ do: [cut({ line: O1(P.corner('v4'), P.paper(0.5, 0.0886)), keep: P.center() })], why: bi('Рез доведён почти до края, и от сгиба почти ничего не отрезано. Лучи снежинки выйдут широкими и короткими; рез должен заканчиваться на двух третях пути от центра.', 'The cut runs almost to the edge, so very little is cut away from the fold. The snowflake’s points will be short and wide; the cut must end two thirds of the way from the centre.') }],
    },
    {
      do: [cut({ line: O1(P.paper(0.28, 0.1189), P.paper(0.283750000000, 0.103793377769)), keep: P.center() })],
      say: bi('Вторым резом срежьте кончик у угла клина: начните на сгибе чуть ниже угла и ведите ножницы косо к только что сделанному краю.', 'With the second cut, trim the tip at the corner of the wedge: start on the fold just below the corner and cut at a slant to the edge you have just made.'),
      check: bi('У угла клина появилась маленькая косая грань, из которой после развёртки получится вырез в форме ласточкина хвоста на конце каждого луча.', 'A small slanted edge now sits at the corner of the wedge, and once unfolded it becomes a swallow-tail notch at the end of every point.'),
    },
    {
      do: [cut({ line: O1(P.paper(0.450000000000, 0.413397459622), P.paper(0.500000000000, 0.413397459622)), keep: P.paper(0.500000000000, 0.283493649054) })],
      say: bi('Третьим резом срежьте острый угол клина у центра, по прямой поперёк клина на пятой части его длины.', 'With the third cut, trim the sharp corner of the wedge at the centre, straight across the wedge a fifth of the way along.'),
      check: bi('Острого угла у центра больше нет, и клин заканчивается коротким прямым краем.', 'The sharp corner at the centre is gone, and the wedge ends in a short straight edge.'),
    },
    {
      do: [unfold({ all: true })],
      say: bi('Осторожно разверните все слои.', 'Carefully unfold all the layers.'),
      check: bi('Получилась шестилучевая снежинка с вырезами на концах лучей и шестиугольным отверстием в середине. Все шесть лучей одинаковы.', 'You have a six-point snowflake with notched points and a hexagonal hole in the middle. All six points are the same.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.0375, 0.5217], [0.25, 0.6443], [0.25, 0.8897], [0.28, 0.8811], [0.2875, 0.9114], [0.5, 0.7887], [0.7125, 0.9114], [0.72, 0.8811], [0.75, 0.8897], [0.75, 0.6443], [0.9625, 0.5217], [0.94, 0.5], [0.9625, 0.4783], [0.75, 0.3557], [0.75, 0.1103], [0.72, 0.1189], [0.7125, 0.0886], [0.5, 0.2113], [0.2875, 0.0886], [0.28, 0.1189], [0.25, 0.1103], [0.25, 0.3557], [0.0375, 0.4783], [0.06, 0.5]], tol: 0.01 },
  },
};

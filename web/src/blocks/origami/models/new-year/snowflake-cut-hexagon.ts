// Fold-and-cut snowflake from a hexagon, a course model of package P2 (module 4, lesson origami.snowflakes).
// Uses the straight cut op (requests.md item 7). Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, mountain, unfold, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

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
  paper: { shape: 'hexagon', sizeCm: [15, 30], front: 'paper.white', back: 'paper.white', kinds: ['copy', 'kami'] },
  difficulty: 1,
  minutes: 8,
  designNote: bi('Шестиугольник складывается в клин двенадцатой части: пополам, на трети и ещё раз пополам, так что каждый рез повторяется двенадцать раз с отражением. Первый рез идёт от угла шестиугольника к точке на двух третях пути от центра к середине стороны, и при развёртке получается правильная шестиконечная звезда; второй делает вырез на конце каждого луча, третий вырезает отверстие в середине. Бумажные снежинки из сложенного листа — общее народное ремесло, а эта последовательность резов составлена для курса; в базе Гилада Аарони (giladorigami.com) модели с разрезами не учитываются как оригами, совпадений по запросу «snowflake» с такой последовательностью не найдено; поиск 31.12.2026.', 'The hexagon is folded into a twelfth-part wedge: in half, into thirds and in half again, so every cut is repeated twelve times with reflection. The first cut runs from a corner of the hexagon to the point two thirds of the way from the centre to the middle of an edge, and the unfolded result is a regular six-pointed star; the second notches the end of every point and the third cuts a hole in the middle. Paper snowflakes from a folded sheet are a common folk craft, and this sequence of cuts was composed for the course; a search of Gilad Aharoni’s database (giladorigami.com) for “snowflake” found no model with this sequence; searched 31.12.2026.'),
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
      mistakes: [{ do: [valley({ line: O2(P.corner('v3'), P.corner('v5')), moving: P.corner('v3') })], why: bi('Левая треть сложена вперёд, а не назад. Треугольник получится тот же, но слои лягут в другом порядке, и при резке верхний клапан будет сползать; сложите эту треть назад.', 'The left third was folded forward instead of back. The triangle looks the same, but the layers lie in a different order, and the top flap slides when you cut; fold this third back.') }],
    },
    {
      do: [valley({ line: O2(P.corner('v5'), P.corner('v4')), moving: P.corner('v5'), layers: 'all' })],
      say: bi('Сложите треугольник пополам, совместив два нижних угла. Получился узкий клин в двенадцать слоёв: его острый угол — центр будущей снежинки.', 'Fold the triangle in half, bringing the two lower corners together. The result is a narrow wedge twelve layers thick: its sharp corner is the centre of the snowflake.'),
      check: bi('Клин прямоугольный, прямой угол лежит внизу у середины прежней стороны, а острый угол сверху приходится на центр шестиугольника.', 'The wedge has a right angle at the bottom, at the middle of the former side, and its sharp corner at the top is the centre of the hexagon.'),
    },
    {
      do: [cut({ line: O1(P.corner('v4'), P.on(L.through(P.center(), P.mid('e4')), 0.6667)), keep: P.center() })],
      say: bi('Разрежьте все слои одним прямым резом от нижнего угла клина, который был углом шестиугольника, до точки на две трети пути от центра к середине стороны. Отрезанный кусок отложите.', 'Cut through all the layers in one straight cut from the lower corner of the wedge, which was a corner of the hexagon, to the point two thirds of the way from the centre to the middle of the edge. Set the cut piece aside.'),
      check: bi('Клин стал узким треугольником, и угол, который был углом шестиугольника, остался целым.', 'The wedge has become a narrow triangle, and the corner that was a corner of the hexagon is still whole.'),
      mistakes: [{ do: [cut({ line: O1(P.corner('v4'), P.mid('e4')), keep: P.center() })], why: bi('Рез сделан от угла до середины стороны, то есть по краю клина, и ничего не отрезал. Конец реза должен лежать внутри, на двух третях пути от центра, тогда между лучами появятся впадины.', 'The cut ran from the corner to the middle of the edge, that is, along the edge of the wedge, and removed nothing. Its end must lie inside, two thirds of the way from the centre, so that hollows appear between the points.') }],
    },
    {
      do: [cut({ line: O1(P.on(L.through(P.center(), P.corner('v4')), 0.88), P.on(L.through(P.corner('v4'), P.on(L.through(P.center(), P.mid('e4')), 0.6667)), 0.15)), keep: P.center() })],
      say: bi('Срежьте кончик клина коротким косым резом: начните на сгибе чуть ниже угла и выведите рез на край, к первому резу. Когда снежинку развернут, на конце каждого луча окажется вырез, похожий на ласточкин хвост.', 'Cut off the tip of the wedge with a short slanting cut: start on the fold just below the corner and run the cut out to the edge, towards the first cut. When the snowflake is unfolded, every point ends in a notch like a swallow’s tail.'),
      check: bi('Угол у края клина срезан наискось, и на сгибе срез ближе к центру, чем на краю.', 'The corner at the edge of the wedge is cut off at a slant, and on the fold the cut is closer to the centre than on the edge.'),
    },
    {
      do: [cut({ line: O1(P.on(L.through(P.center(), P.corner('v4')), 0.2), P.on(L.through(P.center(), P.mid('e4')), 0.2)), keep: P.on(L.through(P.center(), P.mid('e4')), 0.5) })],
      say: bi('Срежьте острый угол клина, который приходится на центр: так в середине снежинки появится отверстие.', 'Cut off the sharp corner of the wedge that falls at the centre: this makes a hole in the middle of the snowflake.'),
      check: bi('Угол в центре срезан, а края клина от этого среза до лучей остались целыми.', 'The corner at the centre is cut off, and the wedge’s edges from this cut to the points are whole.'),
    },
    {
      do: [unfold({})],
      say: bi('Осторожно разверните все слои. Получилась шестилучевая снежинка с отверстием в середине.', 'Carefully unfold all the layers. The result is a six-point snowflake with a hole in the middle.'),
      check: bi('У снежинки шесть одинаковых лучей с вырезами на концах, между лучами впадины, а в середине шестиугольное отверстие.', 'The snowflake has six equal points with notched ends, hollows between the points and a hexagonal hole in the middle.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.0375, 0.5217], [0.25, 0.6443], [0.25, 0.8897], [0.28, 0.8811], [0.2875, 0.9114], [0.5, 0.7887], [0.7125, 0.9114], [0.72, 0.8811], [0.75, 0.8897], [0.75, 0.6443], [0.9625, 0.5217], [0.94, 0.5], [0.9625, 0.4783], [0.75, 0.3557], [0.75, 0.1103], [0.72, 0.1189], [0.7125, 0.0886], [0.5, 0.2113], [0.2875, 0.0886], [0.28, 0.1189], [0.25, 0.1103], [0.25, 0.3557], [0.0375, 0.4783], [0.06, 0.5]], tol: 0.01 },
  },
};

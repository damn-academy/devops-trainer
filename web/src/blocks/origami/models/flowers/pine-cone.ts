import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

// A point given across the diagonal from the bottom left corner: u along the diagonal, w across it.
const Q = (u: number, w: number): [number, number] => [(u + w) / Math.SQRT2, (u - w) / Math.SQRT2];
const crease = (a: [number, number], b: [number, number]) => foldUnfold({ line: L.now(a, b), moving: P.corner('bl'), as: 'valley' });
const sixths = [1, 2, 3, 4, 5].map((i) => i / 6);

export const pineCone: ModelDef = {
  id: 'origami.model.pine-cone',
  title: bi('Шишка', 'Pine cone'),
  blurb: bi('Овальная коричневая шишка в ромбах чешуек с коротким черенком наверху.', 'An oval brown pine cone covered with diamond scales and a short stalk on top.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['forest', 'winter'], occasions: ['new-year'],
    sheets: 1, bases: [], techniques: ['origami.grid', 'origami.precrease', 'origami.mountain', 'origami.shaping'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.brown', back: 'paper.kraft', kinds: ['kami', 'kraft'], start: 'colour-up' },
  difficulty: 2,
  minutes: 12,
  designNote: bi(
    'Шишку узнают по чешуйкам, которые покрывают её ромбами, и по овальной форме. Чешуйки дают сетка складок шесть на шесть: модель складывается по диагонали листа, поэтому квадраты сетки встают ромбами. Бока листа отгибаются назад по двум линиям, параллельным диагонали, а оба конца диагонали отгибаются назад поперёк неё; верхний конец сразу выходит обратно коротким черенком. Срезанные складками углы делают силуэт овальным, а в конце модель выгибается по средней линии, и шишка становится выпуклой. В первом проходе шишка была ромбом с перекладиной, и зритель видел в нём самолёт; овал в ромбах чешуек и черенок отличают её от него. Базу моделей Гилада Аарони (giladorigami.com) автоматически проверить не удалось, потому что сайт отклоняет запросы программ; последовательность собрана из стандартных приёмов (сетка, горные складки, лепка), и сверку по названию «Pine cone» нужно повторить вручную в браузере.',
    'A pine cone is recognised by the scales that cover it in diamonds and by its oval shape. The scales come from a six-by-six grid of creases: the model is folded along the diagonal of the sheet, so the squares of the grid stand as diamonds. The sides of the sheet are folded behind along two lines parallel to the diagonal, and both ends of the diagonal are folded behind across it; the top end at once comes back out as a short stalk. The corners trimmed by these folds make the silhouette oval, and at the end the model is bent along its centre line, so the cone becomes convex. In the first pass the pine cone was a diamond with a crossbar, and viewers saw an aeroplane in it; the oval with diamond scales and the stalk tell it apart from one. The Gilad Aharoni database (giladorigami.com) could not be checked automatically, because the site refuses requests from programs; the sequence is built from standard moves (grid, mountain folds, shaping), and the comparison by the title «Pine cone» has to be repeated by hand in a browser.',
  ),
  steps: [
    {
      do: sixths.map((x) => crease([x, -1], [x, 2])),
      say: bi('Положите квадрат коричневой стороной вверх. Наметьте пять вертикальных складок, которые делят лист на шесть равных полос: сложите и разверните по каждой линии.', 'Lay the square brown side up. Make five vertical creases that divide the sheet into six equal strips: fold and unfold along each line.'),
      check: bi('На листе видны пять вертикальных линий на равном расстоянии друг от друга.', 'Five evenly spaced vertical lines show on the sheet.'),
    },
    {
      do: sixths.map((y) => crease([-1, y], [2, y])),
      say: bi('Так же наметьте пять горизонтальных складок.', 'Make five horizontal creases in the same way.'),
      check: bi('Лист расчерчен на клетку шесть на шесть. Если повернуть его углом вверх, клетки станут ромбами чешуек.', 'The sheet is ruled into a six-by-six grid. If you turn it corner up, the squares become the diamonds of the scales.'),
    },
    {
      do: [
        mountain({ line: L.now(Q(0, 0.37), Q(2, 0.37)), moving: P.now(...Q(0.7, 0.6)), layers: 'all' }),
        mountain({ line: L.now(Q(0, -0.37), Q(2, -0.37)), moving: P.now(...Q(0.7, -0.6)), layers: 'all' }),
      ],
      say: bi('Отогните назад левый верхний и правый нижний углы по двум линиям, параллельным диагонали от левого нижнего угла к правому верхнему. Каждая линия проходит через углы клеток примерно посередине между диагональю и углом листа.', 'Mountain-fold the top left and bottom right corners behind along two lines parallel to the diagonal from the bottom left corner to the top right one. Each line runs through corners of the grid squares about halfway between the diagonal and the corner of the sheet.'),
      check: bi('Лист стал широкой полосой вдоль диагонали с прямыми краями.', 'The sheet is now a wide band along the diagonal with straight edges.'),
    },
    {
      do: [mountain({ line: L.now(Q(1.2, -1), Q(1.2, 1)), moving: P.corner('tr'), layers: 'all' })],
      say: bi('Отогните назад через все слои правый верхний конец полосы по линии поперёк диагонали, примерно на седьмую часть её длины от угла.', 'Mountain-fold the top right end of the band behind through all layers along a line across the diagonal, about one seventh of its length from the corner.'),
      check: bi('Правый верхний конец спрятан за моделью и стал прямым краем.', 'The top right end is hidden behind the model and has become a straight edge.'),
    },
    {
      do: [mountain({ line: L.now(Q(1.17, -1), Q(1.17, 1)), moving: P.corner('tr') })],
      say: bi('Отогните спрятанный кончик обратно наружу по линии, которая проходит чуть ниже нового края, чтобы над ним выглянул короткий черенок.', 'Fold the hidden tip back out along a line just below the new edge so that a short stalk peeks out above it.'),
      check: bi('Над прямым краем торчит маленький коричневый треугольник.', 'A small brown triangle sticks out above the straight edge.'),
    },
    {
      do: [mountain({ line: L.now(Q(0.12, -1), Q(0.12, 1)), moving: P.corner('bl'), layers: 'all' })],
      say: bi('Отогните назад через все слои кончик левого нижнего конца, чтобы основание шишки стало тупым.', 'Mountain-fold the tip of the bottom left end behind through all layers so that the base of the cone becomes blunt.'),
      check: bi('Нижний конец срезан коротким прямым краем.', 'The bottom end is cut off by a short straight edge.'),
    },
    {
      do: [rotate({ deg: 45 })],
      say: bi('Поверните модель так, чтобы черенок оказался наверху.', 'Rotate the model so that the stalk is at the top.'),
      check: bi('Шишка стоит, как на картинке результата: коричневый овал в ромбах чешуек и черенок сверху.', 'The cone stands as in the result picture: a brown oval covered with diamond scales and the stalk on top.'),
    },
  ],
  final: {
    shaping: [{ kind: 'bend', line: L.now([0.5, -0.2], [0.5, 1.3]), angle: -40 }],
    view: { yaw: 0, pitch: 15 },
  },
  expect: {
    flat: { silhouette: [[0.1300, 0.1629], [0.1300, 0.8371], [0.2858, 0.9929], [0.3458, 0.9929], [0.5000, 1.1471], [0.6542, 0.9929], [0.7142, 0.9929], [0.8700, 0.8371], [0.8700, 0.1629], [0.6200, -0.0871], [0.3800, -0.0871]], tol: 0.01 },
  },
};

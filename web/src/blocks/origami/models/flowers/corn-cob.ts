import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O2, O3, O4 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

const crease = (a: [number, number], b: [number, number]) => foldUnfold({ line: L.now(a, b), moving: P.corner('bl'), as: 'valley' });

export const cornCob: ModelDef = {
  id: 'origami.model.corn-cob',
  title: bi('Кукурузный початок', 'Ear of corn'),
  blurb: bi('Жёлтый початок в клетку зёрен с зелёными листьями обёртки внизу.', 'A yellow cob with a grid of kernels and green husk leaves at the bottom.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['vegetable', 'autumn', 'colour-change'], occasions: ['table'],
    sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.grid', 'origami.precrease', 'origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.yellow', back: 'paper.green', kinds: ['kami'] },
  difficulty: 2,
  minutes: 12,
  designNote: bi(
    'Кукурузный початок заменил бамбук. Бамбук в первом проходе был зелёной колонной квадратов, которую зритель принимал за лестницу: узлы стебля нужно выделить цветными поясками, а пояски, спрятанные под складками, в модели не видны. Початок узнаётся по жёлтой клетке зёрен и зелёной обёртке, и оба признака получаются на одном листе. Сетка из четырёх вертикальных и четырёх горизонтальных складок, намеченная в начале, после сборки «воздушного змея» ложится на клапаны косой клеткой и показывает ряды зёрен. Короткий конец змея остаётся зелёным, а две горные складки сужают его в острый лист обёртки; длинный конец притупляется складкой назад и становится верхушкой початка. Базу моделей Гилада Аарони (giladorigami.com) автоматически проверить не удалось, потому что сайт отклоняет запросы программ; последовательность собрана из стандартных приёмов (сетка, змей, сужение, смена цвета), и сверку по названию «Corn» нужно повторить вручную в браузере.',
    'The ear of corn replaced the bamboo. In the first pass the bamboo was a green column of squares that viewers took for a staircase: the nodes of the stem have to be marked with coloured bands, and bands hidden under folds do not show in the model. A corn cob is recognised by its yellow grid of kernels and its green husk, and both features come from one sheet. A grid of four vertical and four horizontal creases made at the start falls across the flaps of the kite as a slanting lattice and shows the rows of kernels. The short end of the kite stays green, and two mountain folds narrow it into a pointed husk leaf; the long end is blunted with a fold behind and becomes the tip of the cob. The Gilad Aharoni database (giladorigami.com) could not be checked automatically, because the site refuses requests from programs; the sequence is built from standard moves (grid, kite, narrowing, colour change), and the comparison by the title «Corn» has to be repeated by hand in a browser.',
  ),
  steps: [
    {
      do: [crease([0.2, -1], [0.2, 2]), crease([0.4, -1], [0.4, 2]), crease([0.6, -1], [0.6, 2]), crease([0.8, -1], [0.8, 2])],
      say: bi('Положите квадрат зелёной стороной вверх. Наметьте четыре вертикальные складки, которые делят лист на пять равных полос: сложите и разверните по каждой линии.', 'Lay the square green side up. Make four vertical creases that divide the sheet into five equal strips: fold and unfold along each line.'),
      check: bi('На листе видны четыре вертикальные линии на равном расстоянии друг от друга.', 'Four evenly spaced vertical lines show on the sheet.'),
    },
    {
      do: [crease([-1, 0.2], [2, 0.2]), crease([-1, 0.4], [2, 0.4]), crease([-1, 0.6], [2, 0.6]), crease([-1, 0.8], [2, 0.8])],
      say: bi('Так же наметьте четыре горизонтальные складки.', 'Make four horizontal creases in the same way.'),
      check: bi('Лист расчерчен на клетку пять на пять: это будущие ряды зёрен.', 'The sheet is ruled into a five-by-five grid: these are the future rows of kernels.'),
    },
    {
      do: [foldUnfold({ line: O2(P.corner('br'), P.corner('tl')), moving: P.corner('br'), as: 'valley' })],
      say: bi('Сложите лист пополам по диагонали от левого нижнего угла к правому верхнему и разверните.', 'Fold the sheet in half along the diagonal from the bottom left corner to the top right one and unfold it.'),
      check: bi('Диагональ пересекает клетку по углам квадратиков.', 'The diagonal crosses the grid through the corners of the small squares.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br') }),
        valley({ line: O3(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl') }),
      ],
      say: bi('Загните нижнюю и левую стороны к диагональной складке так, чтобы они легли на неё вплотную.', 'Fold the bottom and the left edge to the diagonal crease so that they lie right along it.'),
      check: bi('Получился «воздушный змей»: жёлтые клапаны в косую клетку закрывают длинный конец, а короткий конец в правом верхнем углу остался зелёным.', 'You have a kite: yellow flaps with a slanting lattice cover the long end, while the short end at the top right stays green.'),
    },
    {
      do: [
        mountain({ line: O3(L.through(P.mid('top'), P.corner('tr')), L.diag('a'), 0), moving: P.mid('top') }),
        mountain({ line: O3(L.through(P.mid('right'), P.corner('tr')), L.diag('a'), 0), moving: P.mid('right') }),
      ],
      say: bi('Отогните назад обе стороны зелёного короткого конца к диагонали, чтобы он стал узким и острым.', 'Mountain-fold both sides of the green short end behind to the diagonal so that it becomes narrow and pointed.'),
      check: bi('Зелёный конец превратился в острый лист.', 'The green end has become a pointed leaf.'),
      mistakes: [{ do: [valley({ line: O3(L.through(P.mid('top'), P.corner('tr')), L.diag('a'), 0), moving: P.mid('top') }), valley({ line: O3(L.through(P.mid('right'), P.corner('tr')), L.diag('a'), 0), moving: P.mid('right') })], why: bi('Стороны сложены вперёд, и зелёный лист закрылся жёлтой стороной. Разверните их и отогните назад.', 'The sides were folded forward, and the green leaf is covered by the yellow side. Unfold them and fold them behind.') }],
    },
    {
      do: [mountain({ line: O4(P.on(L.diag('a'), 0.2 / Math.SQRT2), L.diag('a')), moving: P.corner('bl'), layers: 'all' })],
      say: bi('Отогните назад через все слои кончик длинного конца, чтобы верхушка початка стала тупой.', 'Mountain-fold the tip of the long end behind through all layers so that the top of the cob becomes blunt.'),
      check: bi('Длинный конец срезан коротким прямым краем.', 'The long end is cut off by a short straight edge.'),
    },
    {
      do: [rotate({ deg: 225 })],
      say: bi('Поверните модель так, чтобы зелёный лист оказался внизу.', 'Rotate the model so that the green leaf is at the bottom.'),
      check: bi('Початок стоит, как на картинке результата: жёлтые зёрна сверху и зелёная обёртка снизу.', 'The cob stands as in the result picture: yellow kernels above and the green husk below.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0.2485, 0.6000], [0.4586, 1.1071], [0.6243, 1.1071], [0.8343, 0.6000], [0.5414, -0.1071]], tol: 0.01 },
  },
};

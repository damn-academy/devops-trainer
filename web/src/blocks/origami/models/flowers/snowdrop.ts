// Snowdrop, a course design (package P7, redesigned in the second pass).
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, insideReverse, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O3 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const snowdrop: ModelDef = {
  id: 'origami.model.snowdrop',
  title: bi('Подснежник', 'Snowdrop'),
  blurb: bi('Тонкий зелёный стебель с листом и белой головкой, которая свешивается вбок, как у настоящего подснежника.', 'A thin green stem with a leaf and a white head that hangs to one side, like a real snowdrop.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['flower', 'winter', 'spring'], occasions: ['new-year'],
    sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.precrease', 'origami.kite-base', 'origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.white', back: 'paper.green', kinds: ['kami'], start: 'colour-up' },
  difficulty: 2,
  minutes: 10,
  designNote: bi(
    'Подснежник держится на смене цвета: клапаны «воздушного змея» показывают зелёную изнанку и становятся стеблем, а тупой угол листа остаётся белым и после обратной складки свешивается головкой. Второе сужение складывается назад, поэтому стебель становится тонким и не закрывает белую сторону головки. В первом проходе головку наклоняла обратная складка через клапаны, загнутые назад; движок не мог разложить такие слои по правильную сторону, и модель стояла в списке исключений теста. Теперь линия обратной складки проходит выше концов всех клапанов, и проверка стороны слоёв проходит без исключения. Базу моделей Гилада Аарони (giladorigami.com) автоматически проверить не удалось, потому что сайт отвечает ошибкой 403 на запросы программ; последовательность собрана из стандартных приёмов (змей, сужение, складка пополам, обратная складка), и сверку по названию «Snowdrop» нужно повторить вручную в браузере.',
    'The snowdrop relies on a colour change: the flaps of the kite show the green reverse side and become the stem, while the blunt corner of the sheet stays white and, after a reverse fold, hangs down as the head. The second narrowing is folded behind, so the stem becomes thin and does not cover the white side of the head. In the first pass the head was bent by a reverse fold through flaps folded behind; the engine could not put those layers on the right side, and the model sat on the test\'s list of exceptions. Now the line of the reverse fold runs above the ends of all the flaps, and the layer-side check passes without an exception. The Gilad Aharoni database (giladorigami.com) could not be checked automatically, because the site answers programs with error 403; the sequence is built from standard moves (kite, narrowing, folding in half, reverse fold), and the comparison by the title «Snowdrop» has to be repeated by hand in a browser.',
  ),
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br'), as: 'valley', name: 'axis' })],
      say: bi('Положите квадрат белой стороной вверх и поверните его углом к себе. Сложите его пополам по диагонали от нижнего угла к верхнему и разверните: эта складка станет осью стебля.', 'Lay the square white side up and turn it so that a corner points towards you. Fold it in half along the diagonal from the bottom corner to the top one and unfold it: this crease becomes the axis of the stem.'),
      check: bi('Через лист от угла к углу проходит одна складка, и лист снова лежит плоско белой стороной вверх.', 'One crease runs across the sheet from corner to corner, and the sheet lies flat again, white side up.'),
    },
    {
      do: [valley({ line: O3(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br'), name: 'k1' }), valley({ line: O3(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl'), name: 'k2' })],
      say: bi('Сложите к оси оба нижних края, которые сходятся в нижнем углу: получится «воздушный змей». Клапаны показывают зелёную изнанку, а верхняя часть листа остаётся белой.', 'Fold both lower edges, which meet at the bottom corner, onto the axis: this gives a kite. The flaps show the green reverse side, and the upper part of the sheet stays white.'),
      check: bi('Края клапанов встретились на оси без зазора, внизу фигура зелёная и острая, а наверху белая и широкая.', 'The edges of the flaps meet on the axis without a gap; at the bottom the shape is green and pointed, and at the top it is white and wide.'),
      mistakes: [{ do: [mountain({ line: O3(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br') }), mountain({ line: O3(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl') })], why: bi('Края сложены назад, и спереди не видно зелёного: стебель выйдет белым. Разверните их и сложите вперёд, на белую сторону.', 'The edges were folded behind, so no green shows on the front and the stem will come out white. Unfold them and fold them forward, onto the white side.') }],
    },
    {
      do: [mountain({ line: O3(L.crease('k1'), L.diag('a'), 0), moving: P.on(L.crease('k1'), 0.5), layers: 'all', name: 'n1' }), mountain({ line: O3(L.crease('k2'), L.diag('a'), 0), moving: P.on(L.crease('k2'), 0.5), layers: 'all', name: 'n2' })],
      say: bi('Теперь длинные боковые края змея нужно отогнуть назад, так чтобы они легли на ось с обратной стороны. Сгибайте все слои сразу, начиная от нижнего угла. Змей станет вдвое уже.', 'Now fold the long side edges of the kite behind so that they lie on the axis at the back. Fold all the layers at once, starting from the bottom corner. The kite becomes half as wide.'),
      check: bi('Спереди осталась узкая фигура: внизу зелёный стебель, наверху белый острый угол, а сгибы ушли назад.', 'A narrow shape remains on the front: a green stem below and a white pointed corner above, while the folded parts have gone behind.'),
      mistakes: [{ do: [valley({ line: O3(L.crease('k1'), L.diag('a'), 0), moving: P.on(L.crease('k1'), 0.5), layers: 'all' }), valley({ line: O3(L.crease('k2'), L.diag('a'), 0), moving: P.on(L.crease('k2'), 0.5), layers: 'all' })], why: bi('Края сложены вперёд и закрыли зелёные клапаны изнанкой листа. Разверните их и отогните назад.', 'The edges were folded forward and covered the green flaps with the back of the sheet. Unfold them and fold them behind.') }],
    },
    {
      do: [mountain({ line: L.diag('a'), moving: P.paper(0.6, 0.3), layers: 'all' })],
      say: bi('Сложите модель пополам вдоль оси горой, отогнув правую половину назад.', 'Mountain-fold the model in half along the axis, folding the right half behind.'),
      check: bi('Модель стала вдвое уже: прямой край справа — это ось, зелёный стебель снаружи с обеих сторон.', 'The model is half as wide: the straight edge on the right is the axis, and the green stem is outside on both sides.'),
    },
    {
      do: [insideReverse({ moving: P.now(0.85, 0.92), line: L.now([0.72, 0.72], [0.55, 0.82]) })],
      say: bi('Вогните белую верхушку внутрь обратной складкой. Линия складки идёт от точки на прямом крае, чуть выше концов клапанов, наискосок вниз к открытому краю. Верхушка развернётся между слоями и свесится вниз белой стороной наружу.', 'Inside-reverse fold the white top. The fold line runs from a point on the straight edge, a little above the ends of the flaps, slanting down to the open edge. The top turns round between the layers and hangs down with its white side outside.'),
      check: bi('Белая головка свешивается вниз и вбок от стебля, а внутри неё не видно зелёного края.', 'The white head hangs down and away from the stem, and no green edge shows inside it.'),
      mistakes: [{ do: [valley({ line: L.now([0.72, 0.72], [0.55, 0.82]), moving: P.now(0.85, 0.92), layers: 'all' })], why: bi('Верхушка просто перегнута вперёд, а не вогнута внутрь: головка лежит поверх стебля зелёной стороной. Разверните её, раскройте слои и вдавите верхушку между ними.', 'The top was simply folded forward instead of being reversed inside: the head lies over the stem with its green side showing. Unfold it, open the layers and push the top in between them.') }],
    },
    { do: [rotate({ deg: 45 })], say: bi('Поверните модель так, чтобы стебель стоял вертикально.', 'Turn the model so that the stem stands upright.') },
    {
      do: [valley({ line: L.now([0.25, 0.18], [0.5, 0.33]), moving: P.now(0.39, -0.1), layers: 'all' })],
      say: bi('Сложите нижний конец стебля вверх и влево по наклонной линии, которая пересекает стебель чуть выше четверти его высоты и поднимается вправо. Конец стебля станет узким листом, который отходит от стебля в сторону, противоположную головке.', 'Fold the bottom end of the stem up and to the left along a slanted line that crosses the stem a little above a quarter of its height and rises to the right. The end of the stem becomes a narrow leaf that grows out on the side opposite the head.'),
      check: bi('Подснежник готов: белая головка свешивается с верхушки стебля вправо, а слева от стебля торчит зелёный лист.', 'The snowdrop is finished: the white head hangs from the top of the stem to the right, and a green leaf sticks out to the left of the stem.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0.0412, 0.4565], [0.3063, 0.3151], [0.2031, 0.834], [0.3957, 0.8839], [0.5881, 0.5378], [0.3957, 0.5927], [0.3957, 0.2674], [0.3243, 0.2246]], tol: 0.01 },
  },
};

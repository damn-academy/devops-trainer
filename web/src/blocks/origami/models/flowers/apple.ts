import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O2, O3, O4 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const apple: ModelDef = {
  id: 'origami.model.apple',
  title: bi('Яблоко', 'Apple'),
  blurb: bi('Круглое красное яблоко с косым зелёным листиком над верхушкой.', 'A round red apple with a slanting green leaf above the top.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['fruit', 'colour-change'], occasions: ['children', 'table'],
    sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.red', back: 'paper.green', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  designNote: bi(
    'Яблоко складывается из «воздушного змея». Острый конец змея уходит назад и сразу возвращается наверх по косой линии, поэтому над плодом показывается зелёная изнанка, наклонённая в сторону, как настоящий листик. Нижний конец загибается назад, а четыре угла плода срезаются горными складками, и красный силуэт становится округлым. В первом проходе плод был ромбом с зелёной верхушкой, и зритель принимал его за клубнику; косой листик и скруглённые плечи отличают яблоко от ягоды. Базу моделей Гилада Аарони (giladorigami.com) автоматически проверить не удалось, потому что сайт отклоняет запросы программ; последовательность собрана из стандартных приёмов (змей, горные складки, смена цвета), и сверку по названию «Apple» нужно повторить вручную в браузере.',
    'The apple is folded from a kite. The sharp end of the kite goes behind and at once comes back up along a slanting line, so the green back of the paper shows above the fruit and leans to one side like a real leaf. The bottom end is folded behind, and four mountain folds trim the corners of the fruit, so the red silhouette becomes round. In the first pass the fruit was a diamond with a green top, and viewers took it for a strawberry; the slanting leaf and the rounded shoulders tell the apple apart from a berry. The Gilad Aharoni database (giladorigami.com) could not be checked automatically, because the site refuses requests from programs; the sequence is built from standard moves (kite, mountain folds, colour change), and the comparison by the title «Apple» has to be repeated by hand in a browser.',
  ),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('br'), P.corner('tl')), moving: P.corner('br'), as: 'valley' })],
      say: bi('Положите квадрат зелёной стороной вверх, сложите его пополам по диагонали от левого нижнего угла к правому верхнему и разверните.', 'Lay the square green side up, fold it in half along the diagonal from the bottom left corner to the top right one and unfold it.'),
      check: bi('Через лист проходит одна диагональная складка.', 'One diagonal crease runs across the sheet.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br') }),
        valley({ line: O3(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl') }),
      ],
      say: bi('Загните нижнюю и левую стороны к диагональной складке так, чтобы они легли на неё вплотную.', 'Fold the bottom and the left edge to the diagonal crease so that they lie right along it.'),
      check: bi('Получился «воздушный змей» с длинным концом в левом нижнем углу; сверху видна красная сторона клапанов.', 'You have a kite with its long end at the bottom left; the red side of the flaps faces up.'),
      mistakes: [{ do: [mountain({ line: O3(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br') }), mountain({ line: O3(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl') })], why: bi('Стороны загнуты назад, поэтому спереди осталась одна зелёная изнанка, и плод выйдет зелёным. Разверните их и загните вперёд, к диагонали.', 'The edges were folded behind, so only the green back shows on the front, and the fruit will come out green. Unfold them and fold them forward to the diagonal.') }],
    },
    {
      do: [mountain({ line: O4(P.on(L.diag('a'), 1 / Math.SQRT2), L.diag('a')), moving: P.corner('tr'), layers: 'all' })],
      say: bi('Отогните назад через все слои короткий конец змея по линии, которая пересекает диагональ посередине и стоит к ней под прямым углом.', 'Mountain-fold the short end of the kite behind through all layers along a line that crosses the diagonal at its middle at a right angle.'),
      check: bi('Короткий конец спрятан за моделью, а верхний край стал прямым.', 'The short end is hidden behind the model, and the top edge is now straight.'),
    },
    {
      do: [mountain({ line: L.now([0.958, 0.409], [0.272, 0.821]), moving: P.corner('tr') })],
      say: bi('Отогните спрятанный конец обратно вверх по косой линии, которая проходит чуть ниже верхнего края и наклонена к нему, так чтобы кончик выглянул над моделью одним боком.', 'Fold the hidden end back up along a slanting line that runs just below the top edge and leans against it, so that the tip peeks out above the model on one side.'),
      check: bi('Над красным краем выступает зелёный треугольник, наклонённый в сторону: это листик.', 'A green triangle leaning to one side sticks out above the red edge: this is the leaf.'),
      mistakes: [{ do: [mountain({ line: L.now([0.95, 0.35], [0.35, 0.95]), moving: P.corner('tr') })], why: bi('Линия прошла параллельно верхнему краю, и листик встал ровно посередине: модель стала похожа на клубнику. Разверните кончик и отогните его по линии, наклонённой к краю.', 'The line ran parallel to the top edge, and the leaf stands right in the middle, so the model looks like a strawberry. Unfold the tip and fold it along a line that leans against the edge.') }],
    },
    {
      do: [mountain({ line: O4(P.on(L.diag('a'), 0.5 / Math.SQRT2), L.diag('a')), moving: P.corner('bl'), layers: 'all' })],
      say: bi('Отогните назад длинный нижний конец змея через все слои по линии, которая стоит поперёк диагонали на четверти её длины от угла.', 'Mountain-fold the long bottom end of the kite behind through all layers along a line across the diagonal, a quarter of its length from the corner.'),
      check: bi('Низ модели стал широким и плоским.', 'The bottom of the model is now wide and flat.'),
    },
    {
      do: [
        mountain({ line: L.now([0.894, 0.52], [0.815, 0.337]), moving: P.now(0.97, 0.42), layers: 'all' }),
        mountain({ line: L.now([0.52, 0.894], [0.337, 0.815]), moving: P.now(0.42, 0.97), layers: 'all' }),
      ],
      say: bi('Отогните назад два боковых угла у верхнего края, чтобы плечи яблока стали покатыми.', 'Mountain-fold the two side corners next to the top edge behind so that the shoulders of the apple slope.'),
      check: bi('Верх плода сужается к листику.', 'The top of the fruit narrows towards the leaf.'),
    },
    {
      do: [
        mountain({ line: L.now([0.443, 0.264], [0.611, 0.253]), moving: P.now(0.51, 0.215), layers: 'all' }),
        mountain({ line: L.now([0.264, 0.443], [0.253, 0.611]), moving: P.now(0.215, 0.51), layers: 'all' }),
      ],
      say: bi('Отогните назад два нижних угла, чтобы скруглить донышко.', 'Mountain-fold the two bottom corners behind to round off the base.'),
      check: bi('Красный плод стал почти круглым.', 'The red fruit is now almost round.'),
    },
    {
      do: [rotate({ deg: 45 })],
      say: bi('Поверните модель так, чтобы листик оказался наверху.', 'Rotate the model so that the leaf is at the top.'),
      check: bi('Яблоко стоит, как на картинке результата: красный плод внизу, зелёный листик сверху и чуть сбоку.', 'The apple stands as in the result picture: the red fruit below and the green leaf on top, slightly to one side.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0.2358, 0.5777], [0.3091, 0.7624], [0.4034, 0.7624], [0.4401, 0.8828], [0.8345, 0.7624], [0.8379, 0.7624], [0.9112, 0.5777], [0.8265, 0.3733], [0.7002, 0.2624], [0.4469, 0.2624], [0.3205, 0.3733]], tol: 0.01 },
  },
};

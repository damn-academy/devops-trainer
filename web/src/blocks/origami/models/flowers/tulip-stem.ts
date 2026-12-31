// Tulip on a stem, a course design (second pass of the flower catalogue).
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const tulipStem: ModelDef = {
  id: 'origami.model.tulip-stem',
  title: bi('Тюльпан на стебле', 'Tulip on a stem'),
  blurb: bi('Красная головка тюльпана на зелёном стебле с листом, сложенная из одного двустороннего квадрата.', 'A red tulip head on a green stem with a leaf, folded from one square that is red on one side and green on the other.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['flower', 'tulip', 'spring', 'leaf'], occasions: ['children', 'birthday'],
    sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.precrease', 'origami.kite-base', 'origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.green', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 7,
  designNote: bi(
    'Тюльпан держится на смене цвета. Клапаны «воздушного змея» показывают зелёную изнанку и становятся стеблем, а тупой угол квадрата остаётся красным и становится головкой. Второе сужение складывается назад, поэтому стебель становится тоньше головки, нижний конец стебля поднимается вбок листом, а верхний угол уходит назад, и головка получает ровный край, как у полураскрытого цветка. В первом проходе на этом месте стоял рогоз, которого на просмотре без подписи не узнали. Сверка с базой Гилада Аарони (giladorigami.com) не проведена: сайт отказывает автоматическим запросам, поэтому её нужно сделать вручную перед выпуском.',
    'The tulip relies on a colour change. The flaps of the kite show the green reverse side and become the stem, while the blunt corner of the square stays red and becomes the head. The second narrowing is folded behind, so the stem is narrower than the head; the bottom end of the stem is lifted to the side as a leaf, and the top corner goes behind, giving the head the straight edge of a half-open flower. In the first pass this slot held a cattail, which viewers did not recognise without a caption. The Gilad Aharoni database (giladorigami.com) has not been checked: the site refuses automated requests, so the check must be made by hand before release.',
  ),
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br'), as: 'valley', name: 'axis' })],
      say: bi('Положите квадрат красной стороной вверх и поверните его углом к себе. Сложите его пополам по диагонали от нижнего угла к верхнему и разверните: эта складка станет осью стебля.', 'Lay the square red side up and turn it so that a corner points towards you. Fold it in half along the diagonal from the bottom corner to the top one and unfold it: this crease becomes the axis of the stem.'),
      check: bi('Через лист от угла к углу проходит одна складка, и лист снова лежит плоско красной стороной вверх.', 'One crease runs across the sheet from corner to corner, and the sheet lies flat again, red side up.'),
    },
    {
      do: [valley({ line: O3(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br'), name: 'k1' }), valley({ line: O3(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl'), name: 'k2' })],
      say: bi('Сложите к оси оба нижних края, которые сходятся в нижнем углу: получится «воздушный змей». Клапаны показывают зелёную изнанку, а верхняя часть листа остаётся красной.', 'Fold both lower edges, which meet at the bottom corner, onto the axis: this gives a kite. The flaps show the green reverse side, and the upper part of the sheet stays red.'),
      check: bi('Края клапанов встретились на оси без зазора, внизу фигура зелёная и острая, а наверху красная и широкая.', 'The edges of the flaps meet on the axis without a gap; at the bottom the shape is green and pointed, and at the top it is red and wide.'),
      mistakes: [{ do: [mountain({ line: O3(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br') }), mountain({ line: O3(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl') })], why: bi('Края сложены назад, и спереди не видно зелёного: стебель выйдет красным. Разверните их и сложите вперёд, на красную сторону.', 'The edges were folded behind, so no green shows on the front and the stem will come out red. Unfold them and fold them forward, onto the red side.') }],
    },
    {
      do: [mountain({ line: O3(L.crease('k1'), L.diag('a'), 0), moving: P.on(L.crease('k1'), 0.5), layers: 'all', name: 'n1' }), mountain({ line: O3(L.crease('k2'), L.diag('a'), 0), moving: P.on(L.crease('k2'), 0.5), layers: 'all', name: 'n2' })],
      say: bi('Отогните назад длинные боковые края змея так, чтобы они легли на ось с обратной стороны. Сгибайте все слои сразу, начиная от нижнего угла. Зелёная часть станет вдвое уже и превратится в стебель.', 'Fold the long side edges of the kite behind so that they lie on the axis at the back. Fold all the layers at once, starting from the bottom corner. The green part becomes half as wide and turns into the stem.'),
      check: bi('Внизу остался узкий зелёный стебель, а наверху красный пятиугольник, который шире стебля.', 'A narrow green stem remains at the bottom, and a red pentagon wider than the stem sits at the top.'),
      mistakes: [{ do: [valley({ line: O3(L.crease('k1'), L.diag('a'), 0), moving: P.on(L.crease('k1'), 0.5), layers: 'all' }), valley({ line: O3(L.crease('k2'), L.diag('a'), 0), moving: P.on(L.crease('k2'), 0.5), layers: 'all' })], why: bi('Края сложены вперёд и закрыли зелёные клапаны изнанкой листа. Разверните их и отогните назад.', 'The edges were folded forward and covered the green flaps with the back of the sheet. Unfold them and fold them behind.') }],
    },
    { do: [rotate({ deg: 45 })], say: bi('Поверните модель так, чтобы стебель стоял вертикально, а красная часть была наверху.', 'Turn the model so that the stem stands upright with the red part at the top.') },
    {
      do: [valley({ line: L.now([0.3, 0.2], [0.7, 0.36]), moving: P.now(0.5, -0.1), layers: 'all' })],
      say: bi('Сложите нижний конец стебля вверх и влево по наклонной линии, которая пересекает стебель примерно на четверти его высоты и поднимается вправо. Конец стебля станет листом, который отходит от стебля в сторону.', 'Fold the bottom end of the stem up and to the left along a slanted line that crosses the stem about a quarter of the way up and rises to the right. The end of the stem becomes a leaf that grows out to the side.'),
      check: bi('Слева от стебля торчит острый зелёный лист, а стебель и лист сходятся внизу углом.', 'A pointed green leaf sticks out to the left of the stem, and the stem and the leaf meet at an angle at the bottom.'),
      mistakes: [{ do: [mountain({ line: L.now([0.3, 0.2], [0.7, 0.36]), moving: P.now(0.5, -0.1), layers: 'all' })], why: bi('Конец стебля отогнут назад, и лист оказался за стеблем. Разверните его и сложите вперёд.', 'The end of the stem was folded behind, so the leaf is hidden behind the stem. Unfold it and fold it forward.') }],
    },
    {
      do: [mountain({ line: L.now([0.3, 1.12], [0.7, 1.12]), moving: P.now(0.5, 1.18), layers: 'all' })],
      say: bi('Отогните назад самый кончик красного угла по горизонтальной линии, чтобы верх головки стал ровным, как у полураскрытого тюльпана.', 'Fold the very tip of the red corner behind along a horizontal line so that the top of the head becomes straight, like a half-open tulip.'),
      check: bi('Тюльпан готов: красная головка с ровным верхом сидит на тонком зелёном стебле, а сбоку от стебля торчит лист.', 'The tulip is finished: a red head with a straight top sits on a thin green stem, and a leaf sticks out from the side of the stem.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0.1641, 0.6327], [0.3604, 0.4945], [0.2654, 0.9725], [0.4129, 1.12], [0.5871, 1.12], [0.7346, 0.9725], [0.6053, 0.3221], [0.4102, 0.2441]], tol: 0.01 },
  },
};

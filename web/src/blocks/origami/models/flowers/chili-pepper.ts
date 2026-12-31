import { bi } from '../../../../core/i18n';
import type { ModelDef, Vec2 } from '../../../../engine/fold/types';
import { foldUnfold, mountain, pleat, rotate, valley, weave } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// A chili pepper from two sheets: the pod and the stalk. The pod is a square
// folded into a kite and then narrowed again, so its point is long and slim;
// the blunt corner, folded behind at its tip, shows the green back as the cap.
// A slanting pleat bends the point, two folds behind slim the shoulders, and
// a thin green strip with a hooked end is tucked behind the cap as the stalk.

const SW = 0.035, SL = 0.3;
const STALK: Vec2[] = [[0, 0], [SW, 0], [SW, SL], [0, SL]];
const sp = (x: number, y: number) => P.sheet(1, x, y);

export const chiliPepper: ModelDef = {
  id: 'origami.model.chili-pepper',
  title: bi('Перец чили', 'Chili pepper'),
  blurb: bi(
    'Красный стручок перца чили с широкими плечами, длинным изогнутым кончиком, зелёной шапочкой и загнутой плодоножкой.',
    'A red chili pod with broad shoulders, a long bent point, a green cap and a hooked stalk.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['vegetable', 'colour-change'], occasions: ['table'],
    sheets: 2, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.pleat', 'origami.colour-change'],
  },
  paper: {
    shape: 'square', sizeCm: [15, 25], front: 'paper.red', back: 'paper.green', kinds: ['kami'],
    sheets: [
      { shape: 'square' },
      { shape: 'custom', polygon: STALK, front: 'paper.green', back: 'paper.green', at: [5, 5], rotate: -45 },
    ],
  },
  difficulty: 2,
  minutes: 9,
  designNote: bi(
    'Перец собран из двух листов: стручка и плодоножки. Стручок — квадрат, сложенный «воздушным змеем» и сужённый ещё раз, поэтому его кончик длинный и тонкий; тупой угол, отогнутый на конце назад, показывает зелёную изнанку как шапочку. Косая ступенька изгибает кончик, две складки назад сужают плечи, а тонкая зелёная полоска с загнутым концом, заправленная за шапочку, становится плодоножкой. В первых проходах перец был прямой полосой, и зритель видел в нём карандаш или морковку; широкие плечи, изогнутый кончик и плодоножка отличают его от них. Базу Гилада Аарони (giladorigami.com) автоматически проверить не удалось, потому что сайт отклоняет запросы программ; последовательность собрана из стандартных приёмов, и сверку по названию «Chili pepper» нужно повторить вручную в браузере.',
    'The pepper is made of two sheets: the pod and the stalk. The pod is a square folded into a kite and narrowed once more, so its point is long and slim; the blunt corner, folded behind at its tip, shows the green back as the cap. A slanting pleat bends the point, two folds behind slim the shoulders, and a thin green strip with a hooked end, tucked behind the cap, becomes the stalk. In the earlier passes the pepper was a straight strip, and viewers saw a pencil or a carrot in it; the broad shoulders, the bent point and the stalk tell it apart from them. The Gilad Aharoni database (giladorigami.com) could not be checked automatically, because the site refuses requests from programs; the sequence is built from standard moves, and the comparison by the title «Chili pepper» has to be repeated by hand in a browser.',
  ),
  steps: [
    { do: [foldUnfold({ line: O2(P.corner('br'), P.corner('tl')), moving: P.corner('br'), as: 'valley' })], say: bi(
      'Положите квадрат зелёной стороной вверх. Сложите его пополам по диагонали от левого нижнего угла к правому верхнему и разверните: эта складка станет осью перца.',
      'Lay the square green side up. Fold it in half along the diagonal from the bottom left corner to the top right one, then unfold: this crease becomes the axis of the pepper.',
    ), check: bi('Посередине листа видна одна диагональная складка.', 'One diagonal crease runs across the sheet.') },
    { do: [valley({ line: O3(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br') }), valley({ line: O3(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl') })], say: bi(
      'Совместите нижний и левый края с осевой складкой: получится «воздушный змей» с красными клапанами.',
      'Fold the bottom and left edges onto the axis crease: this gives a kite with red flaps.',
    ), check: bi('Края встретились на оси, у фигуры острый угол слева внизу.', 'The edges meet on the axis, and the shape has a sharp corner at the bottom left.') },
    { do: [valley({ line: O3(L.through(P.corner('bl'), P.now(1, 0.4142)), L.diag('a'), 0), moving: P.now(0.6, 0.27) }), valley({ line: O3(L.through(P.corner('bl'), P.now(0.4142, 1)), L.diag('a'), 0), moving: P.now(0.27, 0.6) })], say: bi(
      'Ещё раз совместите с осью края клапанов у острого угла: кончик станет длинным и тонким.',
      'Fold the edges of the flaps at the sharp corner onto the axis once more: the point becomes long and slim.',
    ), check: bi('Острый угол сузился вдвое, у верхнего угла остался зелёный треугольник.', 'The sharp corner is half as wide, and a green triangle remains at the top corner.') },
    { do: [mountain({ line: L.now([0.72, 1.0], [1.0, 0.72]), moving: P.corner('tr') })], say: bi(
      'Отогните назад самый кончик зелёного угла: шапочка перца станет тупой.',
      'Fold the very tip of the green corner behind: the cap of the pepper becomes blunt.',
    ), check: bi('Зелёный угол срезан ровной линией поперёк оси.', 'The green corner is cut off by a straight line across the axis.') },
    { do: [pleat({ lineA: L.now([0.1719, 0.5948], [0.6281, 0.2052]), lineB: L.now([0.2452, 0.6681], [0.6348, 0.2119]), moving: P.corner('bl'), layers: 'all' })], say: bi(
      'Заложите поперёк оси, чуть ближе к острому кончику, косую ступеньку через все слои: долину и сразу за ней гору, разведённые с одного края шире, чем с другого. Кончик изогнётся.',
      'Make a slanting pleat through all the layers across the axis, a little closer to the sharp point: a valley with a mountain right after it, wider apart at one edge than at the other. The point bends.',
    ), check: bi('Кончик стручка отклонился от оси.', 'The point of the pod turns away from the axis.') },
    { do: [mountain({ line: L.now([0.45, 0.2], [1, 0.75]), moving: P.now(0.99, 0.66), layers: 'all' })], say: bi(
      'Отогните назад боковой угол стручка у шапочки по линии, параллельной оси.',
      'Fold the side corner of the pod near the cap behind along a line parallel to the axis.',
    ), check: bi('С одной стороны плечо стручка стало ровнее.', 'On one side the shoulder of the pod is straighter.') },
    { do: [mountain({ line: L.now([0.2, 0.45], [0.75, 1]), moving: P.now(0.66, 0.99), layers: 'all' })], say: bi(
      'Так же отогните назад второй боковой угол: плечи стручка станут уже.',
      'Fold the second side corner behind in the same way: the shoulders of the pod become slimmer.',
    ), check: bi('Стручок одинаково сужен с обеих сторон.', 'The pod is slimmed equally on both sides.') },
    { do: [valley({ line: L.through(sp(SW, SL - 0.08), sp(0, SL - 0.08 - SW)), moving: sp(SW / 2, SL - 0.002) })], say: bi(
      'Возьмите тонкую зелёную полоску и загните её конец под 45 градусов: получится плодоножка с крючком.',
      'Take the thin green strip and fold its end at 45 degrees: this gives a stalk with a hook.',
    ), check: bi('Полоска повернула под прямым углом у конца.', 'The strip turns at a right angle near its end.') },
    { do: [weave({ piece: sp(SW / 2, 0.03), to: P.now(0.82, 0.82), under: true })], say: bi(
      'Подложите плодоножку под зелёную шапочку так, чтобы она выходила из середины шапочки вдоль оси. Её можно приклеить.',
      'Slide the stalk under the green cap so that it comes out of the middle of the cap along the axis. You can glue it in place.',
    ), check: bi('Из шапочки выходит загнутая плодоножка.', 'A hooked stalk comes out of the cap.') },
    { do: [rotate({ deg: -45 })], say: bi('Поверните модель так, чтобы ось лежала горизонтально, а плодоножка была справа.', 'Rotate the model so that the axis lies horizontally with the stalk on the right.') },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0.335, 0.4094], [0.6111, 0.3545], [0.9386, 0.3545], [0.9386, 0.5138], [1.037, 0.5138], [1.037, 0.4338], [1.072, 0.4338], [1.072, 0.5138], [1.037, 0.5488], [0.9386, 0.5488], [0.9386, 0.7081], [0.6111, 0.7081], [0.3545, 0.657], [0.3531, 0.6392], [-0.1375, 0.6973], [0.3368, 0.4316]], tol: 0.01 } },
};

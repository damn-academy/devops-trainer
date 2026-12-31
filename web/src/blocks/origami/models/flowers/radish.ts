import { bi } from '../../../../core/i18n';
import type { ModelDef, Vec2 } from '../../../../engine/fold/types';
import { mountain, rotate, valley, weave } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

// A radish from three sheets: the root, the leaves and the tail. The root is
// a red square standing on a corner, with the other three corners folded
// behind, so it is a round ball with a point at the bottom. The leaves are a
// long green strip with pointed ends, folded in the middle into a V and
// tucked behind the top of the root. The tail is a thin white strip tucked
// behind the bottom point.

const LL = 1.6, LW = 0.15;
const TW = 0.03, TL = 0.8;
const T70 = Math.tan((70 * Math.PI) / 180);
const TAIL: Vec2[] = [[0, 0], [TW, 0], [TW, TL], [0, TL]];
const LEAVES: Vec2[] = [[0, 0], [LL, 0], [LL, LW], [0, LW]];
const lp = (x: number, y: number) => P.sheet(1, x, y);

export const radish: ModelDef = {
  id: 'origami.model.radish',
  title: bi('Редиска', 'Radish'),
  blurb: bi(
    'Круглая красная редиска с двумя длинными зелёными листьями и тонким белым хвостиком.',
    'A round red radish with two long green leaves and a thin white tail.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['vegetable'], occasions: ['children'],
    sheets: 3, bases: [], techniques: ['origami.valley', 'origami.mountain'],
  },
  paper: {
    shape: 'square', sizeCm: [15, 25], front: 'paper.red', back: 'paper.white', kinds: ['kami'], start: 'colour-up',
    sheets: [
      { shape: 'square' },
      { shape: 'custom', polygon: LEAVES, front: 'paper.green', back: 'paper.green', at: [-3, 4] },
      { shape: 'custom', polygon: TAIL, front: 'paper.white', back: 'paper.white', at: [3, -1.5] },
    ],
  },
  difficulty: 2,
  minutes: 8,
  designNote: bi(
    'Редиска собрана из трёх листов: корнеплода, листьев и хвостика. Корнеплод — красный квадрат, поставленный на угол, у которого три других угла отогнуты назад, поэтому он круглый с острым низом. Листья — длинная зелёная полоска с заострёнными концами, сложенная посередине буквой V и заправленная за верх корнеплода. Хвостик — тонкая белая полоска, заправленная за нижний угол. Во втором проходе редиска была красным «змеем» с зелёной верхушкой, и зритель видел в ней клубнику; круглый корнеплод, высокие листья и хвостик отличают её от клубники и морковки. Базу Гилада Аарони (giladorigami.com) автоматически проверить не удалось, потому что сайт отклоняет запросы программ; модель собрана из простейших складок, и сверку по названию «Radish» нужно повторить вручную в браузере.',
    'The radish is made of three sheets: the root, the leaves and the tail. The root is a red square standing on a corner, with the other three corners folded behind, so it is round with a pointed bottom. The leaves are a long green strip with pointed ends, folded in the middle into a V and tucked behind the top of the root. The tail is a thin white strip tucked behind the bottom corner. In the second pass the radish was a red kite with a green top, and viewers saw a strawberry in it; the round root, the tall leaves and the tail tell it apart from a strawberry and a carrot. The Gilad Aharoni database (giladorigami.com) could not be checked automatically, because the site refuses requests from programs; the model is built from the simplest folds, and the comparison by the title «Radish» has to be repeated by hand in a browser.',
  ),
  steps: [
    { do: [mountain({ line: L.now([1 - 0.28, 1], [1, 1 - 0.28]), moving: P.corner('tr') })], say: bi(
      'Положите красный квадрат красной стороной вверх и поверните его углом к себе. Отогните верхний угол назад примерно на четверть диагонали.',
      'Lay the red square red side up and turn it so that a corner points towards you. Fold the top corner behind by about a quarter of the diagonal.',
    ), check: bi('Верхний угол срезан ровной линией.', 'The top corner is cut off by a straight line.') },
    { do: [mountain({ line: L.now([1 - 0.28, 0], [1, 0.28]), moving: P.corner('br') })], say: bi(
      'Так же отогните назад правый угол.',
      'Fold the right corner behind in the same way.',
    ), check: bi('Справа квадрат тоже срезан.', 'The right side of the square is cut off as well.') },
    { do: [mountain({ line: L.now([0, 1 - 0.28], [0.28, 1]), moving: P.corner('tl') })], say: bi(
      'Отогните назад левый угол: корнеплод станет круглым, а нижний угол останется острым.',
      'Fold the left corner behind: the root becomes round, and the bottom corner stays pointed.',
    ), check: bi('Корнеплод похож на круг с острым низом.', 'The root looks like a circle with a pointed bottom.') },
    { do: [
      mountain({ line: L.now([0.62, 1], [0.79, 0.93]), moving: P.now(0.72, 0.995), layers: 'all' }),
      mountain({ line: L.now([1, 0.62], [0.93, 0.79]), moving: P.now(0.995, 0.72), layers: 'all' }),
    ], say: bi(
      'Отогните назад два маленьких уголка по сторонам от верхнего среза: плечи корнеплода скруглятся.',
      'Fold the two small corners on both sides of the top cut behind: the shoulders of the root become round.',
    ), check: bi('Верх корнеплода такой же круглый, как бока.', 'The top of the root is as round as its sides.') },
    { do: [
      mountain({ line: L.through(lp(0, LW / 2), lp(0.12, 0)), moving: lp(0.002, 0.002) }),
      mountain({ line: L.through(lp(LL, LW / 2), lp(LL - 0.12, 0)), moving: lp(LL - 0.002, 0.002) }),
    ], say: bi(
      'Возьмите длинную зелёную полоску и отогните назад нижние уголки на обоих её концах.',
      'Take the long green strip and fold the bottom corners at both of its ends behind.',
    ), check: bi('Оба конца полоски скошены снизу.', 'Both ends of the strip slope at the bottom.') },
    { do: [
      mountain({ line: L.through(lp(0, LW / 2), lp(0.12, LW)), moving: lp(0.002, LW - 0.002), layers: 'all' }),
      mountain({ line: L.through(lp(LL, LW / 2), lp(LL - 0.12, LW)), moving: lp(LL - 0.002, LW - 0.002), layers: 'all' }),
    ], say: bi(
      'Отогните назад верхние уголки на обоих концах: концы полоски заострятся, как листья.',
      'Fold the top corners at both ends behind: the ends of the strip become pointed, like leaves.',
    ), check: bi('Оба конца полоски острые.', 'Both ends of the strip are pointed.') },
    { do: [valley({ line: L.through(lp(LL / 2 - LW / (2 * T70), 0), lp(LL / 2 + LW / (2 * T70), LW)), moving: lp(LL - 0.2, LW / 2) })], say: bi(
      'Перегните полоску посередине по косой складке под 70 градусов к её длине: две половины разойдутся узкой буквой V.',
      'Fold the strip in the middle along a slanting fold at 70 degrees to its length: the two halves spread into a narrow V.',
    ), check: bi('Два листа расходятся от сгиба под углом.', 'Two leaves spread from the fold at an angle.') },
    { do: [weave({ piece: lp(LL / 2 - 0.12, LW / 2), to: P.now(0.8, 0.8), rotate: -115, under: true })], say: bi(
      'Подложите листья под верх корнеплода сгибом вниз, так чтобы оба листа поднимались над ним. Листья можно приклеить.',
      'Slide the leaves under the top of the root with the fold down, so that both leaves rise above it. You can glue the leaves in place.',
    ), check: bi('Над корнеплодом поднимаются два длинных листа.', 'Two long leaves rise above the root.') },
    { do: [weave({ piece: P.sheet(2, TW / 2, TL - 0.05), to: P.now(0.12, 0.12), rotate: -45, under: true })], say: bi(
      'Подложите тонкую белую полоску под нижний угол корнеплода, так чтобы она свисала вниз хвостиком.',
      'Slide the thin white strip under the bottom corner of the root, so that it hangs down as a tail.',
    ), check: bi('Внизу у редиски тонкий белый хвостик.', 'The radish has a thin white tail at the bottom.') },
    { do: [rotate({ deg: 45 })], say: bi('Поверните модель так, чтобы листья оказались наверху.', 'Rotate the model so that the leaves are at the top.') },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0.5212, -0.2117], [1.0153, 0.2825], [1.0153, 0.6784], [0.7749, 0.9188], [0.6866, 0.9556], [0.8503, 1.4053], [0.8208, 1.5437], [0.7093, 1.4566], [0.5472, 1.0112], [0.3851, 1.4566], [0.2736, 1.5437], [0.2442, 1.4053], [0.397, 0.9853], [0.2375, 0.9188], [-0.0029, 0.6784], [-0.0029, 0.2825], [0.4912, -0.2117], [0.4912, -0.807], [0.5212, -0.807]], tol: 0.01 } },
};

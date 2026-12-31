// Snowdrop, a course design (package P7, redesigned in the second and third passes).
import { bi } from '../../../../core/i18n';
import type { ModelDef, Vec2 } from '../../../../engine/fold/types';
import { mountain, valley, weave } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

// Three sheets: the stem, the leaves and the flower. The stem is a thin green
// strip with two 45-degree folds near its top: the first turns it sideways,
// the second turns its end down, so the flower hangs. The leaves are a green
// strip with pointed ends, folded in the middle into a narrow V and tucked
// behind the foot of the stem. The flower is a small white square standing
// on a corner, with its side corners folded behind into a long drooping bell,
// tucked behind the end of the stem.

const SW = 0.035, SL = 1.0;
const STEM: Vec2[] = [[0, 0], [SW, 0], [SW, SL], [0, SL]];
const LL = 0.8, LW = 0.06;
const LEAVES: Vec2[] = [[0, 0], [LL, 0], [LL, LW], [0, LW]];
const B = 0.24;
const BELL: Vec2[] = [[0, 0], [B, 0], [B, B], [0, B]];
const lp = (x: number, y: number) => P.sheet(1, x, y);
const bp = (x: number, y: number) => P.sheet(2, x, y);

export const snowdrop: ModelDef = {
  id: 'origami.model.snowdrop',
  title: bi('Подснежник', 'Snowdrop'),
  blurb: bi(
    'Подснежник: тонкий зелёный стебель, согнутый наверху, белый колокольчик, который свешивается с него вниз, и два узких листа у основания.',
    'A snowdrop: a thin green stem bent at the top, a white bell hanging down from it and two narrow leaves at the foot.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['flower', 'winter', 'spring'], occasions: ['new-year'],
    sheets: 3, bases: [], techniques: ['origami.valley', 'origami.mountain'],
  },
  paper: {
    shape: 'custom', polygon: STEM, sizeCm: [15, 15], front: 'paper.green', back: 'paper.green', kinds: ['kami'],
    sheets: [
      { shape: 'custom', polygon: STEM },
      { shape: 'custom', polygon: LEAVES, at: [-3, 4] },
      { shape: 'custom', polygon: BELL, front: 'paper.white', back: 'paper.white', at: [3, 4], rotate: 45 },
    ],
  },
  difficulty: 2,
  minutes: 10,
  designNote: bi(
    'Подснежник собран из трёх листов: стебля, листьев и цветка. Стебель — тонкая зелёная полоска с двумя складками под 45 градусов у верхнего конца: первая поворачивает его вбок, вторая опускает конец вниз, поэтому цветок свешивается. Листья — зелёная полоска с заострёнными концами, сложенная посередине узкой буквой V и заправленная за основание стебля. Цветок — маленький белый квадрат, поставленный на угол, у которого боковые углы отогнуты назад, поэтому он становится длинным поникшим колокольчиком; он заправлен за конец стебля. Во втором проходе модель была зелёным зигзагом с белым треугольником, и зритель видел в ней птичью голову или ноту; согнутый стебель, свисающий белый колокольчик и листья у основания дают силуэт подснежника. Базу Гилада Аарони (giladorigami.com) автоматически проверить не удалось, потому что сайт отклоняет запросы программ; модель собрана из простейших складок, и сверку по названию «Snowdrop» нужно повторить вручную в браузере.',
    'The snowdrop is made of three sheets: the stem, the leaves and the flower. The stem is a thin green strip with two 45-degree folds near its top: the first turns it sideways, and the second turns its end down, so the flower hangs. The leaves are a green strip with pointed ends, folded in the middle into a narrow V and tucked behind the foot of the stem. The flower is a small white square standing on a corner, with its side corners folded behind, so it becomes a long drooping bell; it is tucked behind the end of the stem. In the second pass the model was a green zigzag with a white triangle, and viewers saw a bird’s head or a musical note in it; the bent stem, the hanging white bell and the leaves at the foot give the silhouette of a snowdrop. The Gilad Aharoni database (giladorigami.com) could not be checked automatically, because the site refuses requests from programs; the model is built from the simplest folds, and the comparison by the title «Snowdrop» has to be repeated by hand in a browser.',
  ),
  steps: [
    { do: [valley({ line: L.now([0, 0.72], [SW, 0.72 + SW]), moving: P.paper(SW / 2, SL - 0.01) })], say: bi(
      'Положите тонкую зелёную полоску стебля вертикально. Немного ниже верхнего конца загните его вправо складкой под 45 градусов: конец ляжет горизонтально.',
      'Lay the thin green strip of the stem upright. A little below its top end, fold the end to the right along a 45-degree fold: the end lies horizontally.',
    ), check: bi('Стебель наверху повернул вправо под прямым углом.', 'The stem turns right at a right angle at the top.') },
    { do: [valley({ line: L.now([0.2, 0.755], [0.235, 0.72]), moving: P.now(0.27, 0.737) })], say: bi(
      'Недалеко от конца загните горизонтальную часть вниз такой же складкой под 45 градусов: кончик стебля повиснет.',
      'Not far from the end, fold the horizontal part down along another 45-degree fold: the tip of the stem hangs down.',
    ), check: bi('Кончик стебля смотрит вниз.', 'The tip of the stem points down.') },
    { do: [
      mountain({ line: L.through(lp(0, LW / 2), lp(0.1, 0)), moving: lp(0.002, 0.002) }),
      mountain({ line: L.through(lp(LL, LW / 2), lp(LL - 0.1, 0)), moving: lp(LL - 0.002, 0.002) }),
    ], say: bi(
      'Возьмите полоску для листьев и отогните назад нижние уголки на обоих её концах.',
      'Take the strip for the leaves and fold the bottom corners at both of its ends behind.',
    ), check: bi('Оба конца полоски скошены снизу.', 'Both ends of the strip slope at the bottom.') },
    { do: [
      mountain({ line: L.through(lp(0, LW / 2), lp(0.1, LW)), moving: lp(0.002, LW - 0.002), layers: 'all' }),
      mountain({ line: L.through(lp(LL, LW / 2), lp(LL - 0.1, LW)), moving: lp(LL - 0.002, LW - 0.002), layers: 'all' }),
    ], say: bi(
      'Отогните назад верхние уголки на обоих концах: концы заострятся, как листья.',
      'Fold the top corners at both ends behind: the ends become pointed, like leaves.',
    ), check: bi('Оба конца полоски острые.', 'Both ends of the strip are pointed.') },
    { do: [valley({ line: L.through(lp(LL / 2 - LW / (2 * Math.tan((78 * Math.PI) / 180)), 0), lp(LL / 2 + LW / (2 * Math.tan((78 * Math.PI) / 180)), LW)), moving: lp(LL - 0.15, LW / 2) })], say: bi(
      'Перегните полоску посередине по крутой косой складке, почти поперёк: половины разойдутся узкой буквой V.',
      'Fold the strip in the middle along a steep slanting fold, almost straight across: the halves spread into a narrow V.',
    ), check: bi('Два узких листа расходятся от сгиба под небольшим углом.', 'Two narrow leaves spread from the fold at a small angle.') },
    { do: [mountain({ line: L.through(bp(0.38 * B, 0), bp(B, 0.62 * B)), moving: bp(B - 0.003, 0.003) })], say: bi(
      'Поставьте белый квадрат на угол и отогните назад его правый угол по линии, параллельной вертикальной диагонали.',
      'Stand the white square on a corner and fold its right corner behind along a line parallel to the upright diagonal.',
    ), check: bi('Справа квадрат срезан вертикальной линией.', 'The right side of the square is cut off by an upright line.') },
    { do: [mountain({ line: L.through(bp(0, 0.38 * B), bp(0.62 * B, B)), moving: bp(0.003, B - 0.003), layers: 'all' })], say: bi(
      'Так же отогните назад левый угол: получится длинный белый колокольчик.',
      'Fold the left corner behind in the same way: this gives a long white bell.',
    ), check: bi('Колокольчик узкий и заострён сверху и снизу.', 'The bell is narrow and pointed at the top and at the bottom.') },
    { do: [weave({ piece: lp(LL / 2 - 0.06, LW / 2), to: P.now(SW / 2, 0.02), rotate: -78, under: true })], say: bi(
      'Подложите листья под основание стебля сгибом вниз, так чтобы оба листа поднимались по сторонам от стебля. Листья можно приклеить.',
      'Slide the leaves under the foot of the stem with the fold down, so that the leaves rise on both sides of the stem. You can glue them in place.',
    ), check: bi('По сторонам от стебля поднимаются два листа.', 'Two leaves rise on both sides of the stem.') },
    { do: [weave({ piece: bp(0.9 * B, 0.9 * B), to: P.now(0.2175, 0.66), under: true })], say: bi(
      'Подложите колокольчик верхним углом под повисший кончик стебля, так чтобы цветок свешивался вниз. Его можно приклеить.',
      'Slide the bell with its top corner under the hanging tip of the stem, so that the flower hangs down. You can glue it in place.',
    ), check: bi('С согнутого стебля свисает белый колокольчик.', 'A white bell hangs from the bent stem.') },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0.2175, 0.3545], [0.282, 0.419], [0.282, 0.6295], [0.235, 0.6764], [0.235, 0.72], [0.2, 0.755], [0.035, 0.755], [0, 0.72], [0, 0.2466], [-0.0031, 0.261], [-0.0532, 0.3526], [-0.0743, 0.3312], [-0.0564, 0.3136], [-0.0617, 0.2485], [-0.0007, -0.0387], [0.0606, -0.0387], [0.1217, 0.2485], [0.1131, 0.3526], [0.0852, 0.3416], [0.0944, 0.3183], [0.063, 0.261], [0.035, 0.1292], [0.035, 0.72], [0.2, 0.72], [0.2, 0.6764], [0.153, 0.6295], [0.153, 0.419]], tol: 0.01 } },
};

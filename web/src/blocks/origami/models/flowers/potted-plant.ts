// Potted plant, a course design (third pass of the flower catalogue).
import { bi } from '../../../../core/i18n';
import type { ModelDef, Vec2 } from '../../../../engine/fold/types';
import { mountain, valley, weave } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

// Two sheets: the pot and the plant. The pot is an orange square: its bottom
// third folded behind, its top edge folded forward as a brown rim, and its
// lower corners folded behind so that it narrows towards the bottom. The
// plant is a green square folded in half along a diagonal, with both base
// corners folded up beside the middle point, so three pointed leaves fan out;
// it is tucked behind the rim.

const G = 1.05;
const PLANT: Vec2[] = [[0, 0], [G, 0], [G, G], [0, G]];
const gp = (x: number, y: number) => P.sheet(1, x, y);

export const pottedPlant: ModelDef = {
  id: 'origami.model.potted-plant',
  title: bi('Растение в горшке', 'Potted plant'),
  blurb: bi(
    'Оранжевый цветочный горшок с коричневым ободком, из которого поднимаются три острых зелёных листа.',
    'An orange flowerpot with a brown rim and three pointed green leaves rising from it.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['plant', 'pot', 'house'], occasions: ['children', 'table'],
    sheets: 2, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: {
    shape: 'square', sizeCm: [15, 15], front: 'paper.orange', back: 'paper.brown', kinds: ['kami'], start: 'colour-up',
    sheets: [
      { shape: 'square' },
      { shape: 'custom', polygon: PLANT, front: 'paper.green', back: 'paper.green', at: [-3, 4] },
    ],
  },
  difficulty: 1,
  minutes: 7,
  designNote: bi(
    'Модель собрана из двух листов: горшка и растения. Горшок — оранжевый квадрат, у которого нижняя треть отогнута назад, верхний край отогнут вперёд коричневым ободком, а нижние углы отогнуты назад, поэтому горшок сужается книзу. Растение — зелёный квадрат, сложенный пополам по диагонали, у которого оба угла основания подняты к среднему углу, поэтому три острых листа расходятся веером; оно заправлено за ободок. Во втором проходе куст был сплошным зелёным шестиугольником над полосой горшка, и зритель видел в модели торт или миску; ободок, сужающийся горшок и острые листья дают силуэт растения в горшке. Базу Гилада Аарони (giladorigami.com) автоматически проверить не удалось, потому что сайт отклоняет запросы программ; модель собрана из простейших складок, и сверку по названию «Potted plant» нужно повторить вручную в браузере.',
    'The model is made of two sheets: the pot and the plant. The pot is an orange square with its bottom third folded behind, its top edge folded forward as a brown rim and its lower corners folded behind, so the pot narrows towards the bottom. The plant is a green square folded in half along a diagonal, with both base corners raised beside the middle corner, so three pointed leaves fan out; it is tucked behind the rim. In the second pass the bush was a solid green hexagon above the strip of the pot, and viewers saw a cake or a bowl in the model; the rim, the narrowing pot and the pointed leaves give the silhouette of a potted plant. The Gilad Aharoni database (giladorigami.com) could not be checked automatically, because the site refuses requests from programs; the model is built from the simplest folds, and the comparison by the title «Potted plant» has to be repeated by hand in a browser.',
  ),
  steps: [
    { do: [mountain({ line: L.now([0, 0.35], [1, 0.35]), moving: P.paper(0.5, 0.01) })], say: bi(
      'Положите оранжевый квадрат оранжевой стороной вверх и отогните назад нижнюю треть листа.',
      'Lay the orange square orange side up and fold the bottom third of the sheet behind.',
    ), check: bi('Лист стал на треть ниже, его нижний край — ровный сгиб.', 'The sheet is a third lower, and its bottom edge is a straight fold.') },
    { do: [valley({ line: L.now([0, 0.86], [1, 0.86]), moving: P.paper(0.5, 0.99) })], say: bi(
      'Отогните верхний край вперёд узкой полосой: коричневая изнанка станет ободком горшка.',
      'Fold the top edge forward in a narrow strip: the brown back becomes the rim of the pot.',
    ), check: bi('Вдоль верха лежит ровная коричневая полоса.', 'An even brown strip lies along the top.') },
    { do: [mountain({ line: L.now([0.17, 0.35], [0.03, 0.72]), moving: P.now(0.01, 0.37), layers: { top: 2 } })], say: bi(
      'Отогните назад левый нижний угол по косой линии от низа до ободка: горшок сузится книзу.',
      'Fold the bottom left corner behind along a slanting line from the bottom to the rim: the pot narrows towards the bottom.',
    ), check: bi('Левая стенка горшка наклонена, а ободок остался широким.', 'The left wall of the pot slopes, and the rim stays wide.') },
    { do: [mountain({ line: L.now([0.83, 0.35], [0.97, 0.72]), moving: P.now(0.99, 0.37), layers: { top: 2 } })], say: bi(
      'Так же отогните назад правый нижний угол.',
      'Fold the bottom right corner behind in the same way.',
    ), check: bi('Горшок одинаково сужается с обеих сторон.', 'The pot narrows equally on both sides.') },
    { do: [valley({ line: L.through(gp(0, G), gp(G, 0)), moving: gp(G - 0.01, G - 0.01) })], say: bi(
      'Сложите зелёный квадрат пополам по диагонали.',
      'Fold the green square in half along a diagonal.',
    ), check: bi('Получился зелёный треугольник в два слоя.', 'You have a green triangle two layers thick.') },
    { do: [valley({ line: L.through(gp(G / 2, G / 2), gp(0.56 * G, 0)), moving: gp(G - 0.01, 0.002), layers: 'all' })], say: bi(
      'Положите треугольник длинной стороной к себе и поднимите правый угол основания вверх по складке от середины основания, так чтобы он встал рядом с верхним углом.',
      'Lay the triangle with its long side towards you and raise the right base corner along a fold from the middle of the base, so that it stands next to the top corner.',
    ), check: bi('Справа поднялся острый лист.', 'A pointed leaf rises on the right.') },
    { do: [valley({ line: L.through(gp(G / 2, G / 2), gp(0, 0.56 * G)), moving: gp(0.002, G - 0.01), layers: 'all' })], say: bi(
      'Так же поднимите левый угол: три листа разойдутся веером.',
      'Raise the left corner in the same way: three leaves fan out.',
    ), check: bi('Три острых листа расходятся из одной точки.', 'Three pointed leaves spread from one point.') },
    { do: [weave({ piece: gp(G / 2 - 0.06, G / 2 - 0.06), to: P.now(0.5, 0.78), rotate: -135, under: true })], say: bi(
      'Подложите растение под ободок горшка так, чтобы точка, из которой расходятся листья, спряталась за горшком. Растение можно приклеить.',
      'Slide the plant under the rim of the pot so that the point the leaves spread from hides behind the pot. You can glue the plant in place.',
    ), check: bi('Из горшка поднимаются три листа.', 'Three leaves rise from the pot.') },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0.17, 0.35], [0.83, 0.35], [0.97, 0.72], [1, 0.72], [1, 0.86], [0.7098, 0.86], [0.9158, 1.0218], [0.6757, 1.4165], [0.6454, 1.2922], [0.5, 1.4376], [0.3546, 1.2922], [0.3243, 1.4165], [0.0842, 1.0218], [0.2902, 0.86], [0, 0.86], [0, 0.72], [0.03, 0.72]], tol: 0.01 } },
};

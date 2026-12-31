// The crane (orizuru): preliminary base, bird base by two petal folds,
// narrowing, neck and tail by inside reverse folds, the head by a third
// reverse fold, wings down. Traditional; the earliest known picture of a
// paper crane is on a kozuka of about 1591–1593 (Public Paperfolding History
// Project), and the crane is the most classic Japanese model (Wikipedia,
// Orizuru).
//
// Geometry. The preliminary base collapses along both middle lines and the
// diagonal br–tl (the diagonal bl–tr stays flat in the front and back
// panels); turned so that the open end points down, it is the diamond with
// the centre of the sheet at (0.75, 0.6036) and the four corners at the tip
// (0.75, −0.1036). The kite creases of the front panel run from corner bl to
// the paper points (0.5, t) and (t, 0.5), t = (√2 − 1)/2, and the petal hinge
// joins those two points (frame y = 0.3964); the back panel mirrors them from
// corner tr. The bird base is 1.0 high. Narrowing creases run at 11.25° to the centre
// line, start 3 % of the sheet above the leg tip (so the two narrowed flaps
// never touch) and meet the petal edges at (0.6171, 0.5757). The
// neck and tail reverse along lines from (0.75, 0.3) at 22.5° to the narrowed
// edges, below the paper midpoints (y = 0.3964) where the legs join the body,
// so only the leg turns. The wings fold down at the level of the centre of
// the sheet, y = 0.6036.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, foldUnfold, insideReverse, petal, rotate, tag, turnOver, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const t = (Math.SQRT2 - 1) / 2;
const H = L.through(P.mid('left'), P.mid('right'));
const V = L.through(P.mid('bottom'), P.mid('top'));
const KL = L.through(P.corner('bl'), P.paper(0.5, t));
const KR = L.through(P.corner('bl'), P.paper(t, 0.5));
const TOP = L.through(P.paper(0.5, t), P.paper(t, 0.5));
const KL2 = L.through(P.corner('tr'), P.paper(0.5, 1 - t));
const KR2 = L.through(P.corner('tr'), P.paper(1 - t, 0.5));
const TOP2 = L.through(P.paper(0.5, 1 - t), P.paper(1 - t, 0.5));
const NARROW = Math.PI / 16;
// The narrowing creases start 3 % of the sheet above the leg tip, so the two narrowed flaps do not meet there.
const S22 = Math.sin(Math.PI / 8);
const C22 = Math.cos(Math.PI / 8);
const TIP: [number, number] = [0.75, 0.25 - Math.SQRT1_2 / 2];
const HY = 0.25 + (1 - Math.SQRT1_2) / 2;
const NL: [number, number] = [0.75 - (HY - TIP[1]) * Math.tan(NARROW), HY];
const NR: [number, number] = [0.75 + (HY - TIP[1]) * Math.tan(NARROW), HY];
const narrowL = valley({ line: L.now([TIP[0] - 0.03 * S22, TIP[1] + 0.03 * C22], NL), moving: P.now(0.66, 0.2), layers: { top: 2 } });
const narrowR = valley({ line: L.now([TIP[0] + 0.03 * S22, TIP[1] + 0.03 * C22], NR), moving: P.now(0.84, 0.2), layers: { top: 2 } });
const NECK = L.now([0.75, 0.3], [0.67584, 0.26928]);
const WING = L.now([0.616, 0.6036], [0.884, 0.6036]);

export const crane: ModelDef = {
  id: 'origami.model.crane',
  title: bi('Журавлик', 'Crane'),
  blurb: bi('Орицуру, самая известная японская модель: журавль с длинной шеей и крыльями, сложенный из базы «птица».', 'The orizuru, the best-known Japanese model: a crane with a long neck and wings, folded from the bird base.'),
  origin: traditional(
    'Традиционная японская модель. Самое раннее известное изображение бумажного журавля — на рукояти ножа кодзука около 1591–1593 годов; в книге 1797 года журавли уже складываются целыми гирляндами.',
    'A traditional Japanese model. The earliest known picture of a paper crane is on a kozuka knife handle of about 1591–1593; a book of 1797 already folds whole chains of cranes.',
    ['pphp-crane', 'wiki-orizuru'],
  ),
  catalog: {
    category: 'traditional',
    tags: ['crane', 'bird', 'japan', 'senbazuru', 'classic'],
    occasions: ['wedding', 'birthday', 'new-year'],
    sheets: 1,
    bases: ['origami.base.preliminary', 'origami.base.bird'],
    techniques: ['origami.precrease', 'origami.petal-fold', 'origami.inside-reverse', 'origami.turn-over'],
    featured: true,
  },
  paper: { shape: 'square', sizeCm: [7.5, 25], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'washi'] },
  difficulty: 3,
  minutes: 20,
  steps: [
    st(
      [foldUnfold({ line: H, moving: P.corner('tl') }), foldUnfold({ line: V, moving: P.corner('tl') })],
      ['Положите квадрат белой стороной вверх. Сложите его пополам сверху вниз и разверните, затем пополам слева направо и разверните.', 'Lay the square white side up. Fold it in half top to bottom and unfold, then in half left to right and unfold.'],
      ['На листе две средние линии, которые пересекаются в центре.', 'The sheet shows two middle lines crossing at the centre.'],
    ),
    st(turnOver(), ['Переверните лист цветной стороной вверх.', 'Turn the sheet over, coloured side up.']),
    st(
      [foldUnfold({ line: L.diag('a'), moving: P.corner('tl') }), foldUnfold({ line: L.diag('b'), moving: P.corner('tr') })],
      ['Сложите лист по одной диагонали и разверните, затем по другой и разверните.', 'Fold the sheet along one diagonal and unfold, then along the other and unfold.'],
      ['С цветной стороны диагонали лежат впадинами, а средние линии гребнями.', 'Seen from the coloured side, the diagonals are troughs and the middle lines are ridges.'],
    ),
    st(
      collapse({ creases: [{ line: H }, { line: V }, { line: L.diag('b') }], fixed: P.corner('bl') }),
      ['Сведите три угла к нижнему по готовым линиям и прижмите, чтобы получилась предварительная базовая форма.', 'Bring three corners down to the bottom corner along the creases and press flat: this is the preliminary base.'],
      ['Квадрат вдвое меньше по стороне, по два клапана с каждой стороны, все четыре угла листа собрались в одной точке.', 'A square half the side of the sheet, two flaps on each side, with all four corners of the sheet gathered at one point.'],
    ),
    st(rotate({ deg: -45 }), ['Поверните модель так, чтобы открытый конец с четырьмя углами смотрел на вас.', 'Turn the model so that the open end with the four corners points towards you.']),
    st(
      [foldUnfold({ line: KL, moving: P.paper(0.45, 0.03) }), foldUnfold({ line: KR, moving: P.paper(0.03, 0.45) })],
      ['Сложите нижние края переднего клапана к средней линии и разверните.', 'Fold the lower edges of the front flap to the middle line and unfold.'],
      ['На переднем клапане видны две линии от нижнего угла, похожие на воздушного змея.', 'The front flap shows two creases from the bottom corner in the shape of a kite.'],
    ),
    st(
      foldUnfold({ line: TOP, moving: P.paper(0.45, 0.45) }),
      ['Опустите верхний треугольник по верхним концам этих линий и разверните.', 'Fold the top triangle down along the upper ends of those creases and unfold.'],
      ['Поперёк модели прошла горизонтальная линия, которая соединяет концы линий-змея.', 'A level crease now crosses the model and joins the ends of the kite creases.'],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(
      [foldUnfold({ line: KL2, moving: P.paper(0.55, 0.97) }), foldUnfold({ line: KR2, moving: P.paper(0.97, 0.55) })],
      ['На этой стороне так же сложите нижние края к средней линии и разверните.', 'Repeat on this side: fold the lower edges to the middle line and unfold.'],
      ['Линии-змей есть теперь на обоих клапанах.', 'Both flaps now carry the kite creases.'],
    ),
    st(turnOver(), ['Переверните модель обратно.', 'Turn the model back.']),
    st(
      petal({ moving: P.corner('bl'), line: TOP, sides: [KL, KR] }),
      ['Поднимите нижний угол переднего слоя вверх по горизонтальной линии, а его края сложите внутрь по линиям-змею: это складка «лепесток».', 'Lift the bottom corner of the front layer up along the level crease and let its edges fold inwards along the kite creases: this is a petal fold.'],
      ['Спереди длинный ромб, а нижняя половина сзади пока осталась широкой.', 'The front is a tall diamond, while the lower half behind is still wide.'],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(
      petal({ moving: P.corner('tr'), line: TOP2, sides: [KL2, KR2] }),
      ['Сделайте такой же лепесток с этой стороны.', 'Make the same petal fold on this side.'],
      ['Получилась база «птица»: длинный ромб с двумя узкими ногами внизу, которые расходятся по щели посередине.', 'This is the bird base: a tall diamond with two narrow legs at the bottom, split by a slit up the middle.'],
    ),
    st(
      narrowL,
      ['Сложите левый нижний край верхнего слоя к средней линии, чтобы нога стала тоньше.', 'Fold the lower left edge of the top layer to the middle line to make the leg thinner.'],
      ['Левая нижняя часть спереди сузилась, а сгиб дошёл до края верхнего клапана.', 'The lower left part has narrowed in front, and the fold reaches the edge of the upper flap.'],
    ),
    st(
      narrowR,
      ['Так же сложите правый нижний край к средней линии.', 'Fold the lower right edge to the middle line in the same way.'],
      ['Оба края сходятся на средней линии, не заходя друг на друга.', 'Both edges meet on the middle line without overlapping.'],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(narrowL, ['Сузьте левую ногу так же с этой стороны.', 'Narrow the left leg on this side in the same way.'], ['Левая нога узкая с обеих сторон.', 'The left leg is narrow on both sides.']),
    st(narrowR, ['Сузьте и правую ногу.', 'Narrow the right leg too.'], ['Обе ноги узкие и одинаковые с двух сторон.', 'Both legs are narrow and match on both sides.']),
    st(
      [tag('neck', { flapAt: P.now(0.745, 0.1) }), insideReverse({ flap: 'neck', line: NECK, moving: P.now(0.745, 0) })],
      ['Поднимите левую ногу внутренней обратной складкой, и она вывернется вверх между слоями и станет шеей.', 'Raise the left leg with an inside reverse fold: it turns up between the layers and becomes the neck.'],
      ['Шея торчит вверх и влево между двумя слоями тела, а не лежит поверх них.', 'The neck points up and to the left between the two layers of the body, not on top of them.'],
      [[valley({ line: NECK, moving: P.now(0.745, 0) }), 'Нога сложена долиной через все слои и легла поверх тела. Внутренняя обратная складка раскрывает ногу и выворачивает её между слоями тела.', 'The leg was folded as a valley through all the layers and lies on top of the body. An inside reverse fold opens the leg and turns it between the layers of the body.']],
    ),
    st(
      [tag('tail', { flapAt: P.now(0.755, 0.1) }), insideReverse({ flap: 'tail', line: L.now([0.75, 0.3], [0.82416, 0.26928]), moving: P.now(0.755, 0) })],
      ['Так же поднимите правую ногу, из которой выйдет хвост.', 'Raise the right leg in the same way: this is the tail.'],
      ['Шея и хвост поднимаются симметрично по сторонам тела.', 'The neck and the tail rise symmetrically on either side of the body.'],
    ),
    st(
      [tag('head', { flapAt: P.now(0.4834, 0.5613) }), insideReverse({ flap: 'head', line: L.now([0.5799, 0.5349], [0.4483, 0.5087]), moving: P.now(0.4834, 0.5613) })],
      ['Отогните кончик шеи вниз внутренней обратной складкой, чтобы получилась голова.', 'Bend the tip of the neck down with an inside reverse fold: this is the head.'],
      ['Голова смотрит вниз и вперёд, а её слои по-прежнему охватывают шею с двух сторон.', 'The head points down and forwards, and its layers still wrap the neck on both sides.'],
    ),
    st(
      valley({ line: WING, moving: P.corner('bl'), name: 'wing-front' }),
      ['Опустите переднее крыло вниз по линии верха тела.', 'Fold the front wing down along the top of the body.'],
      ['Крыло лежит вниз, а шея и хвост остались стоять.', 'The wing lies down, and the neck and the tail still stand up.'],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(valley({ line: WING, moving: P.corner('tr'), name: 'wing-back' }), ['Опустите второе крыло так же.', 'Fold the second wing down in the same way.'], ['Оба крыла опущены на одну высоту.', 'Both wings are down at the same height.']),
    st(turnOver(), ['Переверните журавля и потяните крылья в стороны, чтобы спина приподнялась.', 'Turn the crane over: pull the wings apart, and the back rises.']),
  ],
  final: {
    shaping: [
      { kind: 'hinge', crease: 'wing-front', angle: 90 },
      { kind: 'hinge', crease: 'wing-back', angle: 90 },
      { kind: 'stand', up: { from: P.mid('bottom'), to: P.center() } },
    ],
    view: { yaw: 30, pitch: 20 },
  },
  expect: {
    flat: {
      silhouette: [[0.4928, 0.4441], [0.4927, 0.4741], [0.5023, 0.5195], [0.5259, 0.5241], [0.6499, 0.4001], [0.6171, 0.5757], [0.6289, 0.604], [0.8711, 0.604], [0.8829, 0.5757], [0.8501, 0.4001], [1.0354, 0.5854], [1.0239, 0.5576], [0.8257, 0.2687], [0.75, 0.3], [0.6743, 0.2687], [0.5158, 0.4998]],
      tol: 0.01,
    },
  },
};

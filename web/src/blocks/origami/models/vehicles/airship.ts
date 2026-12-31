import { bi } from '../../../../core/i18n';
import type { ModelDef, Vec2 } from '../../../../engine/fold/types';
import { mountain, valley, weave } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote, now } from './_kit';

// An airship seen from the side, from three sheets: the envelope, the tail
// fins and the gondola. The envelope is a 3 : 1 strip with its corners folded
// behind: short folds round the nose, long ones taper the tail. The fins are
// a red square folded in half along a diagonal, tucked behind the tail with
// the fold upright, so its two ends stand above and below the tail. The
// gondola is a small navy rectangle with its bottom corners folded in,
// tucked behind the middle of the envelope.

const F = 0.22;
const FIN: Vec2[] = [[0, 0], [F, 0], [F, F], [0, F]];
const GW = 0.22, GH = 0.09;
const GONDOLA: Vec2[] = [[0, 0], [GW, 0], [GW, GH], [0, GH]];

export const airship: ModelDef = {
  id: 'origami.model.airship',
  title: bi('Дирижабль', 'Airship'),
  blurb: bi(
    'Серый дирижабль с тупым носом, сужающейся кормой, красными рулями на хвосте и синей гондолой снизу.',
    'A grey airship with a blunt nose, a tapering tail, red fins at the tail and a navy gondola underneath.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Дирижабль собран из трёх листов: оболочки, хвостового оперения и гондолы. Оболочка — полоска 3 : 1, у которой углы отогнуты назад: короткие складки скругляют нос, длинные сужают корму. Оперение — красный квадрат, сложенный пополам по диагонали и заправленный за хвост сгибом вверх, поэтому его концы выступают над кормой и под ней. Гондола — маленький синий прямоугольник со срезанными нижними углами, заправленный за середину оболочки. Во втором проходе дирижабль был серой полосой без гондолы, и зритель видел в нём ботинок или машину; гондола и рули дают силуэт дирижабля.',
    'The airship is made of three sheets: the envelope, the tail fins and the gondola. The envelope is a 3 : 1 strip with its corners folded behind: short folds round the nose, and long ones taper the tail. The fins are a red square folded in half along a diagonal and tucked behind the tail with the fold upright, so its ends stand out above and below the tail. The gondola is a small navy rectangle with its bottom corners folded in, tucked behind the middle of the envelope. In the second pass the airship was a grey strip without a gondola, and viewers saw a shoe or a car in it; the gondola and the fins give the silhouette of an airship.',
  ),
  catalog: {
    category: 'vehicles', tags: ['aircraft', 'sky'], occasions: ['children'],
    sheets: 3, bases: [], techniques: ['origami.valley', 'origami.mountain'],
  },
  paper: {
    shape: 'rect', ratio: 3, sizeCm: [10, 30], front: 'paper.grey', back: 'paper.silver', kinds: ['kami', 'foil'], start: 'colour-up',
    sheets: [
      { shape: 'rect', ratio: 3 },
      { shape: 'custom', polygon: FIN, front: 'paper.red', back: 'paper.red', at: [1.4, -1] },
      { shape: 'custom', polygon: GONDOLA, front: 'paper.navy', back: 'paper.navy', at: [1.9, -1] },
    ],
  },
  difficulty: 2,
  minutes: 8,
  steps: [
    { do: [
      mountain({ line: now([0, 0.1], [0.12, 0]), moving: P.now(0.002, 0.002) }),
      mountain({ line: now([0, 0.233], [0.12, 0.333]), moving: P.now(0.002, 0.331) }),
    ], say: bi(
      'Положите полоску серой стороной вверх, длинной стороной к себе. Отогните назад оба угла на левом конце короткими косыми складками: нос дирижабля станет тупым и закруглённым.',
      'Lay the strip grey side up, with a long side towards you. Fold both corners at the left end behind with short slanting folds: the nose of the airship becomes blunt and rounded.',
    ), check: bi('Левый конец оболочки скошен сверху и снизу.', 'The left end of the envelope is sloped at the top and at the bottom.') },
    { do: [
      mountain({ line: now([1, 0.13], [0.6, 0]), moving: P.now(0.998, 0.002) }),
    ], say: bi(
      'Отогните назад нижний угол на правом конце по длинной пологой линии, которая начинается чуть правее середины нижнего края.',
      'Fold the bottom corner at the right end behind along a long shallow line that starts a little right of the middle of the bottom edge.',
    ), check: bi('Низ оболочки к правому концу поднимается.', 'The bottom of the envelope rises towards the right end.') },
    { do: [
      mountain({ line: now([1, 0.203], [0.6, 0.333]), moving: P.now(0.998, 0.331), layers: 'all' }),
    ], say: bi(
      'Так же отогните назад верхний угол на правом конце: корма сузится до узкого хвоста.',
      'Fold the top corner at the right end behind in the same way: the stern narrows to a slim tail.',
    ), check: bi('Правый конец оболочки сужается гораздо сильнее левого.', 'The right end of the envelope narrows much more than the left one.') },
    { do: [valley({ line: L.through(P.sheet(1, 0, 0), P.sheet(1, F, F)), moving: P.sheet(1, 0.002, F - 0.01) })], say: bi(
      'Сложите красный квадрат пополам по диагонали: получится треугольник оперения.',
      'Fold the red square in half along a diagonal: this gives the triangle of the fins.',
    ), check: bi('Красный треугольник сложен в два слоя.', 'The red triangle is two layers thick.') },
    { do: [
      valley({ line: L.through(P.sheet(2, 0, 0.04), P.sheet(2, 0.04, 0)), moving: P.sheet(2, 0.003, 0.003) }),
      valley({ line: L.through(P.sheet(2, GW - 0.04, 0), P.sheet(2, GW, 0.04)), moving: P.sheet(2, GW - 0.003, 0.003) }),
    ], say: bi(
      'Загните внутрь два нижних угла синего прямоугольника: низ гондолы скруглится.',
      'Fold the two bottom corners of the navy rectangle in: the bottom of the gondola rounds off.',
    ), check: bi('У гондолы срезаны оба нижних угла.', 'Both bottom corners of the gondola are cut off.') },
    { do: [weave({ piece: P.sheet(1, F / 2 + 0.002, F / 2 - 0.002), to: P.now(0.84, 0.167), rotate: 45, under: true })], say: bi(
      'Подложите оперение под хвост сгибом вверх, прямым углом к концу кормы. Концы сгиба выступят над хвостом и под ним, как рули.',
      'Slide the fins under the tail with the fold upright and the right angle towards the end of the stern. The ends of the fold stand out above and below the tail, like rudders.',
    ), check: bi('Над хвостом и под ним видны красные треугольники рулей.', 'Red triangles of the fins show above and below the tail.') },
    { do: [weave({ piece: P.sheet(2, GW / 2, GH - 0.025), to: P.now(0.45, 0.0), under: true })], say: bi(
      'Подложите гондолу под середину оболочки так, чтобы под ней выступала её скруглённая часть. Верхний край гондолы можно приклеить за оболочкой.',
      'Slide the gondola under the middle of the envelope so that its rounded part hangs below it. You can glue the top edge of the gondola behind the envelope.',
    ), check: bi('Под серединой дирижабля висит синяя гондола.', 'A navy gondola hangs under the middle of the airship.') },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0.12, 0], [0.34, 0], [0.34, -0.025], [0.38, -0.065], [0.52, -0.065], [0.56, -0.025], [0.56, 0], [0.6, 0], [0.8372, 0.0771], [0.8372, 0.0114], [0.9234, 0.0976], [0.9344, 0.1087], [1, 0.13], [1, 0.203], [0.9359, 0.2238], [0.8372, 0.3226], [0.8372, 0.2559], [0.599, 0.3333], [0.1204, 0.3333], [0, 0.233], [0, 0.1]], tol: 0.01 } },
};

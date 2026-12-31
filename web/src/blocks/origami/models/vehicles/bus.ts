import { bi } from '../../../../core/i18n';
import type { ModelDef, Op, Vec2 } from '../../../../engine/fold/types';
import { mountain, valley, weave } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote, now } from './_kit';

// A long yellow bus seen from the side, from three sheets: the body and two
// wheels. The body is a 1 : 0.44 rectangle whose top edge is folded down, so
// the black back of the paper becomes a band of windows under the roof; a
// corner folded behind slopes the windscreen. Each wheel is a small black
// square with its bottom corners folded in, tucked behind the bottom edge of
// the body so that only its rounded lower half shows.

/** Side of a wheel square, in units of the body's length. */
const W = 0.16;
/** How far the bottom corners of a wheel fold in. */
const C = 0.05;
const WHEEL: Vec2[] = [[0, 0], [W, 0], [W, W], [0, W]];

/** The two bottom corners of wheel sheet k fold in, so its lower half rounds off. */
const wheelCorners = (k: number): Op[] => [
  valley({ line: L.through(P.sheet(k, 0, C), P.sheet(k, C, 0)), moving: P.sheet(k, 0.005, 0.005) }),
  valley({ line: L.through(P.sheet(k, W - C, 0), P.sheet(k, W, C)), moving: P.sheet(k, W - 0.005, 0.005) }),
];

export const bus: ModelDef = {
  id: 'origami.model.bus',
  title: bi('Автобус', 'Bus'),
  blurb: bi(
    'Длинный жёлтый автобус с тёмной полосой окон под крышей, скошенным лобовым стеклом и двумя чёрными колёсами.',
    'A long yellow bus with a dark band of windows under the roof, a sloping windscreen and two black wheels.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Автобус собран из трёх листов: корпуса и двух колёс. Корпус — прямоугольник 1 : 0,44, у которого верхний край отогнут вперёд, поэтому чёрная изнанка становится полосой окон под крышей, а уголок, отогнутый назад, скашивает лобовое стекло. Колёса — маленькие чёрные квадраты со срезанными нижними углами, заправленные за нижний край корпуса, поэтому видна только их скруглённая нижняя половина. В первых двух проходах автобус был сплошной полосой без колёс, и зритель видел в нём пенал или ролл; отдельные колёса и окна дают силуэт автобуса.',
    'The bus is made of three sheets: the body and two wheels. The body is a 1 : 0.44 rectangle with its top edge folded forward, so the black back of the paper becomes a band of windows under the roof, and a corner folded behind slopes the windscreen. The wheels are small black squares with their bottom corners folded in, tucked behind the bottom edge of the body, so only their rounded lower half shows. In the first two passes the bus was a plain strip without wheels, and viewers saw a pencil case or a sushi roll in it; separate wheels and the windows give the silhouette of a bus.',
  ),
  catalog: {
    category: 'vehicles', tags: ['car', 'city'], occasions: ['children'],
    sheets: 3, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: {
    shape: 'rect', ratio: 2.27, sizeCm: [20, 30], front: 'paper.yellow', back: 'paper.black', kinds: ['kami'], start: 'colour-up',
    sheets: [
      { shape: 'rect', ratio: 2.27 },
      { shape: 'custom', polygon: WHEEL, front: 'paper.black', back: 'paper.black', at: [1.3, -1] },
      { shape: 'custom', polygon: WHEEL, front: 'paper.black', back: 'paper.black', at: [1.6, -1] },
    ],
  },
  difficulty: 2,
  minutes: 8,
  steps: [
    {
      do: [valley({ line: now([0, 0.34], [1, 0.34]), moving: P.paper(0.5, 0.44) })],
      say: bi(
        'Положите длинный жёлтый прямоугольник жёлтой стороной вверх, длинной стороной к себе. Отогните верхний край вперёд и вниз на четверть высоты листа: чёрная полоса под сгибом станет окнами автобуса, а сам сгиб станет крышей.',
        'Lay the long yellow rectangle yellow side up, with a long side towards you. Fold the top edge forward and down by a quarter of the sheet’s height: the black band under the fold becomes the windows of the bus, and the fold itself becomes the roof.',
      ),
      check: bi('Вдоль всего верха лежит ровная чёрная полоса, а под ней жёлтый борт.', 'An even black band runs along the whole top, with the yellow side below it.'),
    },
    {
      do: [mountain({ line: now([0, 0.2], [0.08, 0.34]), moving: P.now(0.005, 0.335), layers: 'all' })],
      say: bi(
        'Отогните назад левый верхний уголок по косой линии, которая идёт от крыши к левому краю чуть ниже полосы окон. Скошенный край станет лобовым стеклом.',
        'Fold the top left corner behind along a slanting line that runs from the roof to the left edge just below the band of windows. The sloping edge becomes the windscreen.',
      ),
      check: bi('Левый край автобуса наверху скошен, и полоса окон начинается от этого скоса.', 'The left end of the bus slopes at the top, and the band of windows starts from the slope.'),
    },
    {
      do: wheelCorners(1),
      say: bi(
        'Возьмите первый маленький чёрный квадрат и загните внутрь два его нижних угла на треть стороны: низ колеса скруглится.',
        'Take the first small black square and fold its two bottom corners in by a third of the side: the bottom of the wheel rounds off.',
      ),
      check: bi('У квадрата срезаны оба нижних угла, а верхние остались целыми.', 'Both bottom corners of the square are cut off, and the top ones are still whole.'),
    },
    {
      do: wheelCorners(2),
      say: bi('Так же сложите второе колесо из второго квадрата.', 'Fold the second wheel from the second square in the same way.'),
      check: bi('Оба колеса одинаковые.', 'Both wheels are the same.'),
    },
    {
      do: [weave({ piece: P.sheet(1, W / 2, W / 2), to: P.now(0.2, 0), under: true })],
      say: bi(
        'Подложите первое колесо под корпус ближе к переднему, скошенному концу так, чтобы его середина пришлась на нижний край корпуса. Верхняя половина колеса спрячется за бортом, и её можно приклеить.',
        'Slide the first wheel under the body near the front, sloping end so that its middle lies on the bottom edge of the body. The top half of the wheel hides behind the side, and you can glue it there.',
      ),
      check: bi('Из-под борта выглядывает скруглённая нижняя половина колеса.', 'The rounded lower half of the wheel shows below the side.'),
    },
    {
      do: [weave({ piece: P.sheet(2, W / 2, W / 2), to: P.now(0.8, 0), under: true })],
      say: bi(
        'Так же подложите второе колесо ближе к заднему концу автобуса.',
        'Slide the second wheel under the body near the back end of the bus in the same way.',
      ),
      check: bi('Автобус стоит на двух колёсах: одно у лобового стекла, другое у задней стенки.', 'The bus stands on two wheels, one near the windscreen and the other near the back.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0, 0], [0.12, 0], [0.12, -0.03], [0.17, -0.08], [0.23, -0.08], [0.28, -0.03], [0.28, 0], [0.72, 0], [0.72, -0.03], [0.77, -0.08], [0.83, -0.08], [0.88, -0.03], [0.88, 0], [1, 0], [1, 0.34], [0.08, 0.34], [0, 0.2]], tol: 0.01 } },
};

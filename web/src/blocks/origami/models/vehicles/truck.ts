import { bi } from '../../../../core/i18n';
import type { ModelDef, Op, Vec2 } from '../../../../engine/fold/types';
import { pleat, valley, weave } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote, now } from './_kit';

// A lorry seen from the side, from three sheets: the body and two wheels.
// The body is a 2 : 1 rectangle: its top left corner folded down shows the
// black back as the cab window and slopes the windscreen, a narrow pleat
// parts the cab from the cargo box, and a narrow black hem along the bottom
// is the chassis. The wheels are made and tucked in as on the bus.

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

export const truck: ModelDef = {
  id: 'origami.model.truck',
  title: bi('Грузовик', 'Truck'),
  blurb: bi(
    'Синий грузовик с кабиной и чёрным окном спереди, высоким кузовом, чёрной рамой и двумя колёсами.',
    'A blue lorry with a cab and a black window at the front, a tall cargo box, a black chassis and two wheels.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Грузовик собран из трёх листов: корпуса и двух колёс. Корпус — прямоугольник 2 : 1. Левый верхний угол отогнут вперёд, поэтому чёрная изнанка становится окном кабины, а скос — лобовым стеклом. Узкая вертикальная складка-ступенька отделяет кабину от кузова, а узкая подгибка снизу показывает чёрную изнанку и становится рамой. Колёса — маленькие чёрные квадраты со срезанными нижними углами, заправленные за раму. Во втором проходе грузовик был синим прямоугольником со ступенькой, и зритель видел в нём кошелёк или коробку; окно кабины, рама и колёса дают силуэт грузовика.',
    'The truck is made of three sheets: the body and two wheels. The body is a 2 : 1 rectangle. Its top left corner is folded forward, so the black back of the paper becomes the cab window and the slope becomes the windscreen. A narrow vertical pleat parts the cab from the cargo box, and a narrow hem along the bottom shows the black back and becomes the chassis. The wheels are small black squares with their bottom corners folded in, tucked behind the chassis. In the second pass the truck was a blue rectangle with a step, and viewers saw a wallet or a box in it; the cab window, the chassis and the wheels give the silhouette of a truck.',
  ),
  catalog: {
    category: 'vehicles', tags: ['car', 'truck'], occasions: ['children'],
    sheets: 3, bases: [], techniques: ['origami.valley', 'origami.pleat', 'origami.colour-change'],
  },
  paper: {
    shape: 'rect', ratio: 2, sizeCm: [20, 30], front: 'paper.blue', back: 'paper.black', kinds: ['kami'], start: 'colour-up',
    sheets: [
      { shape: 'rect', ratio: 2 },
      { shape: 'custom', polygon: WHEEL, front: 'paper.black', back: 'paper.black', at: [1.3, -1] },
      { shape: 'custom', polygon: WHEEL, front: 'paper.black', back: 'paper.black', at: [1.6, -1] },
    ],
  },
  difficulty: 2,
  minutes: 9,
  steps: [
    {
      do: [pleat({ lineA: now([0.36, 0], [0.36, 0.5]), lineB: now([0.38, 0], [0.38, 0.5]), moving: P.paper(0.9, 0.25), layers: 'all' })],
      say: bi(
        'Положите прямоугольник синей стороной вверх, длинной стороной к себе. Чуть левее трети длины заложите узкую вертикальную складку-ступеньку: сложите долину и сразу за ней гору, сдвинув правую часть влево. Левая часть станет кабиной, правая — кузовом.',
        'Lay the rectangle blue side up, with a long side towards you. A little left of a third of the length, make a narrow vertical pleat: fold a valley with a mountain right after it, moving the right part to the left. The left part becomes the cab, and the right part becomes the cargo box.',
      ),
      check: bi('Поперёк листа идёт узкая ступенька, и кузов немного заходит на кабину.', 'A narrow step runs across the sheet, and the cargo box overlaps the cab a little.'),
    },
    {
      do: [valley({ line: now([0, 0.3], [0.2, 0.5]), moving: P.now(0.005, 0.495) })],
      say: bi(
        'Отогните левый верхний угол кабины вперёд и вниз по косой линии от верхнего края к левому краю, так чтобы получился чёрный треугольник. Он станет окном кабины, а скос — лобовым стеклом.',
        'Fold the top left corner of the cab forward and down along a slanting line from the top edge to the left edge, so that a black triangle appears. It becomes the cab window, and the slope becomes the windscreen.',
      ),
      check: bi('Кабина спереди скошена, а у скоса лежит чёрный треугольник окна.', 'The front of the cab slopes, and a black triangle of the window lies along the slope.'),
    },
    {
      do: [valley({ line: now([0, 0.05], [1, 0.05]), moving: P.now(0.5, 0.01), layers: 'all' })],
      say: bi(
        'Подогните нижний край вперёд узкой полоской, на десятую часть высоты, через все слои. Чёрная полоска станет рамой грузовика.',
        'Fold the bottom edge forward in a narrow strip, a tenth of the height, through all the layers. The black strip becomes the chassis of the truck.',
      ),
      check: bi('Вдоль всего низа идёт ровная чёрная полоска рамы.', 'An even black strip of the chassis runs along the whole bottom.'),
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
      do: [weave({ piece: P.sheet(1, W / 2, W / 2), to: P.now(0.16, 0.05), under: true })],
      say: bi(
        'Подложите первое колесо под кабину так, чтобы его середина пришлась на нижний край рамы. Верхняя половина колеса спрячется за кабиной, и её можно приклеить.',
        'Slide the first wheel under the cab so that its middle lies on the bottom edge of the chassis. The top half of the wheel hides behind the cab, and you can glue it there.',
      ),
      check: bi('Под кабиной выглядывает скруглённая нижняя половина колеса.', 'The rounded lower half of the wheel shows under the cab.'),
    },
    {
      do: [weave({ piece: P.sheet(2, W / 2, W / 2), to: P.now(0.72, 0.05), under: true })],
      say: bi('Так же подложите второе колесо под кузов ближе к заднему краю.', 'Slide the second wheel under the cargo box near the back end in the same way.'),
      check: bi('Грузовик стоит на двух колёсах: одно под кабиной, другое под кузовом.', 'The truck stands on two wheels, one under the cab and the other under the cargo box.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0.64, 0.05], [0.64, 0.02], [0.69, -0.03], [0.75, -0.03], [0.8, 0.02], [0.8, 0.05], [0.96, 0.05], [0.96, 0.5], [0.2, 0.5], [0, 0.3], [0, 0.05], [0.08, 0.05], [0.08, 0.02], [0.13, -0.03], [0.19, -0.03], [0.24, 0.02], [0.24, 0.05]], tol: 0.01 } },
};

import { bi } from '../../../../core/i18n';
import type { ModelDef, Vec2 } from '../../../../engine/fold/types';
import { mountain, valley, weave } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote, now } from './_kit';

// A yellow submarine seen from the side, from four sheets: the hull, the
// conning tower, the periscope and the propeller. The hull is a 4 : 1 strip
// with its corners folded behind along long shallow lines, short ones at the
// bow and longer ones at the stern, so it becomes a cigar; two small folds
// round the tip of the bow. A small tower sits forward of the middle, a thin
// black periscope bent forward rises from it, and a navy square on its corner
// is the propeller at the stern.

const TW = 0.11, TH = 0.1;
const TOWER: Vec2[] = [[0, 0], [TW, 0], [TW, TH], [0, TH]];
const PW = 0.014, PH = 0.2;
const SCOPE: Vec2[] = [[0, 0], [PW, 0], [PW, PH], [0, PH]];
const R = 0.1;
const RUDDER: Vec2[] = [[0, 0], [R, 0], [R, R], [0, R]];

export const submarine: ModelDef = {
  id: 'origami.model.submarine',
  title: bi('Подводная лодка', 'Submarine'),
  blurb: bi(
    'Жёлтая подводная лодка: корпус-сигара со скруглённым носом, маленькая рубка ближе к носу, тонкий загнутый перископ и синий винт на корме.',
    'A yellow submarine: a cigar-shaped hull with a rounded bow, a small tower towards the bow, a thin bent periscope and a navy propeller at the stern.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Лодка собрана из четырёх листов: корпуса, рубки, перископа и винта. Корпус — жёлтая полоска 4 : 1, у которой углы отогнуты назад по длинным пологим линиям: короткие складки у носа, длинные у кормы, поэтому корпус становится сигарой, а две маленькие складки скругляют кончик носа. Маленькая рубка стоит ближе к носу, из неё поднимается тонкий чёрный перископ, загнутый вперёд, а синий квадрат, поставленный на угол, становится винтом на корме. Во втором проходе лодка была полосой с едва заметным уступом, и зритель её не узнал; в третьем проходе у неё был синий киль и высокая рубка посередине, и зритель увидел пароход с трубой. Сигара без ватерлинии, низкая рубка у носа, тонкий перископ и винт отличают лодку от надводного судна.',
    'The submarine is made of four sheets: the hull, the tower, the periscope and the propeller. The hull is a yellow 4 : 1 strip with its corners folded behind along long shallow lines, short ones at the bow and long ones at the stern, so the hull becomes a cigar, and two small folds round the tip of the bow. A small tower stands towards the bow, a thin black periscope bent forward rises from it, and a navy square standing on a corner becomes the propeller at the stern. In the second pass the submarine was a strip with a barely visible step, and viewers did not recognise it; in the third pass it had a navy keel and a tall tower in the middle, and a viewer saw a steamboat with a funnel in it. The cigar without a waterline, the low tower near the bow, the thin periscope and the propeller tell the submarine apart from a surface ship.',
  ),
  catalog: {
    category: 'vehicles', tags: ['boat', 'sea'], occasions: ['children'],
    sheets: 4, bases: [], techniques: ['origami.valley', 'origami.mountain'],
  },
  paper: {
    shape: 'rect', ratio: 4, sizeCm: [7.5, 30], front: 'paper.yellow', back: 'paper.yellow', kinds: ['kami'], start: 'colour-up',
    sheets: [
      { shape: 'rect', ratio: 4 },
      { shape: 'custom', polygon: TOWER, at: [1.3, -1] },
      { shape: 'custom', polygon: SCOPE, front: 'paper.black', back: 'paper.black', at: [1.8, -1] },
      { shape: 'custom', polygon: RUDDER, front: 'paper.navy', back: 'paper.navy', at: [2.2, -1], rotate: 45 },
    ],
  },
  difficulty: 2,
  minutes: 8,
  steps: [
    { do: [mountain({ line: now([0, 0.09], [0.22, 0]), moving: P.now(0.002, 0.002) })], say: bi(
      'Положите жёлтую полоску длинной стороной к себе. Отогните назад нижний угол на левом конце по пологой линии, которая доходит до нижнего края примерно на пятой части длины.',
      'Lay the yellow strip with a long side towards you. Fold the bottom corner at the left end behind along a shallow line that reaches the bottom edge about a fifth of the length from the end.',
    ), check: bi('Нос лодки снизу плавно скошен.', 'The bow slopes gently at the bottom.') },
    { do: [mountain({ line: now([0, 0.16], [0.22, 0.25]), moving: P.now(0.002, 0.248), layers: 'all' })], say: bi(
      'Так же отогните назад верхний угол на левом конце через все слои: нос станет острым.',
      'Fold the top corner at the left end behind in the same way, through all the layers: the bow becomes pointed.',
    ), check: bi('Нос сужается одинаково сверху и снизу.', 'The bow narrows equally at the top and at the bottom.') },
    { do: [mountain({ line: now([1, 0.085], [0.62, 0]), moving: P.now(0.998, 0.002) })], say: bi(
      'Отогните назад нижний угол на правом конце по более длинной линии, которая начинается чуть правее середины нижнего края.',
      'Fold the bottom corner at the right end behind along a longer line that starts a little right of the middle of the bottom edge.',
    ), check: bi('Низ корпуса к корме поднимается.', 'The bottom of the hull rises towards the stern.') },
    { do: [mountain({ line: now([1, 0.165], [0.62, 0.25]), moving: P.now(0.998, 0.248), layers: { top: 2 } })], say: bi(
      'Так же отогните назад верхний угол на правом конце через все слои: корма сузится сильнее носа.',
      'Fold the top corner at the right end behind in the same way, through all the layers: the stern narrows more than the bow.',
    ), check: bi('Корпус похож на сигару, корма тоньше носа.', 'The hull looks like a cigar, with the stern slimmer than the bow.') },
    { do: [mountain({ line: now([0, 0.11], [0.035, 0.0757]), moving: P.now(0.002, 0.09), layers: 'all' }), mountain({ line: now([0, 0.14], [0.035, 0.1757]), moving: P.now(0.002, 0.16), layers: 'all' })], say: bi(
      'Отогните назад два крошечных уголка на самом кончике носа: нос станет круглым.',
      'Fold the two tiny corners at the very tip of the bow behind: the bow becomes round.',
    ), check: bi('Кончик носа скруглён.', 'The tip of the bow is rounded.') },
    { do: [mountain({ line: L.through(P.sheet(1, 0, TH - 0.05), P.sheet(1, 0.05, TH)), moving: P.sheet(1, 0.003, TH - 0.003) })], say: bi(
      'Возьмите маленький прямоугольник для рубки и отогните назад его левый верхний угол: передний край рубки станет покатым.',
      'Take the small rectangle for the tower and fold its top left corner behind: the front edge of the tower slopes.',
    ), check: bi('У рубки скошен один верхний угол.', 'One top corner of the tower is sloped.') },
    { do: [valley({ line: L.through(P.sheet(2, PW, PH - 0.05), P.sheet(2, 0, PH - 0.05 + PW)), moving: P.sheet(2, PW / 2, PH - 0.003) })], say: bi(
      'Возьмите тонкую чёрную полоску для перископа и загните её верхний конец вперёд под 45 градусов: полоска повернёт под прямым углом.',
      'Take the thin black strip for the periscope and fold its top end forward at 45 degrees: the strip turns at a right angle.',
    ), check: bi('Перископ похож на букву Г.', 'The periscope looks like an upside-down L.') },
    { do: [weave({ piece: P.sheet(1, TW / 2, 0.03), to: P.now(0.33, 0.25), under: true })], say: bi(
      'Подложите рубку под корпус на верхнем крае, ближе к носу, скошенным углом вперёд, так чтобы над корпусом выступала её большая часть. Рубку можно приклеить.',
      'Slide the tower under the hull at its top edge, closer to the bow, with the sloped corner forward, so that most of the tower stands above the hull. You can glue the tower in place.',
    ), check: bi('Невысокая рубка стоит ближе к носу.', 'A low tower stands closer to the bow.') },
    { do: [weave({ piece: P.sheet(2, PW / 2, 0.04), to: P.now(0.36, 0.32), under: true })], say: bi(
      'Подложите перископ под рубку так, чтобы он поднимался над ней, а загнутый конец смотрел вперёд.',
      'Slide the periscope under the tower so that it rises above it, with the bent end facing forward.',
    ), check: bi('Над рубкой стоит тонкий перископ, загнутый к носу.', 'A thin periscope bent towards the bow stands above the tower.') },
    { do: [weave({ piece: P.sheet(3, R / 2, R / 2), to: P.now(1.0, 0.125), under: true })], say: bi(
      'Поставьте синий квадрат на угол и подложите его под кончик кормы так, чтобы половина квадрата выступала за корму: это винт.',
      'Stand the navy square on a corner and slide it under the tip of the stern so that half of the square sticks out past the stern: this is the propeller.',
    ), check: bi('На корме виден синий ромб винта.', 'A navy diamond of the propeller shows at the stern.') },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0.22, 0], [0.62, 0], [0.9749, 0.0794], [1, 0.0543], [1.0707, 0.125], [1, 0.1957], [0.9749, 0.1706], [0.62, 0.25], [0.385, 0.25], [0.385, 0.32], [0.367, 0.32], [0.367, 0.43], [0.353, 0.444], [0.317, 0.444], [0.317, 0.43], [0.353, 0.43], [0.353, 0.32], [0.325, 0.32], [0.275, 0.27], [0.275, 0.25], [0.22, 0.25], [0.0327, 0.1734], [0, 0.14], [0, 0.11], [0.035, 0.0757]], tol: 0.01 } },
};

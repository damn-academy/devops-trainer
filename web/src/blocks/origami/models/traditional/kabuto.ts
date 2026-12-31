// The samurai helmet (kabuto): a triangle, its side corners folded down to
// the bottom, the flaps folded up and their points turned out as horns, then
// the brim folded up in two folds and the back layer tucked behind. A print of
// 1804–1829 shows it, and diagrams appear in 1914 (Public Paperfolding History
// Project).
//
// Frame after the 45° turn: the triangle has its fold along y = 0.5 and its
// point at (0.5, −0.2071). The side corners fold along y = x + 0.02 and
// y = 1.02 − x to (0.48, −0.1871) and (0.52, −0.1871). The flaps fold up
// along y = 0.1564. The horns fold along the lines from (0.48, 0.1764) to
// (0.4, 0.42) and from (0.52, 0.1764) to (0.6, 0.42). The brim folds at
// y = −0.0253 and then at y = 0.1564.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

// The side corners stop 0.02 short of the bottom corner, so the two flaps lie
// with a hairline gap between them and the horns fold without touching the
// other flap.
const D = 0.02;
const YD = 0.5 - Math.SQRT1_2;
const Y1 = (0.5 + YD + D) / 2;
const YB = (Y1 + YD) / 2;
const BASE = L.now([0, Y1], [1, Y1]);

export const kabuto: ModelDef = {
  id: 'origami.model.kabuto',
  title: bi('Самурайский шлем', 'Samurai helmet'),
  blurb: bi('Японский шлем кабуто с рогами и широким козырьком; из большого листа выходит шлем, который можно надеть.', 'The Japanese kabuto helmet with horns and a broad brim; a large sheet gives a helmet you can wear.'),
  origin: traditional(
    'Шлем изображён на японской гравюре 1804–1829 годов, а схемы его складывания напечатаны в 1914 году.',
    'The helmet appears in a Japanese print of 1804–1829, and diagrams for folding it were printed in 1914.',
    ['pphp-kabuto'],
  ),
  catalog: { category: 'traditional', tags: ['helmet', 'samurai', 'japan', 'wearable'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: { shape: 'square', sizeCm: [15, 50], front: 'paper.white', back: 'paper.navy', kinds: ['kami', 'kraft'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    st(rotate({ deg: 45 }), ['Положите квадрат белой стороной вверх и поверните его углом к себе.', 'Lay the square white side up and turn it with a corner towards you.']),
    st(
      valley({ line: L.diag('b'), moving: P.corner('tr') }),
      ['Сложите лист пополам от верхнего угла к нижнему, чтобы получился треугольник.', 'Fold the sheet in half, top corner to bottom corner, to make a triangle.'],
      ['Сгиб проходит сверху, а острый угол смотрит вниз.', 'The fold runs along the top, and the sharp corner points down.'],
    ),
    st(
      [valley({ line: L.now([0, D], [1, 1 + D]), moving: P.corner('tl') }), valley({ line: L.now([1, D], [0, 1 + D]), moving: P.corner('br') })],
      ['Сложите левый и правый углы вниз к нижнему углу так, чтобы между краями клапанов осталась тонкая щель. Получится квадрат, поставленный на угол.', 'Fold the left and right corners down to the bottom corner, leaving a thin gap between the edges of the flaps. This makes a square standing on a corner.'],
      ['Спереди на квадрате лежат два клапана, и их кончики сходятся внизу.', 'Two flaps lie on the front of the square, and their points meet at the bottom.'],
    ),
    st(
      [valley({ line: BASE, moving: P.now(0.4, 0), layers: { top: 2 } }), valley({ line: BASE, moving: P.now(0.6, 0), layers: { top: 2 } })],
      ['Поднимите нижние кончики обоих клапанов к верхнему углу.', 'Fold the bottom points of both flaps up to the top corner.'],
      ['Спереди лежат два маленьких треугольника, а нижняя половина квадрата осталась гладкой.', 'Two small triangles lie on the front, and the lower half of the square is still smooth.'],
      [[valley({ line: BASE, moving: P.now(0.5, -0.1), layers: 'all' }), 'Вверх сложилась вся нижняя половина вместе с задними слоями. Поднимать нужно только два клапана, а гладкая часть под ними станет козырьком.', 'The whole lower half went up with the back layers. Only the two flaps should go up; the smooth part under them will become the brim.']],
    ),
    st(
      valley({ line: L.now([0.5 - D, Y1 + 0.02], [0.4, 0.4 + D]), moving: P.now(0.465, 0.45), layers: { top: 2 } }),
      ['Отогните верхний кончик левого маленького треугольника наружу и вверх, чтобы получился левый рог.', 'Fold the upper point of the left small triangle outwards and up to make the left horn.'],
      ['Левый рог торчит над левым верхним краем шлема.', 'The left horn sticks out above the upper left edge of the helmet.'],
    ),
    st(
      valley({ line: L.now([0.5 + D, Y1 + 0.02], [0.6, 0.4 + D]), moving: P.now(0.535, 0.45), layers: { top: 2 } }),
      ['Так же отогните кончик правого треугольника, чтобы получился второй рог.', 'Fold the point of the right triangle the same way to make the second horn.'],
      ['Оба рога торчат по бокам и выглядят одинаково.', 'Both horns stick out at the sides and look the same.'],
    ),
    st(
      valley({ line: L.now([0, YB], [1, YB]), moving: P.now(0.5, -0.2), layers: { top: 1 } }),
      ['Сложите нижний угол только переднего слоя вверх, чтобы его кончик коснулся основания рогов.', 'Fold the bottom corner of the front layer only up so that its point touches the base of the horns.'],
      ['Нижний угол переднего слоя лёг треугольником под рогами, а задний слой остался внизу.', 'The front layer’s bottom corner lies as a triangle under the horns, and the back layer stays at the bottom.'],
    ),
    st(
      valley({ line: BASE, moving: P.now(0.5, 0), layers: { top: 2 } }),
      ['Ещё раз сложите эту полосу вверх по линии основания рогов, чтобы получился козырёк.', 'Fold this strip up once more along the line at the base of the horns to make the brim.'],
      ['Козырёк лежит широкой полосой поперёк шлема.', 'The brim lies across the helmet as a broad strip.'],
    ),
    st(
      mountain({ line: BASE, moving: P.now(0.5, -0.15), layers: 'all' }),
      ['Сложите оставшийся внизу задний угол назад горой, чтобы спрятать его внутрь шлема.', 'Mountain fold the back corner left at the bottom behind to tuck it inside the helmet.'],
      ['Внизу ничего не торчит, и шлем можно раскрыть снизу и надеть.', 'Nothing sticks out at the bottom, and the helmet opens from below to be worn.'],
    ),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: {
    flat: { silhouette: [[0.1364, 0.1564], [0.3428, 0.3628], [0.2881, 0.437], [0.4, 0.42], [0.5, 0.52], [0.6, 0.42], [0.7119, 0.437], [0.6572, 0.3628], [0.8636, 0.1564]], tol: 0.01 },
  },
};

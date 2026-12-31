// The inflatable rabbit: the front of a waterbomb (corners up, side corners to
// the centre, top flaps tucked into the pockets), then on the back the two
// flaps folded in so that their outer edges lie on the centre line; their
// corners stick out below the model as the ears, and the model is turned
// upright and blown up. A development of the waterbomb; it first appears in a
// Shanghai book of 1917, whose author does not name the designer (Public
// Paperfolding History Project).
//
// Geometry: the front as in waterbomb.ts gives the hexagon (0.5, 0),
// (0.625, 0.125), (0.625, 0.375), (0.5, 0.5), (0.375, 0.375), (0.375, 0.125).
// On the back each flap folds along the line from the apex (0.5, 0.5) to
// (0.5 ∓ 0.5·tan 22.5°, 0) = (0.2929, 0) and (0.7071, 0); the corners go to
// (0.5, 0.5 − √2/2) = (0.5, −0.2071). The union is turned by 180° about the
// centre of its bounding box (0.5, 0.1464).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, turnOver, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { waterbombBase } from './_bases';
import { st, traditional } from './_kit';

const X0 = 0.5 - 0.5 * Math.tan(Math.PI / 8);
const up = (c: 'tl' | 'tr') => valley({ line: O2(P.corner(c), P.center()), moving: P.corner(c) });
const sideL = valley({ line: L.now([0.375, 0.1], [0.375, 0.4]), moving: P.now(0.3, 0.25) });
const sideR = valley({ line: L.now([0.625, 0.1], [0.625, 0.4]), moving: P.now(0.7, 0.25) });
const topL = valley({ line: L.now([0.385, 0.385], [0.5, 0.385]), moving: P.now(0.47, 0.44), layers: { top: 2 } });
const topR = valley({ line: L.now([0.5, 0.385], [0.615, 0.385]), moving: P.now(0.53, 0.44), layers: { top: 2 } });
const earL = valley({ line: L.now([0.5, 0.5], [X0, 0]), moving: P.now(0.1, 0.03), layers: { top: 2 } });
const earR = valley({ line: L.now([0.5, 0.5], [1 - X0, 0]), moving: P.now(0.9, 0.03), layers: { top: 2 } });

export const waterbombRabbit: ModelDef = {
  id: 'origami.model.waterbomb-rabbit',
  title: bi('Надувной кролик', 'Inflatable rabbit'),
  blurb: bi('Бомбочка с двумя длинными ушами, которую тоже надувают через дырочку.', 'A waterbomb with two long ears, which is also blown up through a hole.'),
  origin: traditional(
    'Традиционная модель, которая развивает водяную бомбочку. Впервые она появляется в шанхайской книге 1917 года, автор которой не называет создателя модели.',
    'A traditional model developed from the waterbomb. It first appears in a Shanghai book of 1917, whose author does not name the designer.',
    ['pphp-blow-up-bunny'],
  ),
  catalog: { category: 'traditional', tags: ['rabbit', 'bunny', 'animal', 'balloon', '3d', 'easter'], occasions: ['children'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.valley', 'origami.turn-over', 'origami.inflate'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.white', back: 'paper.pink', kinds: ['kami', 'printer'] },
  difficulty: 2,
  minutes: 15,
  steps: [
    ...waterbombBase(),
    st(
      [up('tl'), up('tr')],
      ['Поднимите нижние углы переднего слоя к вершине треугольника.', 'Fold the bottom corners of the front layer up to the apex of the triangle.'],
      ['Спереди получился ромб, а задние углы по-прежнему торчат по сторонам.', 'There is a diamond in front, and the back corners still stick out at the sides.'],
    ),
    st(
      [sideL, sideR],
      ['Сложите левый и правый углы ромба к вертикальной середине.', 'Fold the left and right corners of the diamond to the vertical middle.'],
      ['Боковые углы встретились на средней линии.', 'The side corners meet on the middle line.'],
    ),
    st(topL, ['Опустите левый верхний клапан и заправьте его в кармашек боковой складки.', 'Fold the top left flap down and tuck it into the pocket of the side fold.'], ['Левый клапан спрятан в кармашке.', 'The left flap is tucked into its pocket.']),
    st(topR, ['Так же опустите и заправьте правый верхний клапан.', 'Fold down and tuck the top right flap in the same way.'], ['Передняя сторона готова и ничем не отличается от бомбочки.', 'The front is finished and looks exactly like the waterbomb.']),
    st(turnOver(), ['Переверните модель. С этой стороны лежат два больших треугольных клапана.', 'Turn the model over. Two large triangular flaps lie on this side.']),
    st(
      earL,
      ['Сложите левый клапан так, чтобы его наружный край лёг на среднюю линию. Угол клапана выйдет ниже модели.', 'Fold the left flap so that its outer edge lies on the centre line. The corner of the flap comes out below the model.'],
      ['Левый край лежит на средней линии, а угол торчит вниз из-под модели.', 'The left edge lies on the centre line, and the corner sticks down below the model.'],
      [[[valley({ line: L.now([0.5, 0.5], [0.25, 0]), moving: P.now(0.1, 0.03), layers: { top: 2 } })], 'Край клапана не дошёл до средней линии. Ухо выйдет коротким и кривым, поэтому совместите край со средней линией.', 'The edge of the flap stops short of the centre line. The ear comes out short and crooked, so put the edge on the centre line.']],
    ),
    st(
      earR,
      ['Так же сложите правый клапан.', 'Fold the right flap in the same way.'],
      ['Оба угла торчат вниз и сходятся в одной точке. Это уши кролика.', 'Both corners stick down and meet at one point. These are the rabbit’s ears.'],
    ),
    st(rotate({ deg: 180 }), ['Поверните модель ушами вверх. Разведите уши в стороны, найдите отверстие снизу и надуйте кролика.', 'Turn the model so the ears point up. Spread the ears apart, find the hole at the bottom and blow the rabbit up.']),
  ],
  final: { view: { yaw: 30, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0.2929, 0.2929], [0.5, 0.5], [0.7071, 0.2929], [0.625, 0.0947], [0.625, -0.0821], [0.5, -0.2071], [0.375, -0.0821], [0.375, 0.0947]], tol: 0.01 },
  },
};

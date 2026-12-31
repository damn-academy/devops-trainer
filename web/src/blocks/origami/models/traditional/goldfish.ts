// The blow-up goldfish: the front of a waterbomb base is folded like the
// inflatable waterbomb (corners up, sides in, top flaps tucked), and on the
// back the two corners swing up and out past the edges as the tail. The
// model is known from 1974 (Public Paperfolding History Project).
//
// The waterbomb base is the triangle (0, 0), (1, 0), (0.5, 0.5). The front
// becomes the hexagon (0.5, 0), (0.625, 0.125), (0.625, 0.375), (0.5, 0.5),
// (0.375, 0.375), (0.375, 0.125) as in the waterbomb model. After the turn
// over, the back corners fold along the lines from (0.48, 0) and (0.52, 0)
// at 150° and 30° to the bottom edge; the gap of 0.04 between them keeps the
// two tail fins from touching at one point. Their tips end at (0.24, 0.4157)
// and (0.76, 0.4157).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { turnOver, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { waterbombBase } from './_bases';
import { st, traditional } from './_kit';

const C150 = Math.cos((150 * Math.PI) / 180);
const S150 = Math.sin((150 * Math.PI) / 180);
const FIN_L = L.now([0.48, 0], [0.48 + C150, S150]);
const FIN_R = L.now([0.52, 0], [0.52 - C150, S150]);

export const goldfish: ModelDef = {
  id: 'origami.model.goldfish',
  title: bi('Надувная золотая рыбка', 'Blow-up goldfish'),
  blurb: bi('Рыбка, которую надувают, как бумажный шарик: спереди у неё круглое тело, а сзади раскрывается хвост из двух плавников.', 'A fish you blow up like the paper waterbomb: it has a round body in front and a tail of two fins opening at the back.'),
  origin: traditional(
    'Надувная золотая рыбка известна с 1974 года. Она складывается на основе надувной бомбочки, и её автор неизвестен.',
    'The blow-up goldfish is known from 1974. It is folded on the basis of the inflatable waterbomb, and its author is unknown.',
    ['pphp-blow-up-goldfish'],
  ),
  catalog: { category: 'traditional', tags: ['goldfish', 'fish', 'sea', 'animal', 'toy', '3d'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.valley', 'origami.precrease', 'origami.inflate'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.orange', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    ...waterbombBase(),
    st(
      [valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') }), valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') })],
      ['Поднимите нижние углы переднего слоя к вершине треугольника.', 'Fold the bottom corners of the front layer up to the apex of the triangle.'],
      ['Спереди получился ромб, а углы заднего слоя по-прежнему торчат по сторонам.', 'There is a diamond in front, and the corners of the back layer still stick out at the sides.'],
    ),
    st(
      [valley({ line: L.now([0.375, 0.1], [0.375, 0.4]), moving: P.now(0.3, 0.25) }), valley({ line: L.now([0.625, 0.1], [0.625, 0.4]), moving: P.now(0.7, 0.25) })],
      ['Сложите левый и правый углы ромба к вертикальной середине.', 'Fold the left and right corners of the diamond to the vertical middle.'],
      ['Боковые углы встретились на средней линии, и ромб стал узким.', 'The side corners meet on the middle line, and the diamond is now narrow.'],
    ),
    st(
      valley({ line: L.now([0.385, 0.385], [0.5, 0.385]), moving: P.now(0.47, 0.44), layers: { top: 2 } }),
      ['Опустите левый маленький верхний клапан и заправьте его в кармашек боковой складки под ним.', 'Fold the small top left flap down and tuck it into the pocket of the side fold below it.'],
      ['Левый верхний клапан спрятан в кармашке.', 'The top left flap is tucked into its pocket.'],
    ),
    st(
      valley({ line: L.now([0.5, 0.385], [0.615, 0.385]), moving: P.now(0.53, 0.44), layers: { top: 2 } }),
      ['Так же опустите правый верхний клапан и заправьте его в кармашек.', 'Fold the top right flap down in the same way and tuck it into the pocket.'],
      ['Спереди получилось тело рыбки, и ни один уголок не торчит.', 'The front is now the fish’s body, and no corner sticks out.'],
    ),
    st(turnOver(), ['Переверните модель, чтобы сделать хвост из углов задней стороны.', 'Turn the model over to make the tail from the corners of the back.']),
    st(
      [valley({ line: FIN_L, moving: P.now(0.03, 0.01), layers: { top: 2 } }), valley({ line: FIN_R, moving: P.now(0.97, 0.01), layers: { top: 2 } })],
      ['Поднимите оба нижних угла вверх и наружу так, чтобы их кончики вышли за боковые края треугольника. Это хвост из двух плавников.', 'Fold both bottom corners up and outwards so that their points stick out past the sides of the triangle. This is the tail of two fins.'],
      ['Плавники торчат вверх по обе стороны от вершины, а между ними внизу осталась узкая щель.', 'The fins stick up on both sides of the apex, and a narrow gap remains between them at the bottom.'],
      [[[valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') }), valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') })], 'Углы подняты прямо к вершине, как у бомбочки, и хвоста не видно. Их нужно отогнуть наискосок, чтобы кончики вышли за края.', 'The corners went straight to the apex as on the waterbomb, and no tail shows. They must be folded at a slant so that the points stick out past the edges.']],
    ),
  ],
  final: { shaping: [{ kind: 'puff', height: 0.5, dent: 0 }], view: { yaw: 30, pitch: 20 } },
  expect: {
    flat: { silhouette: [[0.1757, 0.1757], [0.24, 0.4157], [0.3043, 0.3043], [0.5, 0.5], [0.6957, 0.3043], [0.76, 0.4157], [0.8243, 0.1757], [0.52, 0], [0.48, 0]], tol: 0.01 },
  },
};

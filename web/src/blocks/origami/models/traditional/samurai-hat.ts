// The samurai hat: the kabuto without horns. A triangle, its side corners
// folded down to the bottom, the flaps folded up to the top, the brim folded
// up in two folds and the back corner tucked behind. Gilad's database lists
// the samurai hat as traditional.
//
// Frame after the 45° turn: the triangle's fold is along y = 0.5 and its
// point at (0.5, −0.2071). The side corners fold along the lines through the
// centre and the paper midpoints of the left and bottom edges, the flaps fold
// up along y = 0.1464, and the brim folds at y = −0.0303 and then at
// y = 0.1464. The finished hat is the triangle (0.1464, 0.1464), (0.5, 0.5),
// (0.8536, 0.1464).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const YD = 0.5 - Math.SQRT1_2;
const Y1 = 0.5 - Math.SQRT2 / 4;
const YB = (Y1 + YD) / 2;
const BASE = L.through(P.mid('left'), P.mid('bottom'));

export const samuraiHat: ModelDef = {
  id: 'origami.model.samurai-hat',
  title: bi('Шапка самурая', 'Samurai hat'),
  blurb: bi('Самый простой бумажный шлем без рогов, который складывается за минуту и надевается на голову, если взять большой лист.', 'The simplest paper helmet without horns, folded in a minute and worn on the head when made from a large sheet.'),
  origin: traditional('База Гилада Ахарони отмечает шапку самурая как традиционную модель. Это упрощённый вариант шлема кабуто, в котором клапаны не отгибают в рога.', 'Gilad Aharoni’s database marks the samurai hat as a traditional model. It is a simpler form of the kabuto helmet in which the flaps are not turned out into horns.', []),
  catalog: { category: 'traditional', tags: ['hat', 'helmet', 'samurai', 'japan', 'wearable'], occasions: ['children', 'party'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: { shape: 'square', sizeCm: [15, 50], front: 'paper.white', back: 'paper.red', kinds: ['kami', 'kraft'] },
  difficulty: 1,
  minutes: 3,
  steps: [
    st(rotate({ deg: 45 }), ['Положите квадрат белой стороной вверх и поверните его углом к себе.', 'Lay the square white side up and turn it with a corner towards you.']),
    st(
      valley({ line: L.diag('b'), moving: P.corner('tr') }),
      ['Сложите лист пополам от верхнего угла к нижнему, чтобы получился треугольник.', 'Fold the sheet in half, top corner to bottom corner, to make a triangle.'],
      ['Сгиб проходит сверху, а острый угол смотрит вниз.', 'The fold runs along the top, and the sharp corner points down.'],
    ),
    st(
      [valley({ line: L.through(P.center(), P.mid('left')), moving: P.corner('tl') }), valley({ line: L.through(P.center(), P.mid('bottom')), moving: P.corner('br') })],
      ['Сложите левый и правый углы вниз к нижнему углу, чтобы получился квадрат.', 'Fold the left and right corners down to the bottom corner to make a square.'],
      ['Получился квадрат, поставленный на угол, и спереди на нём лежат два клапана.', 'The result is a square standing on a corner with two flaps lying on its front.'],
      [[[valley({ line: L.through(P.center(), P.mid('left')), moving: P.corner('tl') })], 'Сложен только левый угол, и шапка выйдет кривой. Правый угол тоже нужно опустить к нижнему углу.', 'Only the left corner was folded, and the hat will come out lopsided. The right corner must also go down to the bottom corner.']],
    ),
    st(
      [valley({ line: BASE, moving: P.now(0.4, 0), layers: { top: 2 } }), valley({ line: BASE, moving: P.now(0.6, 0), layers: { top: 2 } })],
      ['Поднимите нижние кончики обоих клапанов к верхнему углу.', 'Fold the bottom points of both flaps up to the top corner.'],
      ['Спереди лежат два маленьких треугольника, а нижняя половина квадрата осталась гладкой.', 'Two small triangles lie on the front, and the lower half of the square is still smooth.'],
    ),
    st(
      valley({ line: L.now([0, YB], [1, YB]), moving: P.now(0.5, -0.2), layers: { top: 1 } }),
      ['Сложите нижний угол только переднего слоя вверх, чтобы его кончик коснулся основания треугольников.', 'Fold the bottom corner of the front layer only up so that its point touches the base of the triangles.'],
      ['Нижний угол переднего слоя лёг под треугольниками, а задний слой остался внизу.', 'The front layer’s bottom corner lies under the triangles, and the back layer stays at the bottom.'],
      [[valley({ line: L.now([0, YB], [1, YB]), moving: P.now(0.5, -0.2), layers: 'all' }), 'Вверх ушли оба слоя сразу, и спрятать задний угол внутрь будет нечем. Сейчас складывают только передний слой.', 'Both layers went up at once, and nothing is left to tuck the back corner inside. Only the front layer is folded now.']],
    ),
    st(
      valley({ line: BASE, moving: P.now(0.5, 0), layers: { top: 2 } }),
      ['Ещё раз сложите эту полосу вверх по основанию треугольников, чтобы получился козырёк.', 'Fold this strip up once more along the base of the triangles to make the brim.'],
      ['Козырёк лежит широкой полосой поперёк шапки.', 'The brim lies across the hat as a broad strip.'],
    ),
    st(
      mountain({ line: BASE, moving: P.now(0.5, -0.15), layers: 'all' }),
      ['Сложите оставшийся внизу задний угол назад горой, чтобы спрятать его внутрь шапки.', 'Mountain fold the back corner left at the bottom behind to tuck it inside the hat.'],
      ['Внизу ничего не торчит, и шапку можно раскрыть снизу и надеть.', 'Nothing sticks out at the bottom, and the hat opens from below to be worn.'],
    ),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: {
    flat: { silhouette: [[0.1464, 0.1464], [0.5, 0.5], [0.8536, 0.1464]], tol: 0.01 },
  },
};

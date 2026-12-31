// The newspaper hat from a rectangle (A4 proportion √2 : 1). Traditional;
// the hat and the boat folded from it appear in print from 1906 (Public
// Paperfolding History Project).
//
// The sheet lies along x (1 × 0.7071). After the quarter turn it stands
// upright: in the upright frame (u, v), u ∈ [0, 0.7071], v ∈ [0, 1], and a
// paper point (x, y) sits at u = 0.7071 − y, v = x. The top half folds down
// along v = 0.5 (paper x = 0.5); the two top corners fold to the centre line
// along creases from the centre (0.3536, 0.5) to (0, 0.1464) and (0.7071,
// 0.1464); the strips below them, 0.1464 high, fold up in front and behind.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, turnOver, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const W = Math.SQRT1_2;
const S = 0.5 - W / 2;

export const paperHat: ModelDef = {
  id: 'origami.model.paper-hat',
  title: bi('Шапка из газеты', 'Newspaper hat'),
  blurb: bi('Треугольная шапка из прямоугольного листа, которая из газетного разворота получается как раз в размер головы.', 'A three-cornered hat from a rectangle: a newspaper spread makes one that fits a head.'),
  origin: traditional(
    'Традиционная модель без известного автора. Шапка и лодка, которую складывают из неё, известны в печати с 1906 года.',
    'A traditional model with no known author. The hat and the boat folded from it are known in print from 1906.',
    ['pphp-boat-hat'],
  ),
  catalog: { category: 'traditional', tags: ['hat', 'newspaper', 'wearable', 'first'], occasions: ['children', 'party'], sheets: 1, techniques: ['origami.valley', 'origami.landmark'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 60], front: 'paper.grey', back: 'paper.white', kinds: ['printer', 'kraft'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    st(rotate({ deg: 90 }), ['Положите прямоугольник вертикально, длинной стороной от себя.', 'Lay the rectangle upright, long side pointing away from you.']),
    st(
      valley({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('tr') }),
      ['Сложите лист пополам долиной, опустив верхний край на нижний.', 'Valley fold the sheet in half: bring the top edge down onto the bottom edge.'],
      ['Сгиб проходит сверху, а внизу лежат два открытых края, точно один на другом.', 'The fold runs along the top, and the two open edges lie exactly on each other at the bottom.'],
      [[valley({ line: L.through(P.paper(0, W / 2), P.paper(1, W / 2)), moving: P.corner('tr') }), 'Лист сложен вдоль, и полоса получилась узкой и длинной. Шапке нужен сгиб поперёк, по короткой средней линии.', 'The sheet is folded lengthwise into a long narrow strip. The hat needs the fold across, along the short middle line.']],
    ),
    st(
      valley({ line: L.through(P.center(), P.paper(S, W)), moving: P.mid('top') }),
      ['Опустите левый верхний угол к вертикальной середине так, чтобы верхний край лёг вдоль неё.', 'Fold the top left corner down to the vertical middle so that the top edge lies along it.'],
      ['Сгиб начинается в середине верхнего края, а угол лежит точно на средней линии.', 'The fold starts at the middle of the top edge, and the corner lies exactly on the middle line.'],
    ),
    st(
      valley({ line: L.through(P.center(), P.paper(S, 0)), moving: P.mid('bottom') }),
      ['Так же опустите правый верхний угол.', 'Fold the top right corner down in the same way.'],
      ['Вверху получился треугольник, а под ним осталась ровная полоса из двух слоёв.', 'There is a triangle at the top, and a level strip of two layers remains below it.'],
    ),
    st(
      valley({ line: L.through(P.paper(1 - S, 0), P.paper(1 - S, W)), moving: P.paper(1 - S / 2, W / 2) }),
      ['Поднимите переднюю полосу вверх по нижнему краю треугольников.', 'Fold the front strip up along the bottom edge of the triangles.'],
      ['Передняя полоса лежит поверх треугольников, а задняя полоса торчит вниз.', 'The front strip lies over the triangles, and the back strip still hangs down.'],
      [[valley({ line: L.through(P.paper(1 - S, 0), P.paper(1 - S, W)), moving: P.paper(1 - S / 2, W / 2), layers: 'all' }), 'Подняты обе полосы сразу, и шапка не раскроется. Задняя полоса складывается отдельно, на другой стороне.', 'Both strips went up at once, and the hat will not open. The back strip is folded separately, on the other side.']],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(
      valley({ line: L.through(P.paper(S, 0), P.paper(S, W)), moving: P.paper(S / 2, W / 2) }),
      ['Поднимите вторую полосу так же.', 'Fold the second strip up in the same way.'],
      ['Шапка плоская и симметричная; если раздвинуть нижние края, она раскроется и сядет на голову.', 'The hat is flat and symmetrical; spread the bottom edges, and it opens to sit on a head.'],
    ),
  ],
  final: { view: { yaw: 25, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0, 0.1464], [0.7071, 0.1464], [0.7071, 0.2929], [0.5607, 0.2929], [0.3536, 0.5], [0.1464, 0.2929], [0, 0.2929]], tol: 0.01 },
  },
};

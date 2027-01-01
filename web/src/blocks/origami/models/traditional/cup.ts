// The drinking cup: a triangle with both side corners carried across so that
// the top edges lie level, then the two top flaps folded down. Traditional;
// the earliest known illustration is in Müller-Wunderlich, 1910 (Public
// Paperfolding History Project).
//
// Geometry (frame after the 45° turn, square centre at (0.5, 0.5)): the
// triangle has its base on y = 0.5 from x = 0.5 − √2/2 to 0.5 + √2/2 and its
// apex at y = 0.5 + √2/2. The right corner (paper br) goes to the paper point
// (0, √2 − 1) on the left side, which makes the folded top edge horizontal;
// the crease meets the base at x = 0.6213 and the right side at the paper
// point (√2 − 1, 0), the target of the left corner. The cup is the trapezoid
// with top corners (0.2071, 0.9142), (0.7929, 0.9142) and bottom corners
// (0.3787, 0.5), (0.6213, 0.5).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, turnOver, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { st, T22, traditional } from './_kit';

const TOP = L.through(P.paper(0, T22), P.paper(T22, 0));

export const cup: ModelDef = {
  id: 'origami.model.cup',
  title: bi('Стаканчик', 'Drinking cup'),
  blurb: bi('Стаканчик из шести складок, который держит форму сам и встаёт на стол.', 'A cup of six folds that holds its shape by itself and stands on the table.'),
  origin: traditional(
    'Традиционная модель без известного автора. Самая ранняя известная иллюстрация — в книге Мюллер-Вундерлиха 1910 года.',
    'A traditional model with no known author. The earliest known illustration is in Müller-Wunderlich’s book of 1910.',
    ['pphp-cup'],
  ),
  catalog: { category: 'traditional', tags: ['cup', 'vessel', 'useful', 'first'], occasions: ['children', 'party'], sheets: 1, techniques: ['origami.valley', 'origami.landmark'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.blue', back: 'paper.white', kinds: ['kami', 'printer'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    st(rotate({ deg: 45 }), ['Положите квадрат белой стороной вверх и поверните его углом к себе, как ромб.', 'Lay the square white side up and turn it with a corner towards you, like a diamond.']),
    st(
      valley({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl') }),
      ['Поднимите нижний угол к верхнему и сложите лист пополам долиной.', 'Bring the bottom corner up to the top corner and valley fold the sheet in half.'],
      ['Получился треугольник вершиной вверх, цветной стороной к вам, и два угла вверху лежат точно один на другом.', 'You have a triangle pointing up, coloured side towards you, with the two top corners exactly on each other.'],
      [[valley({ line: O2(P.corner('bl'), P.paper(0.9, 0.9)), moving: P.corner('bl') }), 'Нижний угол не дошёл до верхнего, и края треугольника разошлись. Совместите углы точно и только потом проглаживайте сгиб.', 'The bottom corner stopped short of the top one, and the edges of the triangle do not meet. Line the corners up exactly before you crease the fold.']],
    ),
    st(
      valley({ line: O2(P.corner('br'), P.paper(0, T22)), moving: P.corner('br') }),
      ['Перенесите правый угол на левую сторону треугольника, чуть выше её середины. Чтобы найти точное место, ведите угол по левой стороне вверх и вниз, не проглаживая сгиб: место найдено, когда верхний край сложенной части лёг параллельно основанию треугольника. Тогда прогладьте сгиб.', 'Carry the right corner across to the left side of the triangle, a little above its middle. To find the exact spot, slide the corner up and down the left side without creasing: you have it when the top edge of the folded part lies parallel to the base of the triangle. Then crease.'],
      ['Правый угол касается левой стороны, а верхний край сложенной части горизонтален.', 'The right corner touches the left side, and the top edge of the folded part is level.'],
      [[valley({ line: O2(P.corner('br'), P.corner('tl')), moving: P.corner('br') }), 'Угол лёг на левый угол треугольника, и треугольник сложился пополам. Правый угол должен лечь на левую сторону, выше, туда, где верхний край сложенной части становится горизонтальным.', 'The corner landed on the left corner, and the triangle folded in half. The right corner must land on the left side, higher up, where the top edge of the folded part turns level.']],
    ),
    st(
      valley({ line: O2(P.corner('tl'), P.paper(T22, 0)), moving: P.corner('tl') }),
      ['Так же перенесите левый угол на правую сторону, поверх первой складки.', 'Carry the left corner across to the right side in the same way, over the first fold.'],
      ['Оба угла заходят за края, и верхние края обеих сложенных частей лежат на одной горизонтали.', 'Both corners reach the opposite edges, and the top edges of both folded parts lie on one level line.'],
    ),
    st(
      valley({ line: TOP, moving: P.corner('bl') }),
      ['Опустите передний верхний клапан вниз, поверх модели, по верхнему краю сложенных углов.', 'Fold the front top flap down over the top of the model along the top edge of the folded corners.'],
      ['Передний клапан лежит треугольником на сложенных углах, и над ними остался только задний клапан.', 'The front flap lies as a triangle over the folded corners, and only the back flap rises above them.'],
      [[valley({ line: TOP, moving: P.corner('bl'), layers: 'all' }), 'Опущены оба клапана сразу, и стаканчик не раскроется. Опустите только передний слой, а задний сложите отдельно с другой стороны.', 'Both flaps were folded down at once, and the cup will not open. Fold only the front layer, and fold the back one separately from the other side.']],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(
      valley({ line: TOP, moving: P.corner('tr') }),
      ['Опустите второй верхний клапан так же, как первый.', 'Fold the second top flap down like the first.'],
      ['Модель — ровная трапеция, широкая сверху; если надавить на боковые края, между слоями раскроется стаканчик.', 'The model is a neat trapezoid, wider at the top; press the side edges, and the cup opens between the layers.'],
    ),
  ],
  final: { view: { yaw: 20, pitch: 25 } },
  expect: {
    flat: { silhouette: [[0.3787, 0.5], [0.6213, 0.5], [0.7929, 0.9142], [0.2071, 0.9142]], tol: 0.01 },
  },
};

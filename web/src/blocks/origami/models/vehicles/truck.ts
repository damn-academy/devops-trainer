import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { crimp, mountain, turnOver, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { NEAR_SIDE, courseOrigin, designNote, now, openSides } from './_kit';

// A lorry seen from the side: a tall blue cargo box and a lower cab in
// front, on a black chassis. The step between the cab and the box is a crimp
// through all the layers; the chassis is a narrow hem that shows the black
// inside.

export const truck: ModelDef = {
  id: 'origami.model.truck',
  title: bi('Грузовик', 'Truck'),
  blurb: bi(
    'Грузовик с высоким синим кузовом, кабиной пониже и чёрной рамой внизу.',
    'A lorry with a tall blue cargo box, a lower cab and a black chassis underneath.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Квадрат сложен пополам вдоль синей стороной наружу. Узкие подгибки снизу показывают чёрную изнанку и становятся рамой. Кабину опускает ступенька (две обратные складки подряд) через все слои, поэтому кабина ниже кузова и выдвинута вперёд. В объёме борта слегка расходятся.',
    'The square is folded in half lengthwise with the blue side out. Narrow hems at the bottom show the black inside and become the chassis. A crimp (two reverse folds in a row) through all the layers lowers the cab, so the cab sits below the box and a little forward. In 3D the sides open slightly.',
  ),
  catalog: {
    category: 'vehicles', tags: ['car', 'truck'], occasions: ['children'],
    sheets: 1, bases: [], techniques: ['origami.turn-over', 'origami.valley', 'origami.mountain', 'origami.crimp', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.black', back: 'paper.blue', kinds: ['kami'] },
  difficulty: 2,
  minutes: 8,
  steps: [
    {
      do: [turnOver()],
      say: bi('Положите квадрат синей стороной вверх и переверните его чёрной стороной вверх.', 'Lay the square blue side up and turn it over so that the black side is up.'),
      check: bi('Сверху лежит чёрная сторона.', 'The black side is on top.'),
    },
    {
      do: [valley({ line: L.through(P.mid('left'), P.mid('right')), moving: P.paper(0.5, 0.95), layers: 'all' })],
      say: bi(
        'Сложите лист пополам сверху вниз. Сгиб наверху станет крышей, а снаружи окажется синяя сторона.',
        'Fold the sheet in half from top to bottom. The fold at the top becomes the roof, and the blue side ends up outside.',
      ),
      check: bi('Получился синий прямоугольник со сгибом сверху.', 'You have a blue rectangle with the fold at the top.'),
    },
    {
      do: [valley({ line: now([0, 0.07], [1, 0.07]), moving: P.paper(0.5, 0.01), layers: { top: 1 } })],
      say: bi(
        'Подогните нижний край переднего слоя вверх узкой полоской, примерно на седьмую часть высоты: чёрная полоса станет рамой.',
        'Fold the bottom edge of the front layer up in a narrow strip, about a seventh of the height: the black strip becomes the chassis.',
      ),
      check: bi('Вдоль низа идёт ровная чёрная полоса.', 'An even black strip runs along the bottom.'),
    },
    {
      do: [mountain({ line: now([0, 0.07], [1, 0.07]), moving: P.paper(0.5, 0.01), layers: { bottom: 1 } })],
      say: bi('Так же подогните назад нижний край заднего слоя.', 'Fold the bottom edge of the back layer up behind in the same way.'),
      check: bi('Рама одинаковой ширины с обеих сторон.', 'The chassis has the same width on both sides.'),
    },
    {
      do: [crimp({ lineA: now([0.34, 0.5], [0.2, 0.07]), lineB: now([0.46, 0.5], [0.32, 0.07]), moving: P.now(0.01, 0.3) }), NEAR_SIDE],
      say: bi(
        'Опустите кабину ступенькой. Наметьте две параллельные наклонные линии в левой трети полосы, раскройте борта и сложите по ним две обратные складки подряд, так чтобы левая часть сдвинулась вниз и вперёд.',
        'Lower the cab with a crimp. Mark two parallel slanted lines in the left third of the strip, open the sides and fold two reverse folds in a row along them, so that the left part moves down and forward.',
      ),
      check: bi('Кабина стала ниже кузова и выдвинулась вперёд, между ними видна ступенька, а рама под кабиной опустилась, как подножка.', 'The cab now sits lower than the box and has moved forward, with a step between them, and the chassis under the cab has dropped like a footboard.'),
    },
  ],
  final: openSides(30),
  expect: { flat: { silhouette: /* sil */ [[1,0.5],[0.46,0.5],[0.437,0.4293],[0.217,0.4293],[0.217,-0.0007],[0.417,-0.0007],[0.44,0.07],[1,0.07]], tol: 0.01 } },
};

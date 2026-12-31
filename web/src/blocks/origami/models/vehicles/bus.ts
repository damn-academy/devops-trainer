import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { NEAR_SIDE, courseOrigin, designNote, now, openSides } from './_kit';

// A long yellow bus seen from the side: a tall flat body, a dark band of
// windows under the roof and a sloping windscreen. The windows are the black
// outside of the tent, left uncovered above the yellow hems.

export const bus: ModelDef = {
  id: 'origami.model.bus',
  title: bi('Автобус', 'Bus'),
  blurb: bi(
    'Длинный жёлтый автобус с тёмной полосой окон под крышей и скошенным лобовым стеклом.',
    'A long yellow bus with a dark band of windows under the roof and a sloping windscreen.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Квадрат сложен пополам вдоль чёрной стороной наружу, а нижние края обоих бортов подогнуты наружу жёлтыми подгибками. Подгибки не доходят до крыши, поэтому над ними остаётся чёрная полоса окон. Лобовое стекло срезано внутренним обратным сгибом через все слои. В объёме борта слегка расходятся, и автобус получает ширину.',
    'The square is folded in half lengthwise with the black side out, and the bottom edges of both sides are folded up outside as yellow hems. The hems stop short of the roof, so a black band of windows stays above them. An inside reverse fold through all the layers cuts the windscreen. In 3D the sides open slightly, and the bus gets its width.',
  ),
  catalog: {
    category: 'vehicles', tags: ['car', 'city'], occasions: ['children'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.yellow', back: 'paper.black', kinds: ['kami'] },
  difficulty: 2,
  minutes: 7,
  steps: [
    {
      do: [mountain({ line: L.through(P.mid('left'), P.mid('right')), moving: P.paper(0.5, 0.95), layers: 'all' })],
      say: bi(
        'Положите квадрат чёрной стороной вверх и сложите пополам горой: отведите верхнюю половину назад под нижнюю. Сгиб сверху станет крышей автобуса.',
        'Lay the square black side up and mountain-fold it in half: take the top half back behind the bottom one. The fold at the top becomes the roof of the bus.',
      ),
      check: bi('Получился чёрный прямоугольник вдвое ниже квадрата со сгибом сверху.', 'You have a black rectangle half the height of the square, with the fold at the top.'),
    },
    {
      do: [valley({ line: now([0, 0.19], [1, 0.19]), moving: P.paper(0.5, 0.01), layers: { top: 1 } })],
      say: bi(
        'Поднимите нижний край переднего слоя вверх, сложив его чуть ниже двух пятых высоты прямоугольника. Жёлтая подгибка станет бортом автобуса, а над ней останется чёрная полоса.',
        'Fold the bottom edge of the front layer up, with the fold a little below two fifths of the rectangle’s height. The yellow hem becomes the side of the bus, and a black band stays above it.',
      ),
      check: bi('Жёлтый борт занимает нижнюю часть, сверху видна чёрная полоса окон.', 'The yellow side fills the lower part, and a black band of windows shows at the top.'),
    },
    {
      do: [mountain({ line: now([0, 0.19], [1, 0.19]), moving: P.paper(0.5, 0.99), layers: { bottom: 1 } })],
      say: bi(
        'Так же подогните назад нижний край заднего слоя, чтобы второй борт получился таким же.',
        'Do the same behind: fold the bottom edge of the back layer up behind, so that the second side matches the first.',
      ),
      check: bi('Края подгибок спереди и сзади совпадают.', 'The edges of the front and back hems line up.'),
    },
    {
      do: [insideReverse({ line: now([0, 0.36], [0.1, 0.5]), moving: P.now(0.01, 0.49) }), NEAR_SIDE],
      say: bi(
        'Сделайте лобовое стекло внутренним обратным сгибом: наметьте короткую линию через левый верхний угол, раскройте борта и вдавите угол внутрь между ними.',
        'Make the windscreen with an inside reverse fold: mark a short line across the top left corner, open the sides and push the corner inside between them.',
      ),
      check: bi('Передний верх автобуса скошен, полоса окон начинается от лобового стекла.', 'The front top of the bus slopes, and the band of windows starts at the windscreen.'),
    },
  ],
  final: openSides(30),
  expect: { flat: { silhouette: /* sil */ [[0,0.19],[1,0.19],[1,0.5],[0.1,0.5],[0.0143,0.38],[0,0.38]], tol: 0.01 } },
};

// Octopus (octopus): category animals. A course design from a square folded in
// half: the head is rounded at the fold, the lower half is slit into eight strips
// through both layers, and each strip (two layers) is turned out as a leg with
// layers: 'stack', which takes the strip's layers and leaves its neighbours.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, mountain, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';

/** Width of a leg strip, the height the slits reach, and the cotangent of 30° for the slanted legs. */
const W = 0.125;
const H = 0.25;
const T30 = 1 / Math.tan(Math.PI / 6);
const SLITS = [1, 2, 3, 4, 5, 6, 7].map((k) => k * W);

export const octopus: ModelDef = {
  id: 'origami.model.octopus',
  title: bi('Осьминог', 'Octopus'),
  blurb: bi('Осьминог с круглой головой и восемью ногами, разведёнными в стороны.', 'An octopus with a round head and eight legs spread out to the sides.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['octopus', 'sea'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: { ...square('paper.purple'), cuts: true },
  difficulty: 2,
  minutes: 15,
  designNote: designNote2(
    'Квадрат складывают пополам и скругляют голову у сгиба, отогнув углы назад. Нижнюю половину надрезают через оба слоя на восемь полос, и каждую полосу отгибают в сторону отдельным сгибом, так что ноги расходятся веером.',
    'The square is folded in half, and the head is rounded at the fold by folding the corners behind. The lower half is slit into eight strips through both layers, and each strip is turned out to the side with its own fold, so that the legs spread like a fan.',
  ),
  steps: [
    {
      do: [valley({ line: O1(P.paper(0, 0.5), P.paper(1, 0.5)), moving: P.corner('tl'), layers: 'all' })],
      say: bi('Положите квадрат белой стороной вверх и согните его пополам сверху вниз.', 'Lay the square white side up and fold it in half from top to bottom.'),
      check: bi('Получился прямоугольник, цветной снаружи, а сгиб проходит по его верхнему краю.', 'The result is a rectangle, coloured outside, with the fold along its top edge.'),
    },
    {
      do: [
        mountain({ line: O1(P.now(0, 0.25), P.now(0.25, 0.5)), moving: P.now(0.02, 0.49), layers: 'all' }),
        mountain({ line: O1(P.now(1, 0.25), P.now(0.75, 0.5)), moving: P.now(0.98, 0.49), layers: 'all' }),
      ],
      say: bi('Отогните оба верхних угла назад, чтобы голова стала круглой.', 'Fold both top corners behind to make the head round.'),
      check: bi('Верхний край стал вдвое короче, а углы спрятались за модель.', 'The top edge is half as long, and the corners have gone behind.'),
    },
    {
      do: SLITS.map((x) => cut({ from: P.now(x, -0.05), to: P.now(x, H) })),
      say: bi('Надрежьте нижнюю половину через оба слоя семью разрезами снизу вверх, до середины высоты.', 'Slit the lower half through both layers with seven cuts from the bottom edge upward, up to half the height.'),
      check: bi('Внизу получились восемь полос, и каждая состоит из двух слоёв.', 'There are eight strips at the bottom, each of two layers.'),
    },
    {
      do: [
        valley({ line: O1(P.now(W, H), P.now(0, H - W)), moving: P.now(0.02, 0.01), layers: 'stack' }),
        valley({ line: O1(P.now(1 - W, H), P.now(1, H - W)), moving: P.now(0.98, 0.01), layers: 'stack' }),
      ],
      say: bi('Отогните крайние полосы в стороны так, чтобы они легли горизонтально.', 'Fold the outermost strips out to the sides so that they lie horizontally.'),
      check: bi('Две крайние ноги лежат горизонтально, по одной с каждой стороны головы.', 'The two outer legs lie horizontally, one on each side of the head.'),
    },
    {
      do: [
        valley({ line: O1(P.now(2 * W, H), P.now(W, H - W * T30)), moving: P.now(W + 0.02, 0.01), layers: 'stack' }),
        valley({ line: O1(P.now(1 - 2 * W, H), P.now(1 - W, H - W * T30)), moving: P.now(1 - W - 0.02, 0.01), layers: 'stack' }),
      ],
      say: bi('Две следующие полосы отогните наискосок вниз, под углом около тридцати градусов к крайним ногам.', 'Fold the next two strips out at a slant, downward, at about thirty degrees to the outer legs.'),
      check: bi('Теперь четыре ноги расходятся от головы веером, по две с каждой стороны.', 'Four legs now spread from the head like a fan, two on each side.'),
    },
    {
      do: [
        valley({ line: O1(P.now(3 * W, W), P.now(2 * W, 0)), moving: P.now(2 * W + 0.01, 0.005), layers: 'stack' }),
        valley({ line: O1(P.now(1 - 3 * W, W), P.now(1 - 2 * W, 0)), moving: P.now(1 - 2 * W - 0.01, 0.005), layers: 'stack' }),
        valley({ line: O1(P.now(4 * W, 0.07), P.now(4 * W - 0.07, 0)), moving: P.now(3 * W + 0.06, 0.003), layers: 'stack' }),
        valley({ line: O1(P.now(4 * W, 0.07), P.now(4 * W + 0.07, 0)), moving: P.now(5 * W - 0.06, 0.003), layers: 'stack' }),
      ],
      say: bi('Отогните кончики четырёх средних ног наружу, каждый в свою сторону.', 'Fold the tips of the four middle legs outward, each to its own side.'),
      check: bi('Кончики четырёх средних ног отогнуты и смотрят в разные стороны.', 'The tips of the four middle legs are folded and point in different directions.'),
    },
  ],
  expect: { flat: { silhouette: [[0.25, 0.5], [0, 0.25], [0, 0.2495], [-0.125, 0.2495], [-0.125, 0.125], [0, 0.125], [0.1245, 0.2495], [0.1245, 0.25], [0.1255, 0.25], [0.1255, 0.1775], [0.0337, 0.1246], [0.0957, 0.0172], [0.1255, 0.0344], [0.2495, 0.2491], [0.2495, 0.25], [0.2505, 0.25], [0.2505, 0.1245], [0.25, 0.1245], [0.25, 0.0005], [0.2505, 0.0005], [0.3745, 0.1245], [0.3745, 0.25], [0.3755, 0.25], [0.3755, 0], [0.43, 0], [0.4995, 0.0695], [0.4995, 0.25], [0.5005, 0.25], [0.5005, 0.0695], [0.57, 0], [0.6245, 0], [0.6245, 0.25], [0.6255, 0.25], [0.6255, 0.1245], [0.7495, 0.0005], [0.75, 0.0005], [0.75, 0.1245], [0.7495, 0.1245], [0.7495, 0.25], [0.7505, 0.25], [0.7505, 0.2491], [0.8745, 0.0344], [0.9043, 0.0172], [0.9663, 0.1246], [0.8745, 0.1775], [0.8745, 0.25], [0.8755, 0.25], [0.8755, 0.2495], [1, 0.125], [1.125, 0.125], [1.125, 0.2495], [1, 0.2495], [1, 0.25], [0.75, 0.5]] } },
};

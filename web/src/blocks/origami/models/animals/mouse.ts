// Mouse (mouse): a head from a triangle, package P5. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { TRIANGLE, courseOrigin, designNote, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr');

export const mouse: ModelDef = {
  id: 'origami.model.mouse',
  title: bi('Мышь', 'Mouse'),
  blurb: bi('Мышь с острой мордочкой и большими закруглёнными ушами; влажная бумага позволяет выгнуть уши чашечкой.', 'A mouse with a pointed face and big rounded ears; damp paper lets you cup the ears.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['mouse', 'face'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.wet-folding', 'origami.shaping'] },
  paper: square('paper.grey', ['elephant-hide', 'kami'], [15, 25], 'paper.white'),
  difficulty: 3,
  minutes: 12,
  designNote: designNote(
    'Вариант курса: голова из треугольника, уши сложены от макушки к боковому краю по линии, которая задаёт их наклон, а подбородок оставлен острым. Положение каждой линии подобрано на симуляторе курса, а форма проверена тестом складываемости.',
    'A course variant: a head from a triangle, with the ears folded from the top of the head to the side edge along a line that sets their slant, and the chin left pointed. Every line was placed on the course simulator, and the shape is checked by the fold test.',
    true,
  ),
  steps: [
    TRIANGLE,
    {
      do: [valley({ line: O1(P.paper(0.2758, 0.1803), P.paper(0.5728, 0.0318)), moving: BL }), valley({ line: O1(P.paper(0.8197, 0.7242), P.paper(0.9682, 0.4272)), moving: TR })],
      say: bi('Сложите левый и правый углы вверх долиной: складка идёт от макушки к боковому краю, а углы ложатся выше макушки. Так получается голова с большими ушами.', 'Valley-fold the left and right corners up: the crease runs from the top of the head to the side edge, and the corners land above the top of the head. This gives a head with big ears.'),
      check: bi('Оба уха одинаковые и стоят симметрично относительно середины.', 'Both ears are the same and sit symmetrically about the middle.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.2758, 0.1803), P.paper(0.5728, 0.0318)), moving: BL })], why: bi('Сложено только одно ухо. Сложите второй угол так же, по зеркальной линии, иначе голова получится кривой.', 'Only one ear is folded. Fold the other corner the same way along the mirrored line, or the head will come out lopsided.') }],
    },
    {
      do: [mountain({ line: O1(P.paper(0.6122, 0.5837), P.paper(0.7021, 0.8791)), moving: BL }), mountain({ line: O1(P.paper(0.4163, 0.3878), P.paper(0.1209, 0.2979)), moving: TR })],
      say: bi('Отогните кончики ушей назад горой, совсем немного: острые углы уйдут за ухо, и уши станут округлыми.', 'Mountain-fold the tips of the ears behind, just a little: the sharp corners go behind the ear, and the ears become rounded.'),
      check: bi('Кончики обоих ушей срезаны одинаково и спрятаны сзади.', 'The tips of both ears are cut off by the same amount and tucked behind.'),
    },
  ],
  final: {
    shaping: [{ kind: 'bend', line: O1(P.corner('tl'), P.center()), angle: 12 }],
    view: { yaw: 20, pitch: 15 },
  },
  expect: { flat: { silhouette: [[0.5000, -0.2071], [0.7571, 0.0500], [0.9071, 0.5000], [0.7323, 0.6311], [0.6773, 0.6087], [0.6928, 0.5000], [0.3072, 0.5000], [0.3227, 0.6087], [0.2677, 0.6311], [0.0929, 0.5000], [0.2429, 0.0500]] } },
};

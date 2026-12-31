import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { crimp } from '../../../../engine/fold/ops';
import { P } from '../../../../engine/fold/refs';
import { NEAR_SIDE, courseOrigin, designNote, now, openSides, tentSteps } from './_kit';

// A yellow submarine: a long hull with a conning tower in the middle of the
// top. Two crimps lower the bow and the stern parts of the roof, so the
// middle stays high as the tower.

export const submarine: ModelDef = {
  id: 'origami.model.submarine',
  title: bi('Подводная лодка', 'Submarine'),
  blurb: bi(
    'Жёлтая подводная лодка: длинный корпус и рубка посередине, а уступы по бокам рубки показывают тёмную изнанку.',
    'A yellow submarine: a long hull with a conning tower in the middle, and the steps on both sides of the tower show the dark inside.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Корпус — квадрат, сложенный пополам вдоль с подгибками внутри. Две ступеньки через все слои опускают носовую и кормовую части крыши, поэтому середина остаётся выше и становится рубкой, а на уступах видна тёмно-синяя изнанка. В объёме борта слегка расходятся.',
    'The hull is a square folded in half lengthwise with the hems inside. Two crimps through all the layers lower the bow and stern parts of the roof, so the middle stays higher and becomes the tower, and the navy inside shows on the steps. In 3D the sides open slightly.',
  ),
  catalog: {
    category: 'vehicles', tags: ['boat', 'sea'], occasions: ['children'],
    sheets: 1, bases: [], techniques: ['origami.turn-over', 'origami.valley', 'origami.crimp'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.navy', back: 'paper.yellow', kinds: ['kami'] },
  difficulty: 2,
  minutes: 9,
  steps: [
    ...tentSteps(0.25, 'жёлтой', 'yellow', 'синяя', 'navy'),
    {
      do: [crimp({ lineA: now([0.4, 0.5], [0, 0.44]), lineB: now([0.5, 0.5], [0, 0.41]), moving: P.now(0.01, 0.49) })],
      say: bi(
        'Опустите носовую часть крыши ступенькой. Наметьте две пологие линии от крыши у середины к левому краю чуть ниже крыши, раскройте борта и сложите по ним две обратные складки подряд.',
        'Lower the bow part of the roof with a crimp. Mark two shallow lines from the roof near the middle to the left edge just below the roof, open the sides and fold two reverse folds in a row along them.',
      ),
      check: bi('Левая часть крыши стала ниже середины.', 'The left part of the roof is now lower than the middle.'),
    },
    {
      do: [crimp({ lineA: now([0.6, 0.5], [1, 0.44]), lineB: now([0.5, 0.5], [1, 0.41]), moving: P.now(0.99, 0.49) }), NEAR_SIDE],
      say: bi('Так же опустите кормовую часть крыши справа.', 'Lower the stern part of the roof on the right in the same way.'),
      check: bi('Посередине над корпусом поднимается рубка.', 'The conning tower rises in the middle above the hull.'),
    },
  ],
  final: openSides(30),
  expect: { flat: { silhouette: /* sil */ [[0,0.25],[1,0.25],[1,0.41],[0.9913,0.4116],[0.993,0.4418],[0.7418,0.4565],[0.5,0.5],[0.2582,0.4565],[0.007,0.4418],[0.0087,0.4116],[0,0.41]], tol: 0.01 } },
};

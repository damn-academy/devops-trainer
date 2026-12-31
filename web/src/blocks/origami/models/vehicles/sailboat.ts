import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote, now } from './_kit';

// A sailboat: a blue hull with slanted bow and stern, a blue jib and a white
// mainsail meeting at the top of the mast. The jib is a corner folded over,
// so it shows the blue front; the mainsail is the white back left uncovered.

export const sailboat: ModelDef = {
  id: 'origami.model.sailboat',
  title: bi('Парусник', 'Sailboat'),
  blurb: bi(
    'Парусная лодка с синим корпусом, скошенными носом и кормой, синим передним парусом и белым гротом, которые сходятся на вершине мачты.',
    'A sailboat: a blue hull with slanted bow and stern, a blue jib and a white mainsail that meet at the top of the mast.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Нижняя подгибка показывает синюю лицевую сторону и становится корпусом. Левый верхний угол перегнут вперёд и стал синим передним парусом, правый отогнут назад, и между ними остаётся белый грот. Нос и корма скошены сгибами назад. В объёме паруса поднимаются над корпусом.',
    'The bottom hem shows the blue front and becomes the hull. The top left corner is folded forward and becomes the blue jib, the top right corner is folded behind, and the white mainsail stays between them. Folds behind slant the bow and the stern. In 3D the sails rise above the hull.',
  ),
  catalog: {
    category: 'vehicles', tags: ['boat', 'sea'], occasions: ['children'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.blue', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [valley({ line: now([0, 0.2], [1, 0.2]), moving: P.paper(0.5, 0.01) })],
      say: bi(
        'Положите квадрат белой стороной вверх и подогните нижний край вверх на пятую часть стороны: синяя полоса станет корпусом.',
        'Lay the square white side up and fold the bottom edge up by a fifth of the side: the blue strip becomes the hull.',
      ),
      check: bi('Внизу лежит ровная синяя полоса.', 'An even blue strip lies at the bottom.'),
    },
    {
      do: [valley({ line: now([0, 0.4], [0.5, 1]), moving: P.paper(0.01, 0.99) })],
      say: bi(
        'Перегните левый верхний угол вперёд по линии от верхнего края корпуса у левой кромки до середины верхнего края листа: синий треугольник станет передним парусом.',
        'Fold the top left corner forward along a line from the top of the hull at the left edge to the middle of the top edge: the blue triangle becomes the jib.',
      ),
      check: bi('Синий парус смотрит острым концом вправо, а его вершина лежит на середине верхнего края.', 'The blue sail points to the right, and its top is the middle of the top edge.'),
    },
    {
      do: [mountain({ line: now([0.5, 1], [1, 0.42]), moving: P.paper(0.99, 0.99) })],
      say: bi(
        'Отогните правый верхний угол назад по линии от вершины мачты к правой кромке чуть выше корпуса: справа остаётся белый грот.',
        'Fold the top right corner behind along a line from the top of the mast to the right edge just above the hull: the white mainsail stays on the right.',
      ),
      check: bi('Синий и белый паруса сходятся на вершине мачты.', 'The blue and white sails meet at the top of the mast.'),
    },
    {
      do: [
        mountain({ line: now([0, 0.34], [0.1, 0.2]), moving: P.now(0.01, 0.21), layers: 'all' }),
        mountain({ line: now([1, 0.34], [0.9, 0.2]), moving: P.now(0.99, 0.21), layers: 'all' }),
      ],
      say: bi('Отогните назад оба нижних угла корпуса, чтобы скосить нос и корму.', 'Fold both bottom corners of the hull behind to slant the bow and the stern.'),
      check: bi('Корпус стал шире вверху, чем внизу, как у лодки.', 'The hull is now wider at the top than at the bottom, like a boat.'),
    },
  ],
  final: { shaping: [{ kind: 'bend', line: now([0, 0.4], [1, 0.4]), angle: -70 }], view: { yaw: -20, pitch: 20 } },
  expect: { flat: { silhouette: /* sil */ [[0.1,0.2],[0.9,0.2],[1,0.34],[1,0.42],[0.5,1],[0,0.4],[0,0.34]], tol: 0.01 } },
};

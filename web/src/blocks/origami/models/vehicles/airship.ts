import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain } from '../../../../engine/fold/ops';
import { P } from '../../../../engine/fold/refs';
import { NEAR_SIDE, courseOrigin, designNote, now, openSides, tentSteps } from './_kit';

// An airship: a long rounded envelope that narrows towards the tail, with a
// fin under the tail. The tail fin is the corner of the roof reflected by a
// shallow reverse fold, poking out below the body.

export const airship: ModelDef = {
  id: 'origami.model.airship',
  title: bi('Дирижабль', 'Airship'),
  blurb: bi(
    'Серебристый дирижабль со скруглённым носом, сужающейся кормой и килем под хвостом.',
    'A silver airship with a rounded nose, a tapering tail and a fin under the tail.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Оболочка — квадрат, сложенный пополам вдоль с подгибками внутри. Нос скруглён короткими сгибами сверху и снизу, корма сужена длинным пологим внутренним обратным сгибом, и отражённый угол выходит под хвостом килем. В объёме борта расходятся, и оболочка становится объёмной.',
    'The envelope is a square folded in half lengthwise with the hems inside. Short folds above and below round the nose, a long shallow inside reverse fold narrows the tail, and the reflected corner comes out under the tail as a fin. In 3D the sides open, and the envelope gets its volume.',
  ),
  catalog: {
    category: 'vehicles', tags: ['aircraft', 'sky'], occasions: ['children'],
    sheets: 1, bases: [], techniques: ['origami.turn-over', 'origami.valley', 'origami.mountain', 'origami.inside-reverse'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.grey', back: 'paper.silver', kinds: ['kami', 'foil'] },
  difficulty: 2,
  minutes: 7,
  steps: [
    ...tentSteps(0.2, 'серебристой', 'silver', 'серая', 'grey'),
    {
      do: [insideReverse({ line: now([0, 0.4], [0.1, 0.5]), moving: P.now(0.01, 0.49) })],
      say: bi(
        'Скруглите нос сверху: вдавите левый верхний угол внутрь коротким внутренним обратным сгибом.',
        'Round the top of the nose: push the top left corner inside with a short inside reverse fold.',
      ),
      check: bi('Верх носа скошен.', 'The top of the nose is bevelled.'),
    },
    {
      do: [mountain({ line: now([0, 0.3], [0.1, 0.2]), moving: P.now(0.01, 0.21), layers: 'all' })],
      say: bi('Скруглите нос снизу: отогните левый нижний угол назад через все слои.', 'Round the bottom of the nose: fold the bottom left corner behind through all the layers.'),
      check: bi('Нос стал тупым и округлым.', 'The nose is now blunt and rounded.'),
    },
    {
      do: [insideReverse({ line: now([1, 0.26], [0.6, 0.5]), moving: P.now(0.99, 0.49) }), NEAR_SIDE],
      say: bi(
        'Сузьте корму длинным внутренним обратным сгибом: наметьте пологую линию от правого края у низа до точки на крыше правее середины и вдавите правый верхний угол внутрь.',
        'Narrow the tail with a long inside reverse fold: mark a shallow line from the right edge near the bottom to a point on the roof right of the middle and push the top right corner inside.',
      ),
      check: bi('Корма сужается к хвосту, а под хвостом выглядывает треугольный киль.', 'The body tapers towards the tail, and a triangular fin peeks out under the tail.'),
    },
  ],
  final: openSides(30),
  expect: { flat: { silhouette: /* sil */ [[0.6,0.5],[0.1,0.5],[0,0.4],[0,0.3],[0.1,0.2],[0.76,0.2],[0.7882,0.1471],[0.8875,0.2],[1,0.2],[1,0.26]], tol: 0.01 } },
};

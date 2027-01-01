import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse } from '../../../../engine/fold/ops';
import { P } from '../../../../engine/fold/refs';
import { FAR_SIDE, courseOrigin, designNote, now, openSides, tentSteps } from './_kit';

// A low racing car seen from the side: a long sloping nose, a short tail and
// two black wheels. The wheels are the corners of the roof: each reverse fold
// of an end tucks its corner between the sides, and the tip of the corner
// pokes out below the body.

export const raceCar: ModelDef = {
  id: 'origami.model.race-car',
  title: bi('Гоночная машина', 'Race car'),
  blurb: bi(
    'Низкий красный болид с длинным скошенным носом и двумя чёрными колёсами, которые выходят из-под корпуса.',
    'A low red racer with a long sloping nose and two black wheels that come out from under the body.',
  ),
  origin: courseOrigin,
  designNote: designNote(
    'Корпус машины складывают из квадрата: его сгибают пополам вдоль, спрятав подгибки внутрь, и получается узкая палатка. Нос и корму срезают внутренними обратными складками через все слои. Линии этих складок пологие, поэтому отражённые углы крыши выходят под корпусом и становятся колёсами, а чёрная изнанка делает их тёмными.',
    'The body is a square folded in half lengthwise with the hems inside, like a narrow tent. Inside reverse folds through all the layers cut off the nose and the tail; the lines are shallow, so the reflected corners of the roof come out below the body and become the wheels, and the black inside colours them dark.',
  ),
  catalog: {
    category: 'vehicles', tags: ['car', 'race'], occasions: ['children'],
    sheets: 1, bases: [], techniques: ['origami.turn-over', 'origami.valley', 'origami.inside-reverse', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.black', back: 'paper.red', kinds: ['kami'] },
  difficulty: 2,
  minutes: 8,
  steps: [
    ...tentSteps(0.2, 'красной', 'red', 'чёрная', 'black'),
    {
      do: [insideReverse({ line: now([0, 0.27], [0.46, 0.5]), moving: P.now(0.01, 0.49) })],
      say: bi(
        'Сделайте нос машины внутренней обратной складкой. Наметьте пологую линию от точки на левом краю, поднятой на четверть его высоты над низом, до точки на крыше немного левее середины полосы, раскройте борта и вдавите левый угол крыши внутрь по этой линии.',
        'Make the nose with an inside reverse fold. Mark a shallow line from a point on the left edge a quarter of its height above the bottom to a point on the roof a little left of the middle of the strip, open the sides and push the left corner of the roof inside along this line.',
      ),
      check: bi(
        'Нос стал длинным клином, а кончик вдавленного угла выглядывает снизу чёрным треугольником. Этот треугольник станет передним колесом.',
        'The nose has become a long wedge, and the tip of the pushed-in corner peeks out below as a black triangle: this triangle becomes the front wheel.',
      ),
    },
    {
      do: [insideReverse({ line: now([1, 0.28], [0.56, 0.5]), moving: P.now(0.99, 0.49) }), FAR_SIDE],
      say: bi(
        'Так же сделайте корму. Наметьте линию от точки на правом краю на той же высоте до точки на крыше чуть правее середины, раскройте борта и вдавите правый угол крыши внутрь.',
        'Make the tail in the same way. Mark a line from a point on the right edge at the same height to a point on the roof just right of the middle, open the sides and push the right corner of the roof inside.',
      ),
      check: bi(
        'Снизу видны два чёрных колеса, а над ними лежит короткая крыша кабины.',
        'Two black wheels show underneath, and the short roof of the cockpit sits above them.',
      ),
    },
  ],
  final: openSides(30),
  expect: { flat: { silhouette: /* sil */ [[0.8933,0.2],[1,0.2],[1,0.28],[0.56,0.5],[0.46,0.5],[0,0.27],[0,0.2],[0.0933,0.2],[0.184,0.132],[0.235,0.2],[0.785,0.2],[0.824,0.148]], tol: 0.01 } },
};

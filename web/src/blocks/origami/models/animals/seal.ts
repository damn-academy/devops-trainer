// Seal (seal): package P5, category animals. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { KITE, KITE_HALF, courseOrigin, designNote2, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr');

export const seal: ModelDef = {
  id: 'origami.model.seal',
  title: bi('Тюлень', 'Seal'),
  blurb: bi('Тюлень лежит на льдине и высоко поднимает голову на длинной шее.', 'A seal lying on an ice floe with its head raised high on a long neck.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['seal', 'sea'], occasions: ['children'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse'] },
  paper: square('paper.grey', ['kami'], [15, 25], 'paper.grey'),
  difficulty: 2,
  minutes: 10,
  designNote: designNote2(
    'Модель придумана для курса: воздушный змей с ещё раз суженным острым концом, сложенный пополам; длинная тонкая шея поднята обратной складкой почти отвесно, голова повёрнута вперёд второй обратной складкой, а задние ласты подняты третьей. Модель выросла из традиционного простого кита: тот же воздушный змей пополам, но острый конец стал шеей, а не хвостом.',
    'Designed for the course: a kite base with its sharp end narrowed once more and folded in half; the long thin neck is raised almost upright with a reverse fold, the head is turned forward with a second reverse fold, and the hind flippers are lifted with a third. The model grew out of the traditional simple whale: the same kite base in half, but the sharp end becomes the neck rather than the tail.',
  ),
  steps: [
    ...KITE,
    {
      do: [
        valley({ line: O1(P.now(0, 0), P.now(1, 0.6682)), moving: P.now(0.5, 0.21), layers: 'all' }),
        valley({ line: O1(P.now(0, 0), P.now(0.6682, 1)), moving: P.now(0.21, 0.5), layers: 'all' }),
      ],
      say: bi(
        'Сузьте острый конец ещё раз: сложите оба наружных края змея к диагонали так, чтобы новые складки начинались в остром углу.',
        'Narrow the sharp end once more: fold both outer edges of the kite to the diagonal so that the new creases start at the sharp corner.',
      ),
      check: bi('Острый конец стал вдвое тоньше, а края снова сходятся на оси.', 'The sharp end is twice as thin, and the edges meet on the axis again.'),
    },
    KITE_HALF,
    {
      do: [insideReverse({ line: O1(P.now(0.2, 0.5), P.now(0.414, 0.3765)), moving: BL })],
      say: bi(
        'Вогните острый конец внутренней обратной складкой вверх, чтобы он встал под углом около шестидесяти градусов к спине: это шея.',
        'Inside-reverse fold the sharp end upward so that it rises at about sixty degrees to the back: this is the neck.',
      ),
      check: bi('Шея поднята высоко над спиной, а её края спрятаны между слоями корпуса.', 'The neck rises high above the back, and its edges are tucked between the layers of the body.'),
    },
    {
      do: [insideReverse({ line: O1(P.now(-0.082, 0.806), P.now(0.275, 0.624)), moving: BL })],
      say: bi('Отогните кончик шеи вперёд ещё одной внутренней обратной складкой: это голова, и она смотрит вперёд.', 'Fold the tip of the neck forward with another inside reverse fold: this is the head, and it looks forward.'),
      check: bi('Голова лежит почти горизонтально на верху поднятой шеи.', 'The head lies almost horizontally on top of the raised neck.'),
    },
    {
      do: [insideReverse({ line: O1(P.now(1.08, 0.5), P.now(0.9147, 0.404)), moving: TR })],
      say: bi('Поднимите широкий конец внутренней обратной складкой вверх и назад: так получаются задние ласты.', 'Inside-reverse fold the wide end up and back: this makes the hind flippers.'),
      check: bi('Ласты подняты над спиной позади корпуса.', 'The flippers are lifted above the back behind the body.'),
    },
  ],
  expect: { flat: { silhouette: [[1.08, 0.5], [1.143, 0.6104], [0.8229, 0.5229], [0.8153, 0.5], [0.3056, 0.5], [0.1336, 0.6961], [0.0671, 0.73], [-0.0736, 0.7153], [0.084, 0.7007], [0.2, 0.5], [0.4141, 0.3764], [0.7929, 0.3011], [0.8104, 0.3434]] } },
};

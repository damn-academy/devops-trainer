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
    'Тюленя складывают из базовой формы «воздушный змей»: её острый конец сужают ещё раз, а затем модель сгибают пополам. Длинную тонкую шею поднимают почти отвесно обратной складкой, голову поворачивают вперёд второй обратной складкой, а задние ласты поднимают третьей. Модель выросла из традиционного простого кита: она тоже начинается с воздушного змея, согнутого пополам, но острый конец у тюленя стал шеей, а не хвостом.',
    'The seal is folded from a kite base whose sharp end is narrowed once more before the model is folded in half. The long thin neck is raised almost upright with a reverse fold, the head is turned forward with a second reverse fold, and the hind flippers are lifted with a third. The model grew out of the traditional simple whale: the same kite base in half, but the sharp end becomes the neck rather than the tail.',
  ),
  steps: [
    ...KITE,
    {
      do: [
        valley({ line: O1(P.now(0, 0), P.now(1, 0.6682)), moving: P.now(0.5, 0.21), layers: 'all' }),
        valley({ line: O1(P.now(0, 0), P.now(0.6682, 1)), moving: P.now(0.21, 0.5), layers: 'all' }),
      ],
      say: bi(
        'Сузьте острый конец ещё раз: согните оба наружных края змея к диагональному сгибу так, чтобы новые сгибы начинались в остром углу.',
        'Narrow the sharp end once more: fold both outer edges of the kite to the diagonal crease so that the new creases start at the sharp corner.',
      ),
      check: bi('Острый конец стал вдвое тоньше, а края снова сходятся на оси.', 'The sharp end is twice as thin, and the edges meet on the axis again.'),
    },
    KITE_HALF,
    {
      do: [insideReverse({ line: O1(P.now(0.2, 0.5), P.now(0.414, 0.3765)), moving: BL })],
      say: bi(
        'Вогните острый конец вверх внутренней обратной складкой, чтобы он встал под углом около шестидесяти градусов к спине. Этот конец станет шеей.',
        'Inside-reverse fold the sharp end upward so that it rises at about sixty degrees to the back. This end becomes the neck.',
      ),
      check: bi('Шея поднята высоко над спиной, а её края спрятаны между слоями корпуса.', 'The neck rises high above the back, and its edges are tucked between the layers of the body.'),
    },
    {
      do: [insideReverse({ line: O1(P.now(-0.082, 0.806), P.now(0.275, 0.624)), moving: BL })],
      say: bi('Отогните кончик шеи вперёд ещё одной внутренней обратной складкой, и он станет головой, которая смотрит вперёд.', 'Fold the tip of the neck forward with another inside reverse fold; it becomes the head, looking forward.'),
      check: bi('Голова лежит почти горизонтально на верху поднятой шеи.', 'The head lies almost horizontally on top of the raised neck.'),
    },
    {
      do: [insideReverse({ line: O1(P.now(1.08, 0.5), P.now(0.9147, 0.404)), moving: TR })],
      say: bi('Поднимите широкий конец вверх и назад внутренней обратной складкой, и он станет задними ластами.', 'Inside-reverse fold the wide end up and back to make the hind flippers.'),
      check: bi('Ласты подняты над спиной позади корпуса.', 'The flippers are lifted above the back behind the body.'),
    },
  ],
  expect: { flat: { silhouette: [[1.08, 0.5], [1.143, 0.6104], [0.8229, 0.5229], [0.8153, 0.5], [0.3056, 0.5], [0.1336, 0.6961], [0.0671, 0.73], [-0.0736, 0.7153], [0.084, 0.7007], [0.2, 0.5], [0.4141, 0.3764], [0.7929, 0.3011], [0.8104, 0.3434]] } },
};

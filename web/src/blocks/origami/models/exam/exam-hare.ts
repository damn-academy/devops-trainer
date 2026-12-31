// Exam model: a hare's head from the bird base folded from the flat sheet (the
// preliminary base, then a petal fold on each side). The inner edge of each lower
// flap is inside-reversed between its layers, so the two flaps become narrow ears
// with a gap between them; the top of the diamond is folded behind as the chin and
// the model is turned ears up. Hidden from the catalogue (R-P14-1); used by the
// final exam, part A (the petal fold at state 7→8 and the inside reverse fold at
// state 13→14 on a new model, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, rotate, turnOver } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { PRELIMINARY_STEPS, petalSteps } from './shared-preliminary';

type Pt = [number, number];

// Frame of the bird base: the open point (the lower flaps' tips) at (0,0), the petal
// tips at (0,1), the widest points at (±(√2−1)/2, 1/2). The lower flaps are split by
// the slit x = 0 up to y = 1/2. The engine lays the bird base with the open point at
// (0,0) and the petal tips at (√2/2, √2/2); F maps a point of this frame to the view.
const U: Pt = [Math.SQRT1_2, Math.SQRT1_2];
const W: Pt = [Math.SQRT1_2, -Math.SQRT1_2];
const F = ([x, y]: Pt): Pt => [y * U[0] + x * W[0], y * U[1] + x * W[1]];
const now = (p: Pt) => P.now(...F(p));

// Each ear line runs from the top of the slit to a point just inside the flap's tip;
// the strip between it and the slit goes inside the flap.
const EAR_EDGE_A = O1(now([0, 0.5]), now([-0.05, 0.064]));
const EAR_EDGE_B = O1(now([0, 0.5]), now([0.05, 0.064]));
const EAR_EDGE_A_WIDE = O1(now([0, 0.5]), now([-0.09, 0.15]));
const CHIN_LINE = O1(now([-0.2, 0.734]), now([0.2, 0.734]));

export const examHare: ModelDef = {
  id: 'origami.model.exam-hare',
  title: bi('Заяц', 'Hare'),
  blurb: bi(
    'Голова зайца из птичьей базовой формы: два «лепестка» дают мордочку, а нижние клапаны, суженные обратными складками, становятся длинными ушами.',
    'A hare’s head from the bird base: two petal folds give the face, and the lower flaps, narrowed by reverse folds, become the long ears.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена от птичьей базовой формы, сложенной с плоского листа: внутренний край каждого нижнего клапана вогнут обратной складкой внутрь, так что клапаны стали узкими ушами со щелью между ними, верх ромба отогнут назад подбородком, а модель повёрнута ушами вверх. Во втором проходе модель переделана: прежние уши, вывернутые в стороны почти горизонтально, делали голову похожей на летящую птицу. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from the bird base folded from the flat sheet: the inner edge of each lower flap is inside-reversed, so the flaps become narrow ears with a gap between them, the top of the diamond is folded behind as the chin, and the model is turned ears up. The model was redone in the second pass: the earlier ears, reversed almost horizontally to the sides, made the head look like a bird in flight. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'animals', hidden: true, tags: ['exam', 'hare', 'rabbit'], occasions: ['children'],
    sheets: 1, bases: ['origami.base.preliminary', 'origami.base.bird'], techniques: ['origami.collapse', 'origami.petal-fold', 'origami.inside-reverse'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.brown', back: 'paper.white', kinds: ['kami'] },
  difficulty: 3,
  minutes: 20,
  steps: [
    ...PRELIMINARY_STEPS,
    ...petalSteps('br', 'bottom', 'right', 'front', false),
    {
      do: [turnOver()],
      say: bi('Переверните модель, чтобы перед вами оказался второй квадратный слой.', 'Turn the model over so that the second square layer faces you.'),
    },
    ...petalSteps('tl', 'top', 'left', 'back', true),
    {
      do: [turnOver()],
      say: bi('Переверните модель обратно. Это птичья базовая форма: длинный ромб, внизу у которого два узких клапана, разделённых щелью.', 'Turn the model back over. This is the bird base: a long diamond with two narrow flaps at the bottom, separated by a slit.'),
    },
    {
      do: [insideReverse({ line: EAR_EDGE_A, moving: now([-0.005, 0.204]) })],
      say: bi(
        'Вогните внутренний край левого нижнего клапана обратной складкой внутрь: линия идёт от верха щели почти к самому кончику клапана. Узкая полоска вдоль щели уходит между слоями клапана, и клапан становится узким ухом.',
        'Inside-reverse-fold the inner edge of the left lower flap: the line runs from the top of the slit almost to the tip of the flap. The narrow strip along the slit goes between the layers of the flap, and the flap becomes a narrow ear.',
      ),
      check: bi('Между левым ухом и правым клапаном открылась щель, а кончик уха чуть отошёл в сторону.', 'A gap has opened between the left ear and the right flap, and the tip of the ear has moved slightly outwards.'),
      mistakes: [
        {
          do: [insideReverse({ line: EAR_EDGE_A_WIDE, moving: now([-0.005, 0.204]) })],
          why: bi('Линия ушла от щели слишком далеко, и внутрь попала почти половина клапана: ухо получилось коротким и кривым. Линия должна заканчиваться у самого кончика клапана.', 'The line moved too far from the slit, and almost half of the flap went inside: the ear came out short and crooked. The line must end right at the tip of the flap.'),
        },
      ],
    },
    {
      do: [insideReverse({ line: EAR_EDGE_B, moving: now([0.005, 0.204]) })],
      say: bi('Так же, по зеркальной линии, вогните внутренний край правого клапана: получится второе ухо.', 'In the same way, along the mirrored line, reverse-fold the inner edge of the right flap: this gives the second ear.'),
      check: bi('Оба уха одинаково узкие, а между ними от верха щели расходится клин.', 'Both ears are equally narrow, and a wedge opens between them from the top of the slit.'),
    },
    {
      do: [mountain({ line: CHIN_LINE, moving: now([0, 0.984]), layers: 'all' })],
      say: bi('Отогните верхний острый конец ромба назад горой через все слои, примерно на четверть его высоты над шириной. Острый конец станет тупым подбородком.', 'Mountain-fold the upper point of the diamond behind through every layer, about a quarter of the way down from the tip to the widest point. The sharp point becomes a blunt chin.'),
      check: bi('Верх ромба срезан ровной горизонтальной линией.', 'The top of the diamond is cut off by a straight horizontal line.'),
    },
    {
      do: [rotate({ deg: 225 })],
      say: bi('Поверните модель ушами вверх: подбородок окажется внизу, а уши будут смотреть вверх и чуть в стороны.', 'Turn the model ears up: the chin is now at the bottom, and the ears point up and slightly outwards.'),
      check: bi('Уши стоят вверху симметрично, а широкая мордочка лежит под ними.', 'The ears stand at the top symmetrically, and the wide face lies below them.'),
    },
  ],
  expect: { flat: { silhouette: [[0.3079, 0.5266], [0.2659, 0.1601], [0.263, 0.167], [0.2602, 0.1601], [0.2181, 0.5266], [0.1498, 0.622], [0.1886, 0.4553], [0.0559, 0.135], [0.1529, -0.099], [0.3732, -0.099], [0.4701, 0.135], [0.3375, 0.4553], [0.3762, 0.622]] } },
};

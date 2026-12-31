// Exam model: a hare's head from the bird base folded from the flat sheet (the
// preliminary base, then a petal fold on each side); the two lower flaps are
// inside-reversed outwards as the ears. Hidden from the catalogue (R-P14-1); used
// by the final exam, part A (the petal fold and the inside reverse fold on a new
// model, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, petal, rotate, tag, turnOver, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { PRELIMINARY_STEPS } from './shared-preliminary';

type Pt = [number, number];
const R2 = Math.SQRT2;
const T = R2 - 1;
// Frame of the bird base: the open point (the lower flaps' tips) at (0,0), the petal
// tips at (0,1), the widest points at (±T/2, 1/2). The lower flaps are split by the
// slit x = 0 up to y = 1/2; their outer edges are x = ±T·y.
// Each ear line joins the slit at height 0.35 to the outer edge at height 0.25.
const EAR_A: [Pt, Pt] = [[0, 0.35], [-T / 4, 0.25]];
const EAR_B: [Pt, Pt] = [[0, 0.35], [T / 4, 0.25]];

const petalLine = (a: 'left' | 'right', b: 'bottom' | 'top') =>
  O1(P.on(L.through(P.mid(a), P.center()), T), P.on(L.through(P.mid(b), P.center()), T));

// Reflection of p across the line through a and b: where the ear's tip lands.
function reflect(p: Pt, [a, b]: [Pt, Pt]): Pt {
  const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy);
  const ux = dx / n, uy = dy / n, vx = p[0] - a[0], vy = p[1] - a[1], k = vx * ux + vy * uy;
  return [a[0] + 2 * k * ux - vx, a[1] + 2 * k * uy - vy];
}
// Intersection of lines p1p2 and p3p4.
function meet(p1: Pt, p2: Pt, p3: Pt, p4: Pt): Pt {
  const d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
  const a = p1[0] * p2[1] - p1[1] * p2[0], b = p3[0] * p4[1] - p3[1] * p4[0];
  return [(a * (p3[0] - p4[0]) - (p1[0] - p2[0]) * b) / d, (a * (p3[1] - p4[1]) - (p1[1] - p2[1]) * b) / d];
}
const TIP_A = reflect([0, 0], EAR_A);
// The ear's upper edge (from the slit point to the tip) crosses the outer edge of the
// flap above the line: that crossing is where the outline turns from leg to ear.
const CROSS_A = meet(EAR_A[0], TIP_A, [0, 0], [-T / 2, 0.5]);
const mirror = (p: Pt): Pt => [-p[0], p[1]];

export const examHare: ModelDef = {
  id: 'origami.model.exam-hare',
  title: bi('Заяц', 'Hare'),
  blurb: bi(
    'Голова зайца из птичьей базовой формы: два «лепестка» дают мордочку, а нижние клапаны, вывернутые наружу, — длинные уши.',
    'A hare’s head from the bird base: two petal folds give the face, and the lower flaps reversed outwards give the long ears.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена от птичьей базовой формы, сложенной с плоского листа: два нижних клапана вывернуты внутрь в стороны по линиям, соединяющим щель и наружный край клапана, и стали ушами, а модель повёрнута ушами вверх. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from the bird base folded from the flat sheet: the two lower flaps are inside-reversed outwards along lines joining the slit and the outer edge of each flap, becoming the ears, and the model is turned ears up. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'animals', hidden: true, tags: ['exam', 'hare', 'rabbit'], occasions: ['children'],
    sheets: 1, bases: ['origami.preliminary-base', 'origami.bird-base'], techniques: ['origami.collapse', 'origami.petal-fold', 'origami.inside-reverse'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.brown', back: 'paper.white', kinds: ['kami'] },
  difficulty: 3,
  minutes: 20,
  steps: [
    ...PRELIMINARY_STEPS,
    {
      do: [tag('front', { flapAt: P.corner('bl') }), petal({ flap: 'front', line: petalLine('left', 'bottom') })],
      say: bi(
        'Положите базовую форму открытым концом к себе и сделайте «лепесток» на переднем слое: поднимите его нижний угол вверх по линии между точками, где сгибы воздушного змея касаются боковых краёв, и разгладьте длинный ромб.',
        'Lay the base with its open end towards you and petal-fold the front layer: lift its bottom corner up along the line between the points where the kite creases touch the side edges, and flatten the long diamond.',
      ),
      check: bi('Спереди лежит длинный ромб, его кончик выше закрытой вершины квадрата.', 'A long diamond lies at the front, its tip above the closed point of the square.'),
      mistakes: [
        {
          do: [tag('front', { flapAt: P.corner('bl') }), valley({ line: petalLine('left', 'bottom'), moving: P.corner('bl'), layers: { flap: 'front' } })],
          why: bi('Слой поднят простой долиной, и его бока торчат за квадрат. В «лепестке» бока слоя заходят внутрь по складкам воздушного змея.', 'The layer is lifted with a plain valley fold, and its sides stick out beyond the square. In a petal fold the sides of the layer go in along the kite creases.'),
        },
      ],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните модель слева направо, чтобы квадрат оказался перед вами.', 'Turn the model over from left to right so that the square faces you.'),
      check: bi('Перед вами снова квадрат с закрытой вершиной наверху.', 'You see the square again, with its closed point at the top.'),
    },
    {
      do: [tag('back', { flapAt: P.corner('tr') }), petal({ flap: 'back', line: petalLine('right', 'top') })],
      say: bi(
        'Сделайте такой же «лепесток» на этом слое. Получится птичья базовая форма: длинный ромб, у которого внизу два узких клапана, разделённых щелью.',
        'Petal-fold this layer in the same way. You get the bird base: a long diamond with two narrow flaps at the bottom, separated by a slit.',
      ),
      check: bi('Ромб одинаков спереди и сзади, а нижняя половина разделена посередине щелью на два клапана.', 'The diamond is the same at the front and at the back, and its lower half is split down the middle into two flaps.'),
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните модель обратно.', 'Turn the model back over.'),
      check: bi('Модель лежит так же, как после первого «лепестка».', 'The model lies as it did after the first petal fold.'),
    },
    {
      do: [tag('ear-a', { flapAt: P.now(-0.05, 0.1) }), insideReverse({ flap: 'ear-a', line: O1(P.now(...EAR_A[0]), P.now(...EAR_A[1])) })],
      say: bi(
        'Выверните левый нижний клапан внутрь по линии, которая идёт от щели чуть ниже её верха к наружному краю клапана. Кончик клапана выходит влево, почти горизонтально: это первое ухо.',
        'Inside-reverse-fold the left lower flap along the line running from the slit, a little below its top, to the outer edge of the flap. The tip of the flap comes out to the left, almost horizontally: this is the first ear.',
      ),
      check: bi('Кончик левого клапана торчит влево далеко за край ромба, а слои уха спрятаны между слоями модели.', 'The tip of the left flap sticks out to the left well beyond the edge of the diamond, and the layers of the ear are hidden between the layers of the model.'),
      mistakes: [
        {
          do: [tag('ear-a', { flapAt: P.now(-0.05, 0.1) }), valley({ line: O1(P.now(...EAR_A[0]), P.now(...EAR_A[1])), moving: P.now(-0.02, 0.05), layers: { flap: 'ear-a' } })],
          why: bi('Клапан сложен простой долиной поверх модели. Контур тот же, но ухо держится на одном слое и отходит; вдавите его между слоями.', 'The flap is folded with a plain valley fold on top of the model. The outline is the same, but the ear hangs on one layer and springs away; push it between the layers.'),
        },
        {
          do: [tag('ear-a', { flapAt: P.now(-0.05, 0.1) }), insideReverse({ flap: 'ear-a', line: O1(P.now(0, 0.25), P.now(-T / 4, 0.25)) })],
          why: bi('Линия взята горизонтально, и кончик ушёл внутрь модели, не выйдя наружу. Линия уха наклонена: от щели она опускается к наружному краю.', 'The line is horizontal, so the tip went inside the model without coming out. The ear line leans: from the slit it slopes down to the outer edge.'),
        },
      ],
    },
    {
      do: [tag('ear-b', { flapAt: P.now(0.05, 0.1) }), insideReverse({ flap: 'ear-b', line: O1(P.now(...EAR_B[0]), P.now(...EAR_B[1])) })],
      say: bi('Выверните правый нижний клапан так же, зеркально: второе ухо выходит вправо.', 'Inside-reverse-fold the right lower flap in the same way, mirrored: the second ear comes out to the right.'),
      check: bi('Уши симметричны относительно щели и одинаковой длины.', 'The ears are symmetric about the slit and of the same length.'),
    },
    {
      do: [rotate({ deg: 180 })],
      say: bi('Поверните модель ушами вверх. Кончик ромба теперь внизу и стал мордочкой.', 'Turn the model ears up. The tip of the diamond is now at the bottom and is the face.'),
      check: bi('Уши смотрят вверх и в стороны, а мордочка внизу.', 'The ears point up and outwards, and the face is at the bottom.'),
    },
  ],
  // Silhouette by hand (checked with an independent polygon simulator), in the frame
  // above before the final rotation (the shape check allows rigid motions). The top
  // triangle (±T/2, 1/2), (0,1) stays; of each lower flap the part above its ear line
  // stays and the part below is reflected across the line, so the tip (0,0) lands on
  // TIP_A (about (−0.350, 0.362)) and its mirror.
  expect: {
    flat: {
      silhouette: [
        [0, 1], [-T / 2, 0.5], CROSS_A, TIP_A, EAR_A[1], [0, 0.35],
        mirror(EAR_A[1]), mirror(TIP_A), mirror(CROSS_A), [T / 2, 0.5],
      ],
      tol: 0.01,
    },
  },
};

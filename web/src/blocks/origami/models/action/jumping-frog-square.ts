import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

// Jumping frog from a square, on the waterbomb base. In the base the triangle
// has its long edge on x = 1 and its point (the head) at (0.5, 0.5); the
// back half of the triangle becomes a zigzag spring.

const head = P.center();

export const jumpingFrogSquare: ModelDef = {
  id: 'origami.model.jumping-frog-square',
  title: bi('Прыгающая лягушка из квадрата', 'Jumping frog from a square'),
  blurb: bi(
    'Коренастая лягушка из квадрата на базовой форме «водяная бомбочка»: у неё толстая пружина из многих слоёв, поэтому прыгает она высоко.',
    'A stocky frog from a square on the waterbomb base: its spring is many layers thick, so it jumps high.',
  ),
  origin: { kind: 'course', sources: ['action-origami-wiki'] },
  designNote: bi(
    'Модель придумана для курса как пара к прыгающей лягушке из прямоугольника: здесь «водяная бомбочка» занимает весь квадрат, а пружиной служит задняя половина треугольника, сложенная гармошкой. В пружине до шести слоёв, поэтому лягушка из тонкой бумаги прыгает не хуже лягушки из картона. В базе Гилада Аарони есть прыгающие лягушки из квадрата, например у Ника Робинсона; наша складывается проще, потому что после базовой формы в ней всего два приёма: лапки и пружина.',
    'The model was designed for the course as a companion to the jumping frog from a rectangle: here the waterbomb takes up the whole square, and the back half of the triangle, folded into a zigzag, serves as the spring. The spring is up to six layers thick, so a frog from thin paper jumps as well as one from card. Gilad Aharoni’s database lists jumping frogs from a square, for example by Nick Robinson; ours is simpler, because after the base it takes only two techniques: the feet and the spring.',
  ),
  catalog: { category: 'action', tags: ['frog', 'animal', 'jumping', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.valley', 'origami.mountain', 'origami.turn-over', 'origami.pleat', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.green', back: 'paper.white', kinds: ['kami', 'printer'] },
  difficulty: 2,
  minutes: 8,
  steps: [
    use('origami.base.waterbomb'),
    {
      do: [
        valley({ line: O2(P.corner('br'), head), moving: P.corner('br') }),
        valley({ line: O2(P.corner('bl'), head), moving: P.corner('bl') }),
      ],
      say: bi(
        'Сделайте передние лапки: загните нижний правый угол верхнего клапана к острию треугольника, затем так же загните верхний правый угол.',
        'Make the front feet: fold the lower right corner of the top flap to the point of the triangle, then fold the upper right corner the same way.',
      ),
      check: bi('Сверху лежит ромб, а нижние слои треугольника остались на месте.', 'A diamond lies on top, and the lower layers of the triangle stay in place.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('br'), head), moving: P.corner('br'), layers: 'all' })],
          why: bi(
            'Угол загнули вместе со всеми слоями, и для задних лапок и пружины не осталось бумаги. Разверните и загибайте только верхний клапан.',
            'The corner was folded with all the layers, so no paper is left for the back legs and the spring. Unfold and fold only the top flap.',
          ),
        },
      ],
    },
    {
      do: [turnOver({ axis: 'horizontal' })],
      say: bi('Переверните лягушку на спину.', 'Turn the frog onto its back.'),
      check: bi('Сверху гладкий треугольник без ромба.', 'A smooth triangle without the diamond faces up.'),
    },
    {
      do: [
        valley({ line: O1(P.now(0.75, 0), P.now(0.75, 1)), moving: P.now(0.95, 0.5), layers: 'all', name: 'spring-a' }),
        mountain({ line: O1(P.now(0.625, 0), P.now(0.625, 1)), moving: P.now(0.6, 0.48), layers: { top: 6 }, name: 'spring-b' }),
      ],
      say: bi(
        'Сделайте пружину. Перегните всю заднюю половину треугольника влево, положив длинную сторону на острие головы, а затем отогните половину этого пакета обратно вправо, так чтобы длинная сторона вернулась к первому сгибу.',
        'Make the spring. Fold the whole back half of the triangle to the left, laying the long side on the point of the head, then fold half of that stack back to the right so that the long side returns to the first fold.',
      ),
      check: bi('Треугольник стал короче вдвое, а сзади видна толстая гармошка.', 'The triangle is half as long, and a thick zigzag shows at the back.'),
    },
    {
      do: [turnOver({ axis: 'horizontal' })],
      say: bi('Переверните лягушку лапками вверх. Нажмите пальцем на край гармошки и отпустите.', 'Turn the frog feet up. Press the edge of the zigzag with your finger and let go.'),
      check: bi('Лягушка стоит на пружине, а при нажатии на зад подпрыгивает.', 'The frog stands on its spring and jumps when you press its back end.'),
    },
  ],
  final: {
    shaping: [{ kind: 'bend', region: 'spring', angle: 30 }],
    view: { yaw: -40, pitch: 30 },
    action: { kind: 'jump', frames: 18 },
  },
  expect: {
    // Hand check: the base triangle has its point at (0.5, 0.5) and its long
    // edge on x = 1. The first spring fold at x = 0.75 mirrors the back half,
    // whose long edge lands on x = 0.5 at full height; the second fold at
    // x = 0.625 sends the part of that stack left of 0.625 back to the right,
    // so its edge, one unit long, ends on x = 0.75. Left of 0.625 only the
    // narrow front triangle remains.
    flat: { silhouette: [[0.5, 0.5], [0.625, 0.625], [0.625, 0.875], [0.75, 1], [0.75, 0], [0.625, 0.125], [0.625, 0.375]], tol: 0.01 },
  },
};

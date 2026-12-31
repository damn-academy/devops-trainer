import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { turnOver, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

// Jumping frog from a square, on the waterbomb base. The base ends with its
// point up: the long edge lies on y = 0.25 from x = -0.25 to 0.75 and the
// point (the head) is at (0.25, 0.75); the back half of the triangle becomes
// a zigzag spring.

const head = P.center();

export const jumpingFrogSquare: ModelDef = {
  id: 'origami.model.jumping-frog-square',
  title: bi('Прыгающая лягушка из квадрата', 'Jumping frog from a square'),
  blurb: bi(
    'Коренастая лягушка из квадрата на базовой форме «водяная бомбочка»: у неё толстая пружина из многих слоёв, поэтому прыгает она высоко.',
    'A stocky frog from a square on the waterbomb base: its spring is many layers thick, so it jumps high.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Лягушка из квадрата придумана для курса как пара к прыгающей лягушке из прямоугольника: голова и лапки складываются из базовой формы «водяная бомбочка», а пружиной служит задняя половина треугольника.',
      'The frog from a square was designed for the course as a companion to the jumping frog from a rectangle: the head and feet come from the waterbomb base, and the back half of the triangle serves as the spring.',
    ),
    sources: ['action-origami-wiki'],
  },
  designNote: bi(
    'Модель придумана для курса как пара к прыгающей лягушке из прямоугольника: здесь «водяная бомбочка» занимает весь квадрат, а пружиной служит задняя половина треугольника, сложенная гармошкой. В пружине до шести слоёв, поэтому лягушка из тонкой бумаги прыгает не хуже лягушки из картона. В базе Гилада Аарони есть прыгающие лягушки из квадрата, например у Ника Робинсона; наша складывается проще, потому что после базовой формы в ней всего два приёма: лапки и пружина.',
    'The model was designed for the course as a companion to the jumping frog from a rectangle: here the waterbomb takes up the whole square, and the back half of the triangle, folded into a zigzag, serves as the spring. The spring is up to six layers thick, so a frog from thin paper jumps as well as one from card. Gilad Aharoni’s database lists jumping frogs from a square, for example by Nick Robinson; ours is simpler, because after the base it takes only two techniques: the feet and the spring.',
  ),
  catalog: { category: 'action', tags: ['frog', 'animal', 'jumping', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.valley', 'origami.turn-over', 'origami.pleat', 'origami.action-model'] },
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
        'Сделайте передние лапки: загните левый нижний угол верхнего клапана к острию треугольника, затем так же загните правый нижний угол.',
        'Make the front feet: fold the bottom left corner of the top flap up to the point of the triangle, then fold the bottom right corner the same way.',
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
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните лягушку на спину.', 'Turn the frog onto its back.'),
      check: bi('Сверху гладкий треугольник без ромба.', 'A smooth triangle without the diamond faces up.'),
    },
    {
      do: [
        valley({ line: O1(P.now(-0.25, 0.5), P.now(0.75, 0.5)), moving: P.now(0.25, 0.3), layers: 'all', name: 'spring-a' }),
        valley({ line: O1(P.now(-0.25, 0.625), P.now(0.75, 0.625)), moving: P.now(0.23, 0.65), layers: { top: 6 }, name: 'spring-b' }),
      ],
      say: bi(
        'Сделайте пружину. Перегните всю заднюю половину треугольника вверх, положив длинную сторону на острие головы, а затем отогните половину этого пакета обратно вниз, так чтобы длинная сторона вернулась к первому сгибу.',
        'Make the spring. Fold the whole back half of the triangle up, laying the long side on the point of the head, then fold half of that stack back down so that the long side returns to the first fold.',
      ),
      check: bi('Треугольник стал короче вдвое, а сзади видна толстая гармошка.', 'The triangle is half as long, and a thick zigzag shows at the back.'),
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните лягушку лапками вверх. Нажмите пальцем на край гармошки и отпустите.', 'Turn the frog feet up. Press the edge of the zigzag with your finger and let go.'),
      check: bi('Лягушка стоит на пружине, а при нажатии на зад подпрыгивает.', 'The frog stands on its spring and jumps when you press its back end.'),
    },
  ],
  final: {
    view: { yaw: -40, pitch: 30 },
    action: { kind: 'jump', frames: [] },
  },
  expect: {
    // Hand check: the base triangle has its point at (0.25, 0.75) and its long
    // edge on y = 0.25. The first spring fold at y = 0.5 mirrors the back half,
    // whose long edge lands on y = 0.75 at full width; the second fold at
    // y = 0.625 sends the part of that stack above 0.625 back down, so its
    // edge, one unit long, ends on y = 0.5. Above 0.625 only the narrow front
    // triangle of the head remains.
    flat: { silhouette: [[-0.1250, 0.6250], [0.1250, 0.6250], [0.2500, 0.7500], [0.3750, 0.6250], [0.6250, 0.6250], [0.7500, 0.5000], [-0.2500, 0.5000]], tol: 0.01 },
  },
};

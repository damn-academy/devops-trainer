import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { turnOver, use, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Jumping frog from a square, on the waterbomb base. The base ends with its
// point up: the long edge lies on y = 0.25 from x = -0.25 to 0.75 and the
// point (the head) is at (0.25, 0.75); the feet are turned out sideways and
// the bottom band of the triangle becomes a zigzag spring.

const head = P.center();

export const jumpingFrogSquare: ModelDef = {
  id: 'origami.model.jumping-frog-square',
  title: bi('Прыгающая лягушка из квадрата', 'Jumping frog from a square'),
  blurb: bi(
    'Коренастая лягушка из квадрата на базовой форме «двойной треугольник»: лапки торчат в стороны, а пружина из многих слоёв подбрасывает её высоко.',
    'A stocky frog from a square on the waterbomb base: its feet stick out sideways, and a spring many layers thick throws it high.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Лягушка из квадрата придумана для курса как пара к прыгающей лягушке из прямоугольника: голова и лапки складываются из базовой формы «двойной треугольник», а пружиной служит нижняя полоса треугольника.',
      'The frog from a square was designed for the course as a companion to the jumping frog from a rectangle: the head and feet come from the waterbomb base, and the bottom band of the triangle serves as the spring.',
    ),
    sources: ['action-origami-wiki'],
  },
  designNote: bi(
    'Модель придумана для курса как пара к прыгающей лягушке из прямоугольника: здесь базовая форма «двойной треугольник» занимает весь квадрат, передние лапки выворачиваются наружу из клапанов ромба, чтобы лягушка узнавалась по силуэту, а пружиной служит нижняя полоса треугольника, сложенная гармошкой. Полоса узкая, поэтому голова и лапки остаются на виду, а все слои базовой формы делают пружину жёсткой. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В ней есть прыгающие лягушки из квадрата, например у Ника Робинсона, но наша складывается проще: после базовой формы в ней всего три приёма, то есть нужно загнуть лапки, вывернуть их и сложить пружину.',
    'The model was designed for the course as a companion to the jumping frog from a rectangle: here the waterbomb takes up the whole square, the front feet are turned out of the flaps of the diamond so that the frog reads by its outline, and the bottom band of the triangle, folded into a zigzag, serves as the spring. The band is narrow, so the head and feet stay in view, and all the layers of the base make the spring stiff. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com). It lists jumping frogs from a square, for example by Nick Robinson, but ours is simpler: after the base it takes only three techniques, namely folding the feet, turning them out and folding the spring.',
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
            'Угол загнули вместе со всеми слоями, и для задних лапок и пружины не осталось бумаги. Разверните угол и загибайте только верхний клапан.',
            'The corner was folded with all the layers, so no paper is left for the back legs and the spring. Unfold the corner and fold only the top flap.',
          ),
        },
      ],
    },
    {
      do: [
        valley({ line: L.now([0.25, 0.25], [0.45, 0.55]), moving: P.now(0.27, 0.7) }),
      ],
      say: bi(
        'Выверните правую лапку наружу. Возьмите правую половину ромба, то есть клапан, который вы только что загнули справа, и отогните его кончик вправо и вниз по линии от нижнего угла ромба к точке на правой стороне треугольника чуть выше её середины. Кончик выйдет за край треугольника.',
        'Turn the right foot out. Take the right half of the diamond, the flap you have just folded up on the right, and fold its tip out to the right and down along a line from the bottom corner of the diamond to a point on the right side of the triangle just above its middle. The tip comes out past the edge of the triangle.',
      ),
      check: bi('Справа из-под головы торчит острая лапка.', 'A pointed foot sticks out on the right below the head.'),
    },
    {
      do: [
        valley({ line: L.now([0.25, 0.29], [0.05, 0.55]), moving: P.now(0.2, 0.6) }),
      ],
      say: bi(
        'Так же выверните левую лапку. Чтобы она не цеплялась за правую, начните сгиб чуть выше нижнего угла ромба и проведите его к точке на левой стороне треугольника чуть выше её середины.',
        'Turn the left foot out in the same way. To keep it from catching on the right foot, start the fold a little above the bottom corner of the diamond and run it to a point on the left side of the triangle just above its middle.',
      ),
      check: bi('Обе передние лапки торчат в стороны, и лягушка стала похожа на сидящую лягушку с головой вверху.', 'Both front feet stick out sideways, and the shape looks like a sitting frog with its head at the top.'),
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните лягушку на спину.', 'Turn the frog onto its back.'),
      check: bi('Сверху лежит гладкий треугольник, а лапки торчат из-под него по бокам.', 'A smooth triangle faces up, with the feet sticking out from under it at the sides.'),
    },
    {
      do: [
        valley({ line: L.now([-0.25, 0.375], [0.75, 0.375]), moving: P.now(0.25, 0.3), layers: 'all', name: 'spring-a' }),
        valley({ line: L.now([-0.25, 0.4375], [0.75, 0.4375]), moving: P.now(0.25, 0.47), layers: { top: 4 }, name: 'spring-b' }),
      ],
      say: bi(
        'Сделайте пружину. Перегните вверх нижнюю полосу треугольника шириной в четверть его высоты, а затем отогните половину этой полосы обратно вниз, так чтобы длинная сторона вернулась к первому сгибу.',
        'Make the spring. Fold up the bottom band of the triangle, a quarter of its height wide, then fold half of that band back down so that the long side returns to the first fold.',
      ),
      check: bi('Треугольник стал на четверть ниже, а у его длинной стороны видна гармошка.', 'The triangle is a quarter lower, and a zigzag shows along its long side.'),
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните лягушку лапками вверх. Нажмите пальцем на край гармошки и отпустите.', 'Turn the frog feet up. Press the edge of the zigzag with your finger and let go.'),
      check: bi('Лягушка стоит на пружине и подпрыгивает, когда нажимают на её заднюю часть.', 'The frog stands on its spring and jumps when you press its back end.'),
    },
  ],
  final: {
    view: { yaw: -40, pitch: 30 },
    action: { kind: 'jump', frames: [] },
  },
  expect: {
    // Hand check: the base triangle has its point at (0.25, 0.75) and its long
    // edge on y = 0.25. The feet, turned out about lines from (0.25, 0.25),
    // stick out past the sides near (0.05, 0.55) and (0.45, 0.55). The spring
    // folds the band below y = 0.375 up and sends the part above y = 0.4375
    // back down, so the long edge ends on y = 0.375 and the frog keeps its
    // head and feet above a pleat 0.0625 deep.
    flat: { silhouette: [[-0.1875, 0.4375], [-0.1438, 0.4375], [0.0500, 0.5500], [0.2500, 0.7500], [0.4500, 0.5500], [0.7115, 0.4423], [0.6912, 0.4338], [0.7500, 0.3750], [-0.2500, 0.3750]], tol: 0.01 },
  },
};

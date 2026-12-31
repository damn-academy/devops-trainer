import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Snapping dragon head on the fortune-teller mechanism: a double blintz folded
// in half with the pocket flaps outside. Two fingers in the pockets of the
// upper half and the thumb in the pockets of the lower half work the jaws.
// A bottom corner is reverse-folded inside to slope the snout.

const C = P.center();
const Q = (a: string, b: string) => P.intersect(L.crease(a), L.crease(b));

export const snappingDragon: ModelDef = {
  id: 'origami.model.snapping-dragon',
  title: bi('Щёлкающий дракон', 'Snapping dragon'),
  blurb: bi(
    'Голова дракона на пальцах: вы вставляете пальцы в карманы, и дракон щёлкает пастью, как гадалка, сложенная пополам.',
    'A dragon’s head worn on your fingers: you put your fingers into the pockets, and the dragon snaps its jaws like a fortune teller folded in half.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Механика взята у традиционной гадалки: двойной «блинчик», сложенный пополам клапанами наружу, даёт четыре кармана, и если вставить пальцы в карманы одной половины, а большой палец в карманы другой, половины расходятся и сходятся, как челюсти. Чтобы получилась голова, а не гадалка, мы заворачиваем внутрь нижний угол обратной складкой по линии от верхнего угла морды к точке на четверти нижнего края: морда сужается к носу, а пасть открывается под углом. Карманы остаются у заднего края, где их держат пальцы. В базе Гилада Аарони (giladorigami.com) есть «говорящий дракон» Роберта Лэнга из книги «Origami in Action» и щёлкающий волк из книги Рэндлетта; их схем мы не использовали, а модели с пастью на механике гадалки и обратной складкой морды поиск не нашёл.',
    'The mechanism comes from the traditional fortune teller: a double blintz folded in half with the flaps outside has four pockets, and with two fingers in the pockets of one half and the thumb in the pockets of the other, the halves open and close like jaws. To make a head rather than a fortune teller, we reverse-fold a bottom corner inside along the line from the top corner of the snout to a point a quarter along the bottom edge: the snout narrows towards the nose and the jaws open at an angle. The pockets stay at the back edge, where the fingers hold them. The Gilad Aharoni database (giladorigami.com) lists Robert J. Lang’s talking dragon from Origami in Action and a snapping wolf from Randlett’s book; we did not use their diagrams, and the search found no model with jaws on the fortune-teller mechanism and a reverse-folded snout.',
  ),
  catalog: { category: 'action', tags: ['dragon', 'puppet', 'talking', 'toy'], occasions: ['children', 'party', 'new-year'], sheets: 1, bases: ['origami.base.blintz'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [20, 20], front: 'paper.green', back: 'paper.red', kinds: ['kami'] },
  difficulty: 3,
  minutes: 10,
  steps: [
    use('origami.base.blintz'),
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните квадрат клапанами вниз.', 'Turn the square over, flaps down.'),
      check: bi('Сверху гладкая сторона.', 'The smooth side faces up.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('bottom'), C), moving: P.mid('bottom'), name: 'b1' }),
        valley({ line: O2(P.mid('right'), C), moving: P.mid('right'), name: 'b2' }),
        valley({ line: O2(P.mid('top'), C), moving: P.mid('top'), name: 'b3' }),
        valley({ line: O2(P.mid('left'), C), moving: P.mid('left'), name: 'b4' }),
      ],
      say: bi(
        'Снова загните все четыре угла к центру. Получилась основа гадалки: спереди четыре маленьких треугольных клапана, а под каждым из них карман.',
        'Fold all four corners to the centre again. This is the base of a fortune teller: four small triangular flaps at the front, with a pocket under each of them.',
      ),
      check: bi('Квадрат стал вдвое меньше, и под каждым из четырёх клапанов есть карман.', 'The square is half the size again, and there is a pocket under each of the four flaps.'),
    },
    {
      do: [mountain({ line: O2(Q('b1', 'b4'), Q('b3', 'b4')), moving: Q('b3', 'b4'), layers: 'all', name: 'jaw' })],
      say: bi(
        'Сложите квадрат пополам горой, отведя верхнюю половину назад, так чтобы клапаны остались снаружи. Сгиб станет верхним краем головы.',
        'Mountain-fold the square in half, taking the top half backwards, so that the flaps stay outside. The fold becomes the top edge of the head.',
      ),
      check: bi(
        'Получился прямоугольник вдвое длиннее своей высоты, сгиб наверху, а снизу открытые края.',
        'You have a rectangle twice as long as it is high, with the fold at the top and the open edges at the bottom.',
      ),
      mistakes: [
        {
          do: [valley({ line: O2(Q('b1', 'b4'), Q('b3', 'b4')), moving: Q('b3', 'b4'), layers: 'all' })],
          why: bi(
            'Квадрат сложили долиной, и клапаны с карманами оказались внутри. Пальцы в карманы не войдут, и пасть не будет работать: разверните и сложите пополам в другую сторону.',
            'The square was valley-folded, so the flaps and pockets ended up inside. Your fingers will not get into the pockets and the jaws will not work: unfold and fold it in half the other way.',
          ),
        },
      ],
    },
    {
      do: [
        // After the half fold the head is the rectangle [0.25, 0.75] × [0.25, 0.5]
        // with the fold on top: the line runs from a quarter along the bottom
        // edge to the top left corner.
        insideReverse({ line: O1(P.now(0.375, 0.25), P.now(0.25, 0.5)), moving: P.now(0.27, 0.27) }),
      ],
      say: bi(
        'Морда будет слева. Отметьте на нижнем крае точку на четверти его длины от левого угла и вогните левый нижний угол внутрь, между слоями, обратной складкой по линии от этой точки к левому верхнему углу. Вставьте два пальца в карманы верхней половины сзади, а большой палец в карманы нижней и сводите их: дракон щёлкает пастью.',
        'The snout will be on the left. Mark a point on the bottom edge a quarter of its length from the left corner, and push the bottom left corner inside, between the layers, with an inside reverse fold along the line from this point to the top left corner. Put two fingers into the pockets of the upper half from behind and your thumb into the pockets of the lower half, and bring them together: the dragon snaps its jaws.',
      ),
      check: bi(
        'Левый конец головы скошен к носу, нижний угол спрятан между слоями, а карманы у правого края свободны.',
        'The left end of the head slopes towards the nose, the bottom corner is hidden between the layers, and the pockets at the right edge are free.',
      ),
    },
  ],
  final: {
    // The jaws open by 40°: the half fold opens through every layer of the stack.
    shaping: [{ kind: 'fold', crease: 'jaw', angle: 140 }],
    view: { yaw: -30, pitch: 15 },
    action: { kind: 'talk', frames: [[{ kind: 'fold', crease: 'jaw', angle: 175 }], [{ kind: 'fold', crease: 'jaw', angle: 130 }]] },
  },
  expect: {
    // Hand check: the double blintz is the square [0.25, 0.75]²; folded in half
    // it is the 0.5 × 0.25 rectangle [0.25, 0.75] × [0.25, 0.5]; the reverse
    // fold from (0.375, 0.25) on the bottom edge to the top left corner
    // (0.25, 0.5) takes away a right triangle with legs 0.125 and 0.25
    // (area 0.125 − 0.0156 = 0.1094).
    flat: { silhouette: [[0.2500, 0.5000], [0.7500, 0.5000], [0.7500, 0.2500], [0.3750, 0.2500]], tol: 0.01 },
  },
};

// Exam model: an arrowhead from a triangle with one rabbit ear. Hidden from the
// catalogue (R-P14-1); used by the part 3 exam (the rabbit ear on a new model, see
// roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rabbitEar, tag, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

const R2 = Math.SQRT2;
const H = R2 / 2;
// After step 1 the triangle is (0,1), (1,1), (1,0). Its angle bisectors: the top and
// right edges folded onto the long edge (pick 0 is the line inside the triangle),
// and the line from the right angle to their crossing, the incentre (√2/2, √2/2).
const LONG = L.through(P.corner('tl'), P.corner('br'));
const BIS_TOP = O3(L.edge('top'), LONG, 0);
const BIS_RIGHT = O3(L.edge('right'), LONG, 0);
const INCENTRE = P.intersect(BIS_TOP, BIS_RIGHT);

export const examArrowhead: ModelDef = {
  id: 'origami.model.exam-arrowhead',
  title: bi('Наконечник стрелы', 'Arrowhead'),
  blurb: bi(
    'Наконечник стрелы: «заячье ухо» собирает треугольник в узкий клапан, а клапан, перекинутый на другую сторону, становится остриём.',
    'An arrowhead: a rabbit ear gathers the triangle into a narrow flap, and the flap swung across becomes the point.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена на «заячьем ухе» в прямоугольном треугольнике: три биссектрисы сходятся в центре вписанной окружности, клапан ложится вдоль биссектрисы прямого угла, а затем перекидывается по линии через центр листа. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built on a rabbit ear in a right triangle: the three angle bisectors meet at the incentre, the flap lies along the bisector of the right angle, and is then swung across along a line through the centre of the sheet. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'geometric', hidden: true, tags: ['exam', 'arrow', 'triangle'], occasions: [],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.rabbit-ear', 'origami.angle-bisector'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.orange', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [valley({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl') })],
      say: bi(
        'Положите лист белой стороной вверх и сложите его пополам по диагонали, совместив левый нижний угол с правым верхним. Прямой угол треугольника окажется справа вверху.',
        'Lay the sheet white side up and fold it in half along the diagonal, bringing the bottom left corner to the top right one. The right angle of the triangle is at the top right.',
      ),
      check: bi('Сложенный край идёт от левого верхнего угла к правому нижнему, а углы листа совпали.', 'The folded edge runs from the top left corner to the bottom right one, and the corners of the sheet coincide.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl') })],
          why: bi('Лист сложен по другой диагонали, и прямой угол оказался справа внизу. Все опорные точки дальше сместятся; разверните и совместите левый нижний угол с правым верхним.', 'The sheet is folded along the other diagonal, and the right angle is at the bottom right. Every landmark that follows shifts; unfold and bring the bottom left corner to the top right one.'),
        },
      ],
    },
    {
      do: [
        tag('ear', { flapAt: P.corner('tr') }),
        rabbitEar({ flap: 'ear', lines: [BIS_TOP, BIS_RIGHT, O1(P.corner('tr'), INCENTRE)] }),
      ],
      say: bi(
        'Сделайте «заячье ухо» на прямом угле. Наметьте биссектрисы двух острых углов, сложив верхний и правый края к длинному краю; они пересекутся внутри треугольника. Сведите оба края к длинному краю одновременно: прямой угол поднимется узким клапаном и ляжет вдоль линии от себя к точке пересечения.',
        'Rabbit-ear the right angle. Crease the bisectors of the two sharp corners by folding the top and right edges to the long edge; they cross inside the triangle. Bring both edges to the long edge at once: the right angle rises as a narrow flap and lies along the line from it to the crossing.',
      ),
      check: bi('Перед вами треугольник с узким клапаном, кончик которого смотрит на длинный край, а оба коротких края лежат на длинном.', 'You see a triangle with a narrow flap whose tip points at the long edge, and both short edges lie on the long one.'),
      mistakes: [
        {
          do: [valley({ line: BIS_TOP, moving: P.corner('tr') })],
          why: bi('Сложен только один край, без второго и без клапана. В «заячьем ухе» оба края идут к длинному краю одновременно, а лишняя бумага собирается в клапан.', 'Only one edge is folded, without the second and without the flap. In a rabbit ear both edges go to the long edge at once, and the excess paper gathers into a flap.'),
        },
        {
          do: [valley({ line: O1(P.corner('tr'), INCENTRE), moving: P.corner('tl') })],
          why: bi('Треугольник сложен пополам по биссектрисе прямого угла. Это одна из трёх складок уха; добавьте две другие и сведите края к длинному краю.', 'The triangle is folded in half along the bisector of the right angle. This is one of the three creases of the ear; add the other two and bring the edges to the long edge.'),
        },
      ],
    },
    {
      do: [valley({ line: O1(INCENTRE, P.center()), moving: P.corner('tr'), layers: { flap: 'ear' } })],
      say: bi(
        'Перекиньте клапан долиной на другую сторону по линии от его основания к центру длинного края. Кончик клапана выйдет за длинный край и станет остриём стрелы.',
        'Swing the flap across with a valley fold along the line from its base to the centre of the long edge. The tip of the flap sticks out beyond the long edge and becomes the point of the arrow.',
      ),
      check: bi('Кончик клапана выступает за длинный край, и контур — треугольник с выемкой у прямого угла.', 'The tip of the flap sticks out beyond the long edge, and the outline is a triangle notched at the right angle.'),
      mistakes: [
        {
          do: [mountain({ line: O1(INCENTRE, P.center()), moving: P.corner('tr'), layers: { flap: 'ear' } })],
          why: bi('Клапан ушёл горой назад, под слои треугольника. Перекидывайте его к себе, поверх длинного края.', 'The flap went behind as a mountain fold, under the layers of the triangle. Swing it towards you, over the long edge.'),
        },
      ],
    },
  ],
  // Silhouette by hand (checked with an independent polygon simulator). Before
  // step 3 the outline is the triangle (0,1), (1,1), (1,0) with the flap inside. The
  // flap swings across the line from the incentre (√2/2, √2/2) to (1/2, 1/2): its
  // former place is now open, and the outline is (0,1), (1,0) and the notch at the
  // incentre, with the flap lying over the long edge inside that outline's hull.
  expect: { flat: { silhouette: [[0, 1], [1, 0], [H, H]], tol: 0.01 } },
};

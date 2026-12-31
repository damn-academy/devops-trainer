// Exam model: an arrowhead from a triangle with one rabbit ear. Hidden from the
// catalogue (R-P14-1); used by the part 3 exam (the rabbit ear on a new model, see
// roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

const R2 = Math.SQRT2;
const H = R2 / 2;
// After step 1 the triangle is (0,1), (1,1), (1,0). Its angle bisectors meet at the
// incentre (√2/2, √2/2); the rabbit ear creases run from each corner to it.
const INCENTRE = P.now(H, H);
const BIS_TOP = L.through(P.corner('tl'), INCENTRE);

export const examArrowhead: ModelDef = {
  id: 'origami.model.exam-arrowhead',
  title: bi('Наконечник стрелы', 'Arrowhead'),
  blurb: bi(
    'Наконечник стрелы: «заячье ухо» собирает прямой угол треугольника в узкий клапан, и на его месте остаётся выемка, как у наконечника.',
    'An arrowhead: a rabbit ear gathers the right angle of the triangle into a narrow flap, leaving a notch like that of an arrowhead.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена на «заячьем ухе» в прямоугольном треугольнике: три биссектрисы сходятся в центре вписанной окружности, и прямой угол уходит в клапан, который ложится внутрь треугольника и оставляет выемку. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built on a rabbit ear in a right triangle: the three angle bisectors meet at the incentre, and the right angle goes into a flap that lies inside the triangle and leaves a notch. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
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
    },
    {
      // The rabbit ear as a collapse of its four creases: the engine's rabbitEar op
      // takes three lines, and a vertex of three creases cannot lie flat.
      do: [
        collapse({
          creases: [
            { from: P.corner('tl'), to: INCENTRE, layers: 'all' },
            { from: P.corner('br'), to: INCENTRE, layers: 'all' },
            { from: P.now(1, 1), to: INCENTRE, layers: 'all' },
            { from: P.now(H, 1), to: INCENTRE, layers: 'all' },
          ],
        }),
      ],
      say: bi(
        'Сделайте «заячье ухо» на прямом угле. Наметьте биссектрисы двух острых углов, сложив верхний и правый края к длинному краю; они пересекутся внутри треугольника. Сведите оба края к длинному краю одновременно: прямой угол поднимется узким клапаном, и его нужно положить кончиком к длинному краю, прогладив короткую складку от точки пересечения к верхнему краю.',
        'Rabbit-ear the right angle. Crease the bisectors of the two sharp corners by folding the top and right edges to the long edge; they cross inside the triangle. Bring both edges to the long edge at once: the right angle rises as a narrow flap, and you lay it down with its tip towards the long edge, creasing the short fold from the crossing to the top edge.',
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
  ],
  // Silhouette by hand: the top and right edges fold onto the long edge about the
  // bisectors from (0,1) and (1,0), which meet at the incentre (√2/2, √2/2); the
  // right angle becomes a flap lying inside, so the outline is the triangle
  // (0,1), (1,0) and the notch at the incentre.
  expect: { flat: { silhouette: [[0, 1], [1, 0], [H, H]], tol: 0.01 } },
};

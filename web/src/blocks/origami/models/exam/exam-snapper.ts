// Exam model: a talking snapper (a mouth that opens and closes) from a triangle.
// Hidden from the catalogue (R-P14-1); used by the part 2 exam (predict three steps
// in a row, see roles.ts). Its action opens and closes the mouth.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, tag, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

// After step 1 the triangle is (0,1), (1,1), (1,0) with the right angle at (1,1),
// where both layers have a corner: the top layer's is paper (0,0), the back
// layer's is paper (1,1). Both fold to the centre along x + y = 3/2.
const CORNER_LINE = O2(P.corner('tr'), P.center());

export const examSnapper: ModelDef = {
  id: 'origami.model.exam-snapper',
  title: bi('Болтушка', 'Chatterbox'),
  blurb: bi(
    'Говорящий клюв из треугольника: сожмите его сзади, и рот открывается и закрывается.',
    'A talking beak from a triangle: squeeze it from behind, and the mouth opens and closes.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена из треугольника: прямой угол обоих слоёв сложен к центру листа, один вперёд и один назад, а затем треугольник сложен пополам, и два загнутых угла становятся губами. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from a triangle: the right angle of both layers is folded to the centre of the sheet, one forward and one behind, and then the triangle is folded in half, so that the two folded corners become the lips. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'action', hidden: true, tags: ['exam', 'action', 'mouth', 'toy'], occasions: ['children'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.action-model'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], start: 'colour-up', front: 'paper.yellow', back: 'paper.red', kinds: ['kami'] },
  difficulty: 2,
  minutes: 5,
  steps: [
    {
      do: [valley({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl') })],
      say: bi(
        'Положите лист жёлтой стороной вверх и сложите его пополам по диагонали, совместив левый нижний угол с правым верхним. Прямой угол треугольника окажется справа вверху.',
        'Lay the sheet yellow side up and fold it in half along the diagonal, bringing the bottom left corner to the top right one. The right angle of the triangle is at the top right.',
      ),
      check: bi('Сложенный край идёт от левого верхнего угла к правому нижнему.', 'The folded edge runs from the top left corner to the bottom right one.'),
    },
    {
      do: [valley({ line: CORNER_LINE, moving: P.corner('bl'), layers: 'top' })],
      say: bi(
        'Сложите прямой угол верхнего слоя долиной к середине длинного края. Красная изнанка угла станет верхней губой.',
        'Valley-fold the right angle of the top layer to the middle of the long edge. The red back of the corner becomes the upper lip.',
      ),
      check: bi('Кончик угла касается середины длинного края, и сверху виден красный треугольник.', 'The tip of the corner touches the middle of the long edge, and a red triangle shows on top.'),
      mistakes: [
        {
          do: [valley({ line: CORNER_LINE, moving: P.corner('bl'), layers: 'all' })],
          why: bi('Сложены оба слоя сразу, и губа вышла одна. Сложите только верхний слой, а задний сложите в следующем шаге назад.', 'Both layers are folded at once, so there is only one lip. Fold the top layer only, and fold the back one behind in the next step.'),
        },
        {
          do: [mountain({ line: CORNER_LINE, moving: P.corner('bl'), layers: 'top' })],
          why: bi('Верхний угол ушёл назад, между слоями, и губы не видно. Сложите его к себе.', 'The top corner went behind, between the layers, so the lip is hidden. Fold it towards you.'),
        },
      ],
    },
    {
      do: [mountain({ line: CORNER_LINE, moving: P.corner('tr'), layers: { behind: true } })],
      say: bi(
        'Отогните прямой угол заднего слоя горой назад по той же линии. Он станет нижней губой.',
        'Mountain-fold the right angle of the back layer behind along the same line. It becomes the lower lip.',
      ),
      check: bi('Спереди и сзади лежат одинаковые треугольники губ, а прямого угла у фигуры больше нет.', 'Identical lip triangles lie at the front and at the back, and the figure no longer has a right angle.'),
      mistakes: [
        {
          do: [valley({ line: CORNER_LINE, moving: P.corner('tr'), layers: { behind: true } })],
          why: bi('Задний угол сложен вперёд и лёг между слоями на верхнюю губу. Его отгибают назад, на обратную сторону.', 'The back corner is folded forward and lies between the layers on the upper lip. It folds behind, to the back.'),
        },
        {
          do: [mountain({ line: O2(P.corner('tr'), P.now(0.75, 0.75)), moving: P.corner('tr'), layers: { behind: true } })],
          why: bi('Задний угол отогнут меньше, чем передний, и губы разного размера. Обе губы сгибают по одной линии к середине длинного края.', 'The back corner is folded less than the front one, so the lips differ in size. Both lips fold along the same line to the middle of the long edge.'),
        },
      ],
    },
    {
      do: [tag('mouth', { flapAt: P.corner('tl') }), valley({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl'), layers: 'all', name: 'half' })],
      say: bi(
        'Сложите фигуру пополам долиной по линии от середины губ к середине длинного края, совместив левый угол с правым. Губы оказываются снаружи, а сжимая фигуру сзади, вы открываете рот.',
        'Fold the figure in half with a valley fold along the line from the middle of the lips to the middle of the long edge, bringing the left corner to the right one. The lips stay outside, and squeezing the figure from behind opens the mouth.',
      ),
      check: bi('Обе половины совпали, губы смотрят вверх, а сзади фигуру можно сжать двумя пальцами.', 'Both halves coincide, the lips point up, and you can squeeze the figure from behind with two fingers.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('tl'), P.now(1, 0.5)), moving: P.corner('tl'), layers: 'all' })],
          why: bi('Левый угол совмещён не с правым углом, а с краем губы, и половины не совпали. Совместите угол с углом.', 'The left corner is brought to the edge of the lip instead of the right corner, so the halves do not match. Bring corner to corner.'),
        },
      ],
    },
  ],
  final: {
    // The mouth opens wide, by 65°, and is seen from the side, along the hinge of the jaws:
    // the half fold opens, and the lips keep their own folds.
    shaping: [{ kind: 'fold', crease: 'half', angle: 115 }],
    view: { yaw: -45, pitch: 65 },
    action: {
      kind: 'talk',
      frames: [
        [{ kind: 'fold', crease: 'half', angle: 178 }],
        [{ kind: 'fold', crease: 'half', angle: 145 }],
        [{ kind: 'fold', crease: 'half', angle: 178 }],
      ],
    },
  },
  // Silhouette by hand (checked with an independent polygon simulator). After
  // steps 2–3 the outline is (0,1), (1,0), (1,1/2), (1/2,1): both lips lie inside.
  // Step 4 folds (0,1) onto (1,0), that is along y = x, and sends the upper-left half onto the lower-right one, leaving
  // (1,0), (1,1/2), (3/4,3/4), (1/2,1/2).
  expect: { flat: { silhouette: [[1, 0], [1, 0.5], [0.75, 0.75], [0.5, 0.5]], tol: 0.01 } },
};

import { bi } from '../../../../core/i18n';
import { O2 } from '../../../../engine/fold/axioms';
import { collapse, foldUnfold, rotate, squash, turnOver, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { BASE_ORIGIN, BASE_PAPER, baseCatalog } from './_common';

// Result: a triangle with its point (the sheet's centre) at the top and the
// four paper corners along the bottom edge; two flaps on each side.
// Coloured side outside. Creases 'diag-a', 'diag-b', 'mid-v', 'mid-h'.
export const waterbomb: ModelDef = {
  id: 'origami.base.waterbomb',
  title: bi('Базовая форма «водяная бомбочка»', 'Waterbomb base'),
  blurb: bi(
    'Двойной треугольник: из него надувают водяную бомбочку и складывают тюльпан, кролика и десятки других моделей.',
    'A double triangle: the waterbomb itself is inflated from it, and the tulip, the rabbit and dozens of other models start here.',
  ),
  origin: BASE_ORIGIN('A traditional base, also called the double triangle.', 'Традиционная базовая форма, её ещё называют двойным треугольником.'),
  catalog: baseCatalog(['triangle', 'waterbomb'], ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.collapse']),
  paper: BASE_PAPER,
  difficulty: 1,
  minutes: 4,
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'diag-a' }), foldUnfold({ line: L.diag('b'), moving: P.corner('bl'), name: 'diag-b' })],
      say: bi('Белой стороной вверх сложите лист по обеим диагоналям, каждый раз разворачивая его.', 'White side up, fold the sheet along both diagonals, unfolding it each time.'),
      check: bi('Две диагональные складки пересекаются в центре листа.', 'Two diagonal creases cross at the centre of the sheet.'),
    },
    { do: [turnOver()], say: bi('Переверните лист цветной стороной вверх.', 'Turn the sheet over, coloured side up.') },
    {
      do: [
        foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br'), name: 'mid-v' }),
        foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('tl'), name: 'mid-h' }),
      ],
      say: bi('Сложите лист пополам в обе стороны, каждый раз разворачивая его.', 'Fold the sheet in half both ways, unfolding it each time.'),
      check: bi('На этой стороне складки пополам прогнуты впадиной, а диагонали выступают гребнями.', 'On this side the midline creases are troughs, and the diagonals stand up as ridges.'),
    },
    {
      do: [collapse({ creases: [{ line: L.crease('diag-a') }, { line: L.crease('diag-b') }, { line: L.crease('mid-h') }] })],
      say: bi(
        'Сведите левую и правую стороны внутрь по готовым складкам и прижмите верх: лист сложится в треугольник.',
        'Push the left and right sides inward along the existing creases and press the top down: the sheet collapses into a triangle.',
      ),
      check: bi('Получился треугольник шириной в лист, по два клапана с каждой стороны.', 'The result is a triangle as wide as the sheet, with two flaps on each side.'),
    },
    { do: [rotate({ deg: 90 })], say: bi('Поверните треугольник вершиной вверх.', 'Rotate the triangle so that its point is at the top.') },
  ],
  expect: { flat: { silhouette: [[-0.25, 0.25], [0.75, 0.25], [0.25, 0.75]], tol: 0.01 } },
  alternatives: [
    {
      id: 'origami.base.waterbomb.by-hand',
      title: bi('Базовая форма «водяная бомба» без коллапса', 'Waterbomb base without the collapse'),
      blurb: bi(
        'Та же базовая форма, сложенная по шагам: лист дважды складывают пополам в квадрат, а потом расплющивают оба клапана в треугольники.',
        'The same base folded step by step: the sheet is folded in half twice into a square, and then both of its flaps are squashed into triangles.',
      ),
      note: bi(
        'Предварительных складок здесь нет, зато дважды нужно расплющить клапан: этот приём понадобится в лягушке и лилии.',
        'There are no precreases here, but a flap has to be squashed twice: the frog and the lily need this move.',
      ),
      difficulty: 2,
      minutes: 4,
      steps: [
        {
          do: [valley({ line: L.now([0, 0.5], [1, 0.5]), moving: P.now(0.5, 0.1) })],
          say: bi('Положите квадрат белой стороной вверх и сложите его пополам снизу вверх.', 'Lay the square white side up and fold it in half from bottom to top.'),
          check: bi('Получился прямоугольник в два слоя, и цветная сторона оказалась снаружи.', 'The result is a rectangle of two layers, with the coloured side outside.'),
        },
        {
          do: [valley({ line: L.now([0.5, 0.5], [0.5, 1]), moving: P.now(0.1, 0.75) })],
          say: bi('Сложите прямоугольник ещё раз пополам, слева направо.', 'Fold the rectangle in half again, from left to right.'),
          check: bi(
            'Получился квадрат в четверть листа и в четыре слоя, а в его нижнем левом углу находится центр листа.',
            'The result is a square a quarter of the sheet, four layers thick, and the centre of the sheet lies at its bottom left corner.',
          ),
        },
        {
          do: [squash({ moving: P.now(0.9, 0.6), line: L.now([0.5, 0.5], [1, 1]) })],
          say: bi(
            'Поднимите верхний клапан вертикально, раскройте его кармашек и прижмите клапан к столу, сгибая его слои по диагонали квадрата, которая идёт от центра листа, так, чтобы клапан лёг треугольником.',
            'Lift the top flap upright, open its pocket and press the flap down, creasing its layers along the diagonal of the square that starts at the centre of the sheet, so that the flap lies flat as a triangle.',
          ),
          check: bi('Верхний клапан лёг треугольником, и одна из его вершин находится в центре листа.', 'The top flap lies flat as a triangle, and one of its points is at the centre of the sheet.'),
        },
        {
          do: [turnOver()],
          say: bi('Переверните модель.', 'Turn the model over.'),
        },
        {
          do: [squash({ moving: P.now(0.1, 0.6), line: L.now([0.5, 0.5], [0, 1]) })],
          say: bi(
            'Так же поднимите, раскройте и расплющите в треугольник второй клапан, который теперь лежит сверху.',
            'In the same way, lift, open and squash into a triangle the second flap, which now lies on top.',
          ),
          check: bi('Получился треугольник шириной в лист, по два клапана с каждой стороны.', 'The result is a triangle as wide as the sheet, with two flaps on each side.'),
        },
        { do: [rotate({ deg: 180 })], say: bi('Поверните треугольник вершиной вверх.', 'Rotate the triangle so that its point is at the top.') },
      ],
      expect: { flat: { silhouette: [[-0.25, 0.25], [0.75, 0.25], [0.25, 0.75]], tol: 0.01 } },
    },
  ],
};

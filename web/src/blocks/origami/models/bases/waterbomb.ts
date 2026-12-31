import { bi } from '../../../../core/i18n';
import { O2 } from '../../../../engine/fold/axioms';
import { collapse, foldUnfold, rotate, turnOver } from '../../../../engine/fold/ops';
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
  catalog: baseCatalog(['triangle', 'waterbomb'], ['origami.valley', 'origami.mountain', 'origami.fold-unfold', 'origami.collapse']),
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
};

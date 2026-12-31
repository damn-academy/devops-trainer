import { bi } from '../../../../core/i18n';
import { O2 } from '../../../../engine/fold/axioms';
import { collapse, foldUnfold, rotate, turnOver } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { BASE_ORIGIN, BASE_PAPER, baseCatalog } from './_common';

// Result: a square standing on one corner, the open end (all four paper corners)
// at the bottom, the closed point (the sheet's centre) at the top. Coloured side
// outside. Creases named 'mid-v', 'mid-h' (midlines), 'diag-a', 'diag-b'.
export const preliminary: ModelDef = {
  id: 'origami.base.preliminary',
  title: bi('Базовая форма «квадрат»', 'Preliminary base'),
  blurb: bi(
    'Квадрат складывается сам в себя по намеченным линиям: так начинаются журавль, лягушка и лилия.',
    'The square collapses into itself along its creases: the crane, the frog and the lily all start here.',
  ),
  origin: BASE_ORIGIN('A traditional base, also called the square base.', 'Традиционная базовая форма, её ещё называют двойным квадратом.'),
  catalog: baseCatalog(['square', 'preliminary'], ['origami.valley', 'origami.mountain', 'origami.fold-unfold', 'origami.collapse']),
  paper: BASE_PAPER,
  difficulty: 1,
  minutes: 4,
  steps: [
    {
      do: [
        foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br'), name: 'mid-v' }),
        foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('tl'), name: 'mid-h' }),
      ],
      say: bi(
        'Белой стороной вверх сложите квадрат пополам слева направо и разверните, затем снизу вверх и снова разверните.',
        'White side up, fold the square in half from left to right and unfold, then from bottom to top and unfold again.',
      ),
      check: bi('Две складки делят лист на четыре равных квадрата и пересекаются в центре.', 'Two creases divide the sheet into four equal squares and cross at the centre.'),
    },
    {
      do: [turnOver()],
      say: bi('Переверните лист цветной стороной вверх.', 'Turn the sheet over, coloured side up.'),
    },
    {
      do: [
        foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'diag-a' }),
        foldUnfold({ line: L.diag('b'), moving: P.corner('bl'), name: 'diag-b' }),
      ],
      say: bi('Сложите лист по обеим диагоналям, каждый раз разворачивая его обратно.', 'Fold the sheet along both diagonals, unfolding it each time.'),
      check: bi('На этой стороне диагонали прогнуты впадиной, а складки пополам выступают гребнями.', 'On this side the diagonals are troughs, and the midline creases stand up as ridges.'),
    },
    {
      do: [turnOver()],
      say: bi('Снова переверните лист белой стороной вверх.', 'Turn the sheet over again, white side up.'),
    },
    {
      do: [collapse({ creases: [{ line: L.crease('mid-v') }, { line: L.crease('mid-h') }, { line: L.crease('diag-a') }] })],
      say: bi(
        'Сведите три угла к нижнему по готовым складкам: середины сторон уходят внутрь, и лист складывается в маленький квадрат.',
        'Bring three corners down to the fourth along the existing creases: the middles of the sides go inside, and the sheet collapses into a small square.',
      ),
      check: bi('Получился квадрат в четверть листа, по два клапана с каждой стороны.', 'The result is a square a quarter of the sheet, with two flaps on each side.'),
    },
    {
      do: [rotate({ deg: 45 })],
      say: bi('Поверните квадрат так, чтобы открытый конец смотрел вниз.', 'Rotate the square so that the open end points down.'),
    },
  ],
  expect: { flat: { silhouette: [[0.25, -0.10355], [0.60355, 0.25], [0.25, 0.60355], [-0.10355, 0.25]], tol: 0.01 } },
};

import { bi } from '../../../../core/i18n';
import { O2 } from '../../../../engine/fold/axioms';
import { collapse, foldUnfold, rotate, squash, turnOver, valley } from '../../../../engine/fold/ops';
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
  catalog: baseCatalog(['square', 'preliminary'], ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.collapse']),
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
  alternatives: [
    {
      id: 'origami.base.preliminary.by-hand',
      title: bi('Базовая форма «квадрат» без коллапса', 'Preliminary base without the collapse'),
      blurb: bi(
        'Та же базовая форма, сложенная по шагам: треугольник складывают ещё раз пополам, а потом расплющивают оба клапана в квадраты.',
        'The same base folded step by step: the triangle is folded in half once more, and then both of its flaps are squashed into squares.',
      ),
      note: bi(
        'Предварительных складок здесь нет, зато дважды нужно расплющить клапан: это первое знакомство с приёмом, который понадобится в лягушке и лилии.',
        'There are no precreases here, but a flap has to be squashed twice: this is a first meeting with the move that the frog and the lily need.',
      ),
      difficulty: 2,
      minutes: 4,
      steps: [
        {
          do: [valley({ line: L.diag('a'), moving: P.corner('br') })],
          say: bi(
            'Положите квадрат белой стороной вверх и сложите его пополам по диагонали, приложив нижний правый угол к верхнему левому.',
            'Lay the square white side up and fold it in half along the diagonal, bringing the bottom right corner to the top left one.',
          ),
          check: bi('Получился треугольник в два слоя, и цветная сторона оказалась снаружи.', 'The result is a triangle of two layers, with the coloured side outside.'),
        },
        {
          do: [valley({ line: L.now([0, 1], [0.5, 0.5]), moving: P.corner('bl') })],
          say: bi(
            'Сложите треугольник ещё раз пополам: приложите его нижний острый угол к правому, чтобы сгиб прошёл от прямого угла к середине длинной стороны.',
            'Fold the triangle in half again: bring its lower sharp corner to the right one, so that the fold runs from the right angle to the middle of the long side.',
          ),
          check: bi(
            'Получился маленький треугольник в четыре слоя, его прямой угол смотрит вниз, и в этом углу находится центр листа.',
            'The result is a small triangle of four layers, its right angle points down, and the centre of the sheet lies in that corner.',
          ),
        },
        {
          do: [squash({ moving: P.now(0.7, 0.9), line: L.now([0.5, 0.5], [0.5, 1]) })],
          say: bi(
            'Поднимите верхний клапан вертикально, раскройте его кармашек и прижмите клапан к столу, сгибая его слои по вертикальной линии через прямой угол, так, чтобы клапан лёг квадратом.',
            'Lift the top flap upright, open its pocket and press the flap down, creasing its layers along the vertical line through the right angle, so that the flap lies flat as a square.',
          ),
          check: bi(
            'Верхний клапан стал квадратом, и один из его углов совпадает с прямым углом треугольника.',
            'The top flap has become a square, and one of its corners meets the right angle of the triangle.',
          ),
        },
        {
          do: [turnOver()],
          say: bi('Переверните модель.', 'Turn the model over.'),
        },
        {
          do: [squash({ moving: P.now(0.3, 0.9), line: L.now([0.5, 0.5], [0.5, 1]) })],
          say: bi(
            'Так же поднимите, раскройте и расплющите в квадрат второй клапан, который теперь лежит сверху.',
            'In the same way, lift, open and squash into a square the second flap, which now lies on top.',
          ),
          check: bi(
            'Получился квадрат в четверть листа, по два клапана с каждой стороны, а все четыре угла листа сошлись в одном углу квадрата.',
            'The result is a square a quarter of the sheet, with two flaps on each side, and all four corners of the sheet meet at one corner of the square.',
          ),
        },
        {
          do: [rotate({ deg: -135 })],
          say: bi('Поставьте квадрат на угол так, чтобы открытый конец смотрел вниз, как у базовой формы, сложенной коллапсом.', 'Stand the square on its corner so that the open end points down, as in the base made by the collapse.'),
        },
      ],
      expect: { flat: { silhouette: [[0.25, -0.10355], [0.60355, 0.25], [0.25, 0.60355], [-0.10355, 0.25]], tol: 0.01 } },
    },
  ],
};

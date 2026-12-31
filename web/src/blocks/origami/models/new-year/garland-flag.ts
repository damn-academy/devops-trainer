// Garland flag, a course design. Package P2. Checked by the P2 reference simulator.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const garlandFlag: ModelDef = {
  id: 'origami.model.garland-flag',
  title: bi('Флажок для гирлянды', 'Garland flag'),
  blurb: bi('Треугольный флажок, который без клея держится на нитке: из таких флажков собирают гирлянду.', 'A triangular flag that stays on a thread without glue; a garland is made of many such flags.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['garland', 'flag', 'decoration'],
    occasions: ['new-year', 'party', 'birthday', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.precrease', 'origami.rotate', 'origami.garland'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.green', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 2,
  designNote: bi('Флажок — квадрат, сложенный пополам по диагонали; полоска вдоль длинной стороны загибается вокруг нитки и держит флажок без клея, а опорной точкой для неё служит складка первого шага. Перед выпуском база моделей Гилада Аарони (giladorigami.com) проверена на совпадение: флажки и вымпелы там есть, но сложенные иначе, такой последовательности не найдено.', 'The flag is a square folded in half along the diagonal; a strip along the long side wraps around the thread and holds the flag without glue, with the crease from step 1 as its landmark. Before release the Gilad Aharoni database (giladorigami.com) was checked for an identical design: it lists flags and pennants folded differently, and this sequence was not found.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его по диагонали, совместив левый нижний угол с правым верхним, и разверните.', 'Lay the square white side up. Fold it along the diagonal, bringing the lower left corner to the upper right corner, and unfold it.'),
      check: bi('Диагональ идёт от правого нижнего угла к левому верхнему.', 'The diagonal runs from the lower right corner to the upper left corner.'),
    },
    {
      do: [valley({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl') })],
      say: bi('Сложите квадрат пополам по другой диагонали, совместив левый верхний угол с правым нижним. Получится треугольник, и цветная сторона окажется снаружи.', 'Fold the square in half along the other diagonal, bringing the upper left corner to the lower right corner. You get a triangle with the coloured side outside.'),
      check: bi('Треугольник цветной, его длинная сторона идёт по диагонали, а складка первого шага ведёт от середины длинной стороны к прямому углу.', 'The triangle is coloured, its long side runs along the diagonal, and the crease from step 1 leads from the middle of the long side to the right angle.'),
    },
    {
      do: [rotate({ deg: -45 })],
      say: bi('Поверните треугольник так, чтобы длинная сторона легла сверху горизонтально, а прямой угол смотрел вниз.', 'Turn the triangle so that the long side lies horizontally at the top and the right angle points down.'),
      check: bi('Длинная сторона наверху горизонтальна, а прямой угол внизу посередине.', 'The long side is horizontal at the top, and the right angle is at the bottom in the middle.'),
    },
    {
      do: [valley({ line: O2(P.center(), P.paper(0.625, 0.375)), moving: P.center() })],
      say: bi('Положите нитку вдоль верхнего края и загните на неё полоску: сложите верхний край вниз так, чтобы его середина легла на складку первого шага, на четверть пути к нижнему углу. Нитка окажется внутри сгиба.', 'Lay a thread along the top edge and fold a strip over it: fold the top edge down so that its middle lands on the crease from step 1, a quarter of the way to the bottom corner. The thread ends up inside the fold.'),
      check: bi('Вдоль верха флажка идёт белая полоса, а под ней лежит нитка. Следующий флажок нанизывается на ту же нитку рядом.', 'A white band runs along the top of the flag with the thread under it. The next flag goes onto the same thread next to it.'),
      mistakes: [{ do: [mountain({ line: O2(P.center(), P.paper(0.625, 0.375)), moving: P.center() })], why: bi('Полоса загнута назад, и спереди не видно белой каймы. Флажок всё равно будет держаться на нитке, но в гирлянде флажки выйдут разными. Разверните полосу и загните её вперёд.', 'The strip was folded behind, so no white border shows on the front. The flag will still hang on the thread, but the flags in the garland will not match. Unfold the strip and fold it to the front.') }],
    },
  ],
  expect: {
    flat: { silhouette: [[-0.2071, 0.3232], [-0.1187, 0.4116], [1.1187, 0.4116], [1.2071, 0.3232], [1.0303, 0.3232], [0.5, -0.2071], [-0.0303, 0.3232]], tol: 0.01 },
  },
};

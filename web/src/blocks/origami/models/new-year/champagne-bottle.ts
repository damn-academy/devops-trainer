// Champagne bottle, a course design (pass 2: replaces the lucky star, whose
// woven pentagon could not be shown puffed in the 3D view and read as a plain
// pentagon in the blind check).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const champagneBottle: ModelDef = {
  id: 'origami.model.champagne-bottle',
  title: bi('Бутылка шампанского', 'Champagne bottle'),
  blurb: bi('Тёмно-зелёная бутылка с золотой фольгой на горлышке из прямоугольника 2:1, сложенная за четыре шага.', 'A dark green bottle with gold foil on the neck, folded from a 2:1 rectangle in four steps.'),
  origin: {
    kind: 'course',
    note: bi('Модель придумана для курса: фольга получается сменой цвета, а плечи бутылки — двумя наклонными складками назад.', 'Designed for the course: the foil comes from a colour change, and the shoulders of the bottle from two slanted folds behind.'),
    sources: [],
  },
  catalog: {
    category: 'new-year',
    tags: ['bottle', 'champagne', 'party', 'flat'],
    occasions: ['new-year', 'party', 'table'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain'],
  },
  paper: { shape: 'rect', ratio: 0.5, sizeCm: [15, 20], front: 'paper.gold', back: 'paper.darkgreen', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 4,
  designNote: bi(
    'Бутылка складывается из прямоугольника 2:1, который лежит зелёной стороной вверх. Узкую полосу короткого края загибают вперёд, и на верху бутылки появляется золотая фольга. Потом оба угла у этого края отгибают назад по наклонным линиям, которые начинаются на длинных сторонах на трети длины от верха и сходятся к горлышку шириной в треть бутылки, и прямоугольник получает плечи. Перед выпуском нужно вручную сверить базу моделей Гилада Аарони (giladorigami.com) по названию «bottle»: сайт закрыт для автоматических запросов, поэтому сверка с моделями других авторов остаётся за проверяющим.',
    'The bottle is folded from a 2:1 rectangle lying green side up. A narrow strip at one short edge is folded to the front, and gold foil appears at the top of the bottle. Then both corners at that edge are folded behind along slanted lines that start on the long sides a third of the length from the top and close in to a neck a third of the bottle wide, and the rectangle gets shoulders. Before release the Gilad Aharoni database (giladorigami.com) must be checked by hand for the title “bottle”: the site refuses automated requests, so the comparison with other designers’ models is left to the reviewer.',
  ),
  steps: [
    {
      do: [valley({ line: O1(P.paper(0.9, 0), P.paper(0.9, 0.5)), moving: P.paper(0.95, 0.25) })],
      say: bi(
        'Положите прямоугольник зелёной стороной вверх, длинной стороной вдоль стола. Загните правый край на себя узкой полосой шириной в десятую часть длины. Эта полоса станет золотой фольгой на горлышке.',
        'Lay the rectangle green side up with its long side along the table. Fold the right edge towards you as a narrow strip a tenth of the length wide. This strip will become the gold foil on the neck.',
      ),
      check: bi('Вдоль правого края лежит ровная золотая полоса во всю высоту листа.', 'A straight gold strip runs along the right edge over the whole height of the sheet.'),
      mistakes: [
        {
          do: [mountain({ line: O1(P.paper(0.9, 0), P.paper(0.9, 0.5)), moving: P.paper(0.95, 0.25) })],
          why: bi('Полоса загнута назад, и золота спереди не видно. Разверните её и загните вперёд, на зелёную сторону.', 'The strip was folded behind, so no gold shows on the front. Unfold it and fold it to the front, onto the green side.'),
        },
      ],
    },
    {
      do: [mountain({ line: O1(P.now(0.6, 0), P.now(0.9, 0.17)), moving: P.now(0.88, 0.02) })],
      say: bi(
        'Отогните назад нижний угол у золотой полосы по наклонной линии. Линия начинается на нижнем крае на трети длины от золотого края и доходит до золотого края на трети его высоты.',
        'Fold the bottom corner at the gold strip behind along a slanted line. The line starts on the bottom edge a third of the length from the gold edge and reaches the gold edge a third of the way up.',
      ),
      check: bi('Нижний угол у золотого края ушёл назад, и край бутылки стал скошенным, как плечо.', 'The bottom corner at the gold edge has gone behind, and the edge of the bottle now slopes like a shoulder.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.now(0.6, 0), P.now(0.9, 0.17)), moving: P.now(0.88, 0.02) })],
          why: bi('Угол сложен вперёд и лёг на бутылку золотым и зелёным треугольником. Разверните его и отогните назад.', 'The corner was folded to the front and lies on the bottle as a gold and green triangle. Unfold it and fold it behind.'),
        },
      ],
    },
    {
      do: [mountain({ line: O1(P.now(0.6, 0.5), P.now(0.9, 0.33)), moving: P.now(0.88, 0.48) })],
      say: bi(
        'Так же отогните назад верхний угол у золотой полосы. Между двумя скошенными краями остаётся горлышко шириной в треть бутылки.',
        'Fold the top corner at the gold strip behind in the same way. A neck a third of the bottle wide remains between the two sloping edges.',
      ),
      check: bi('Оба плеча скошены одинаково, а золотая фольга осталась только на узком горлышке.', 'Both shoulders slope the same way, and the gold foil now remains only on the narrow neck.'),
    },
    {
      do: [rotate({ deg: 90 })],
      say: bi('Поверните бутылку горлышком вверх.', 'Turn the bottle so that its neck points up.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.2, 0.4], [0.37, 0.7], [0.53, 0.7], [0.7, 0.4], [0.7, -0.2], [0.2, -0.2]], tol: 0.01 },
  },
};

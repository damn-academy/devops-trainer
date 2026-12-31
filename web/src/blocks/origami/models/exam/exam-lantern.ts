// Exam model: a flat New Year lantern: the waterbomb triangle made by pushing both
// top corners of a folded rectangle inside, then the top folded behind as a flat
// lid. Hidden from the catalogue (R-P14-1); used by the part 3 exam (the inside
// reverse fold on a new model, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, insideReverse, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const examLantern: ModelDef = {
  id: 'origami.model.exam-lantern',
  title: bi('Новогодний фонарик', 'New Year lantern'),
  blurb: bi(
    'Плоский фонарик для ёлки: два угла, вдавленные внутрь, дают треугольник, а верх, отогнутый назад, превращает его в фонарь с плоской крышкой.',
    'A flat lantern for the tree: two corners pushed inside give a triangle, and the top folded behind turns it into a lantern with a flat lid.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена из листа, сложенного пополам: оба верхних угла вдавлены внутрь обратными складками, так что получается треугольник «водяной бомбочки», а верхняя половина его высоты отогнута назад и даёт трапецию фонаря. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from a sheet folded in half: both top corners are pushed inside with reverse folds, giving the waterbomb triangle, and the top half of its height is folded behind to give the trapezoid of the lantern. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'new-year', hidden: true, tags: ['exam', 'lantern', 'christmas', 'ornament'], occasions: ['new-year'],
    sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.inside-reverse', 'origami.mountain'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], start: 'colour-up', front: 'paper.red', back: 'paper.gold', kinds: ['kami', 'foil'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [valley({ line: O3(L.edge('top'), L.edge('bottom')), moving: P.corner('tl') })],
      say: bi('Положите лист цветной стороной вверх и сложите его пополам, совместив верхний край с нижним.', 'Lay the sheet colour side up and fold it in half, bringing the top edge to the bottom one.'),
      check: bi('Сложенный край сверху, открытые края снизу.', 'The folded edge is at the top and the open edges at the bottom.'),
    },
    {
      do: [foldUnfold({ line: O3(L.edge('left'), L.edge('right')), moving: P.corner('bl') })],
      say: bi('Сложите прямоугольник пополам слева направо и разверните: вертикальная складка отметит середину.', 'Fold the rectangle in half from left to right and unfold: the vertical crease marks the middle.'),
      check: bi('Посередине прямоугольника проходит вертикальная складка.', 'A vertical crease runs down the middle of the rectangle.'),
    },
    {
      do: [insideReverse({ line: O1(P.center(), P.corner('br')), moving: P.mid('right') })],
      say: bi(
        'Вдавите правый верхний угол внутрь, между слоями, по линии от верхнего конца средней складки к правому нижнему углу. Сложенный край уходит внутрь, и правая половина становится треугольником.',
        'Push the top right corner inside, between the layers, along the line from the top end of the middle crease to the bottom right corner. The folded edge goes inside, and the right half becomes a triangle.',
      ),
      check: bi('Справа получился скат от середины верхнего края к правому нижнему углу, а угол спрятан между слоями.', 'On the right there is a slope from the middle of the top edge to the bottom right corner, and the corner is hidden between the layers.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.center(), P.corner('br')), moving: P.mid('right'), layers: 'all' })],
          why: bi('Угол сложен вперёд поверх слоёв, а не вдавлен внутрь, и спереди лежит лишний треугольник. Раскройте слои и вдавите угол между ними.', 'The corner is folded forward over the layers instead of being pushed inside, and an extra triangle lies at the front. Open the layers and push the corner between them.'),
        },
        {
          do: [insideReverse({ line: O1(P.center(), P.mid('bottom')), moving: P.mid('right') })],
          why: bi('Линия взята вертикально по средней складке, и внутрь ушла вся правая половина. Линия идёт наискось к правому нижнему углу.', 'The line runs straight down the middle crease, and the whole right half went inside. The line runs at a slant to the bottom right corner.'),
        },
      ],
    },
    {
      do: [insideReverse({ line: O1(P.center(), P.corner('bl')), moving: P.mid('left') })],
      say: bi(
        'Так же вдавите внутрь левый верхний угол. Получится треугольник, у которого все слои спрятаны внутри: это базовая форма «водяная бомбочка».',
        'Push the top left corner inside in the same way. You get a triangle with all the layers hidden inside: this is the waterbomb base.',
      ),
      check: bi('Треугольник симметричен, его вершина — середина верхнего края, а основание — нижний край листа.', 'The triangle is symmetric, its apex is the middle of the top edge, and its base is the bottom edge of the sheet.'),
    },
    {
      do: [mountain({ line: O2(P.center(), P.mid('bottom')), moving: P.center(), layers: 'all' })],
      say: bi(
        'Отогните вершину треугольника горой назад так, чтобы она легла сзади на середину нижнего края, захватив все слои. Сверху появится прямая крышка, и треугольник станет фонариком.',
        'Mountain-fold the apex of the triangle behind so that it lies at the back on the middle of the bottom edge, taking all the layers. A straight lid appears at the top, and the triangle becomes a lantern.',
      ),
      check: bi('Фонарик — трапеция, крышка вдвое короче основания, а вершины треугольника спереди не видно.', 'The lantern is a trapezoid, the lid half as long as the base, and the apex of the triangle is not visible at the front.'),
      mistakes: [
        {
          do: [mountain({ line: O2(P.center(), P.now(0.5, 0.25)), moving: P.center(), layers: 'all' })],
          why: bi('Вершина отогнута до половины высоты, и крышка вышла слишком широкой. Опорная точка — середина нижнего края.', 'The apex is folded only to half the height, and the lid came out too wide. The landmark is the middle of the bottom edge.'),
        },
      ],
    },
  ],
  // Silhouette by hand, in the frame of the waterbomb triangle (0,0), (1,0),
  // (1/2,1/2): the apex goes onto (1/2,0), so the line is y = 1/4, which cuts the
  // slanted sides at (1/4,1/4) and (3/4,1/4). The folded part lies behind, inside.
  expect: { flat: { silhouette: [[0, 0], [1, 0], [0.75, 0.25], [0.25, 0.25]], tol: 0.01 } },
};

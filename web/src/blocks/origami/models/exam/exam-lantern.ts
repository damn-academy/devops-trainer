// Exam model: a flat New Year lantern: the waterbomb triangle made by pushing both
// top corners of a folded rectangle inside, then the top folded behind as a flat
// lid. Hidden from the catalogue (R-P14-1); used by the part 3 exam (the inside
// reverse fold on a new model, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, insideReverse, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const examLantern: ModelDef = {
  id: 'origami.model.exam-lantern',
  title: bi('Новогодний фонарик', 'New Year lantern'),
  blurb: bi(
    'Красный фонарик с петелькой: два угла, вдавленные внутрь, дают треугольник, вершина превращается в петельку, а бока уходят назад и делают корпус прямым.',
    'A red lantern with a loop: two corners pushed inside give a triangle, the apex becomes the loop, and the sides go behind to make the body straight.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена из листа, сложенного пополам: оба верхних угла вдавлены внутрь обратными складками, так что получается треугольник «водяной бомбочки». Во втором проходе модель переделана, потому что плоская трапеция не читалась как фонарь: вершина отгибается вперёд и возвращается вверх петелькой, бока уходят назад по вертикалям через концы верхнего края, а нижние углы скругляются. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from a sheet folded in half: both top corners are pushed inside with reverse folds, giving the waterbomb triangle. In the second pass the model was redesigned because the flat trapezoid did not read as a lantern: the apex is folded forward and comes back up as a loop, the sides go behind along verticals through the ends of the top edge, and the bottom corners are rounded off. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'new-year', hidden: true, tags: ['exam', 'lantern', 'christmas', 'ornament'], occasions: ['new-year'],
    sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.inside-reverse', 'origami.valley', 'origami.mountain'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.red', back: 'paper.gold', kinds: ['kami', 'foil'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [valley({ line: O3(L.edge('top'), L.edge('bottom')), moving: P.corner('tl') })],
      say: bi('Положите лист золотой стороной вверх и сложите его пополам, совместив верхний край с нижним. Снаружи окажется красная сторона.', 'Lay the sheet gold side up and fold it in half, bringing the top edge to the bottom one. The red side ends up outside.'),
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
      do: [valley({ line: L.now([0, 1 / 3], [1, 1 / 3]), moving: P.center(), layers: 'top' })],
      say: bi(
        'Сложите вершину треугольника вниз, к себе, по горизонтальной линии, которая отсекает верхнюю треть его высоты. Отогнутый уголок ляжет на лицевую сторону, а у треугольника появится прямой верхний край.',
        'Fold the apex of the triangle down towards you along the horizontal line that cuts off the top third of its height. The folded corner lies on the front, and the triangle gets a straight top edge.',
      ),
      check: bi('Сверху прямой край, а на лицевой стороне лежит маленький треугольник вершиной вниз.', 'The top edge is straight, and a small triangle lies on the front with its point down.'),
      mistakes: [
        {
          do: [valley({ line: L.now([0, 0.25], [1, 0.25]), moving: P.center(), layers: 'top' })],
          why: bi('Вершина сложена по середине высоты, и её кончик лёг на нижний край. Корпус вышел низким и широким. Разверните вершину и сложите её так, чтобы отогнулась только верхняя треть.', 'The apex was folded at half the height, and its point landed on the bottom edge, so the body came out low and wide. Unfold the apex and fold it so that only the top third turns down.'),
        },
      ],
    },
    {
      do: [valley({ line: L.now([0, 0.29], [1, 0.29]), moving: P.center(), layers: 'top' })],
      say: bi(
        'Отогните кончик маленького треугольника обратно вверх так, чтобы он немного выступил над верхним краем. Этот выступ станет петелькой, за которую фонарик вешают на ёлку.',
        'Fold the point of the small triangle back up so that it sticks out a little above the top edge. This point becomes the loop by which the lantern hangs on the tree.',
      ),
      check: bi('Над серединой верхнего края торчит маленький треугольный выступ.', 'A small triangular point sticks up above the middle of the top edge.'),
    },
    {
      do: [mountain({ line: L.now([1 / 3, 0], [1 / 3, 1]), moving: P.now(0.1, 0.05), layers: 'all' }), mountain({ line: L.now([2 / 3, 0], [2 / 3, 1]), moving: P.now(0.9, 0.05), layers: 'all' })],
      say: bi(
        'Отогните назад левую и правую части по вертикальным линиям, которые проходят через концы верхнего края, захватив все слои. Корпус фонарика станет прямым и почти квадратным.',
        'Fold the left and right parts behind along the vertical lines through the ends of the top edge, taking all the layers. The body of the lantern becomes straight and almost square.',
      ),
      check: bi('Боковые стороны вертикальны, а косые края треугольника спрятались сзади.', 'The sides are vertical, and the slanted edges of the triangle are hidden at the back.'),
    },
    {
      do: [mountain({ line: L.now([1 / 3, 0.05], [1 / 3 + 0.05, 0]), moving: P.now(0.34, 0.01), layers: 'all' }), mountain({ line: L.now([2 / 3, 0.05], [2 / 3 - 0.05, 0]), moving: P.now(0.66, 0.01), layers: 'all' })],
      say: bi(
        'Отогните назад оба нижних угла маленькими косыми складками, чтобы низ фонарика скруглился.',
        'Fold both bottom corners behind with small slanted folds so that the bottom of the lantern is rounded.',
      ),
      check: bi('Внизу фонарика срезаны оба угла, а сверху над корпусом висит петелька.', 'Both bottom corners of the lantern are cut off, and the loop rises above the body.'),
    },
  ],
  // Checked against the gate render: the body runs from x = 1/3 to 2/3 and up to y = 1/3,
  // the loop rises to y ≈ 0.413, the bottom corners are cut by 0.05.
  expect: { flat: { silhouette: [[0.3833, 0], [0.3333, 0.05], [0.3333, 0.3333], [0.42, 0.3333], [0.5, 0.4133], [0.58, 0.3333], [0.6667, 0.3333], [0.6667, 0.05], [0.6167, 0]], tol: 0.01 } },
};

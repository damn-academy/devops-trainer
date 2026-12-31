// Exam model: a flat New Year lantern from two squash folds; the top is folded
// behind so the lantern gets a flat lid. Hidden from the catalogue (R-P14-1); used
// by the part 3 exam (the squash fold on a new model, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, squash, tag, turnOver, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const examLantern: ModelDef = {
  id: 'origami.model.exam-lantern',
  title: bi('Новогодний фонарик', 'New Year lantern'),
  blurb: bi(
    'Плоский фонарик для ёлки: два расплющивания дают треугольник, а верх, отогнутый назад, превращает его в фонарь с плоской крышкой.',
    'A flat lantern for the tree: two squash folds give a triangle, and the top folded behind turns it into a lantern with a flat lid.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена из листа, сложенного вчетверо: клапан расплющен спереди и сзади, так что получается треугольник «водяной бомбочки», а верхняя половина его высоты отогнута назад и даёт трапецию фонаря. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from a sheet folded in four: the flap is squashed at the front and at the back, giving the waterbomb triangle, and the top half of its height is folded behind to give the trapezoid of the lantern. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'new-year', hidden: true, tags: ['exam', 'lantern', 'christmas', 'ornament'], occasions: ['new-year'],
    sheets: 1, bases: ['origami.waterbomb-base'], techniques: ['origami.squash', 'origami.mountain'],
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
      do: [valley({ line: O3(L.edge('left'), L.edge('right')), moving: P.corner('bl') })],
      say: bi('Сложите полученный прямоугольник пополам ещё раз, совместив левый край с правым. Лист сложен вчетверо.', 'Fold the rectangle in half again, bringing the left edge to the right one. The sheet is now folded in four.'),
      check: bi('Перед вами квадрат, у которого слева сверху сходятся два сгиба, а справа снизу лежат все углы листа.', 'You see a square where two folds meet at the top left, and all the corners of the sheet lie at the bottom right.'),
    },
    {
      do: [tag('front', { flapAt: P.corner('bl') }), squash({ flap: 'front' })],
      say: bi(
        'Поднимите верхний клапан вертикально по средней линии, раскройте его кармашек и расплющьте вправо так, чтобы складка внутри кармашка легла на среднюю линию. Получится треугольник, наполовину лежащий на квадрате.',
        'Lift the top flap upright along the midline, open its pocket and squash it to the right so that the crease inside the pocket lies on the midline. You get a triangle lying half over the square.',
      ),
      check: bi('Справа лежит треугольник, его вершина на середине верхнего края, а складки симметричны относительно средней линии.', 'A triangle lies on the right, its apex at the middle of the top edge, with the creases symmetric about the midline.'),
      mistakes: [
        {
          do: [tag('front', { flapAt: P.corner('bl') }), valley({ line: O3(L.edge('left'), L.edge('right')), moving: P.corner('bl'), layers: { flap: 'front' } })],
          why: bi('Клапан просто перекинут вправо, кармашек не раскрыт. Откройте кармашек пальцем и прижмите его так, чтобы внутренняя складка легла на середину.', 'The flap is only swung to the right, and the pocket is not opened. Open the pocket with a finger and press it so that the inner crease lies on the middle.'),
        },
      ],
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните модель слева направо.', 'Turn the model over from left to right.'),
      check: bi('Сзади остался квадратный клапан, который тоже нужно расплющить.', 'At the back a square flap remains, and it needs to be squashed too.'),
    },
    {
      do: [tag('back', { flapAt: P.corner('br') }), squash({ flap: 'back' })],
      say: bi(
        'Расплющьте этот клапан так же. Получится большой треугольник, нижний край которого — бывший нижний край листа, а вершина — его центр.',
        'Squash this flap in the same way. You get a large triangle whose bottom edge is the former bottom edge of the sheet and whose apex is its centre.',
      ),
      check: bi('Треугольник одинаков спереди и сзади, вершина наверху закрыта, а снизу открыты края.', 'The triangle is the same at the front and at the back, the apex at the top is closed, and the edges at the bottom are open.'),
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
          do: [valley({ line: O2(P.center(), P.mid('bottom')), moving: P.center(), layers: 'all' })],
          why: bi('Вершина сложена вперёд и закрыла фонарик спереди. Контур тот же, но лицевая сторона испорчена; отогните вершину назад.', 'The apex is folded forward and covers the lantern’s face. The outline is the same, but the front is spoiled; fold the apex behind.'),
        },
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

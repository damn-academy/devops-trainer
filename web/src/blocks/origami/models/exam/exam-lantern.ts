// Exam model: a flat New Year lantern: the waterbomb triangle made by pushing both
// top corners of a folded rectangle inside, then a diamond, a tall body with a lid,
// a base and two rib pleats. Hidden from the catalogue (R-P14-1); used by the part 3 exam (the inside
// reverse fold on a new model, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, insideReverse, mountain, pleat, valley } from '../../../../engine/fold/ops';
import { O1, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

/** Steps 6 to 8: where the sides go behind, the lid and base, and the two rib pleats (folded frame). */
const SIDE = 0.33;
const CAP_TOP = 0.45;
const CAP_BOTTOM = 0.05;
const RIB = 0.06;
const PLEAT = 0.02;

export const examLantern: ModelDef = {
  id: 'origami.model.exam-lantern',
  title: bi('Новогодний фонарик', 'New Year lantern'),
  blurb: bi(
    'Высокий красный фонарик с крышкой и донцем. Два угла, вдавленные внутрь, дают треугольник, из треугольника складывается ромб, бока ромба уходят назад, а две узкие складки-молнии становятся рёбрами корпуса.',
    'A tall red lantern with a lid and a base: two corners pushed inside give a triangle, the triangle becomes a diamond, the sides go behind, and two narrow pleats become the ribs of the body.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена из листа, сложенного пополам: оба верхних угла вдавлены внутрь обратными складками, и получается базовая форма «двойной треугольник». Затем углы передних и задних клапанов поднимают к вершине, как при складывании водяной бомбочки, бока ромба отгибают назад, кончики сверху и снизу отгибают в крышку и донце, а две узкие вертикальные складки-молнии сужают верх и низ и рисуют рёбра. Высокий корпус с рёбрами, узкой крышкой и узким донцем делает модель похожей на китайский фонарик. Цветных деталей у фонарика нет: каждый клапан на лицевой стороне базовой формы связан с внутренними слоями, поэтому видна только красная сторона бумаги.',
    'Built from a sheet folded in half: both top corners are pushed inside with reverse folds, giving the triangle of the waterbomb base. Then the corners of the front and back flaps are folded up to the apex as on a waterbomb, the sides of the diamond go behind, the tips at the top and bottom are folded back into a lid and a base, and two narrow vertical pleats narrow the top and the bottom and draw the ribs. The tall ribbed body with a narrow lid and a narrow base makes the model look like a Chinese lantern. There are no coloured details: every flap on the front of the base is joined to the inner layers, so only the red side shows.',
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
      check: bi('Сложенный край оказался сверху, а открытые края снизу.', 'The folded edge is at the top and the open edges at the bottom.'),
    },
    {
      do: [foldUnfold({ line: O3(L.edge('left'), L.edge('right')), moving: P.corner('bl') })],
      say: bi('Сложите прямоугольник пополам слева направо и разверните: вертикальный сгиб отметит середину.', 'Fold the rectangle in half from left to right and unfold: the vertical crease marks the middle.'),
      check: bi('Посередине прямоугольника проходит вертикальный сгиб.', 'A vertical crease runs down the middle of the rectangle.'),
    },
    {
      do: [insideReverse({ line: O1(P.center(), P.corner('br')), moving: P.mid('right') })],
      say: bi(
        'Вогните правый верхний угол внутрь, между слоями, внутренней обратной складкой по линии от верхнего конца среднего сгиба к правому нижнему углу. Сложенный край уходит внутрь, и правая половина становится треугольником.',
        'Inside-reverse-fold the top right corner between the layers along the line from the top end of the middle crease to the bottom right corner. The folded edge goes inside, and the right half becomes a triangle.',
      ),
      check: bi('Справа получился скат от середины верхнего края к правому нижнему углу, а угол спрятан между слоями.', 'On the right there is a slope from the middle of the top edge to the bottom right corner, and the corner is hidden between the layers.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.center(), P.corner('br')), moving: P.mid('right'), layers: 'all' })],
          why: bi('Угол сложен вперёд поверх слоёв, а не вдавлен внутрь, и спереди лежит лишний треугольник. Раскройте слои и вдавите угол между ними.', 'The corner is folded forward over the layers instead of being pushed inside, and an extra triangle lies at the front. Open the layers and push the corner between them.'),
        },
        {
          do: [insideReverse({ line: O1(P.center(), P.mid('bottom')), moving: P.mid('right') })],
          why: bi('Линия взята вертикально по среднему сгибу, и внутрь ушла вся правая половина. Линия должна идти наискось от верхнего конца среднего сгиба к правому нижнему углу.', 'The line runs straight down the middle crease, and the whole right half went inside. The line must run at a slant from the top end of the middle crease to the bottom right corner.'),
        },
      ],
    },
    {
      do: [insideReverse({ line: O1(P.center(), P.corner('bl')), moving: P.mid('left') })],
      say: bi(
        'Так же вогните внутрь левый верхний угол. Получится треугольник, у которого все слои спрятаны внутри: это базовая форма «двойной треугольник».',
        'Push the top left corner inside in the same way. You get a triangle with all the layers hidden inside: this is the waterbomb base.',
      ),
      check: bi('Треугольник симметричен: его вершина лежит в середине верхнего края, а основанием служит нижний край листа.', 'The triangle is symmetric, its apex is the middle of the top edge, and its base is the bottom edge of the sheet.'),
    },
    {
      do: [
        valley({ line: L.now([0.5, 0], [0, 0.5]), moving: P.now(0.02, 0.01), layers: { top: 2 } }),
        valley({ line: L.now([0.5, 0], [1, 0.5]), moving: P.now(0.98, 0.01), layers: { top: 2 } }),
        mountain({ line: L.now([0.5, 0], [0, 0.5]), moving: P.now(0.02, 0.01), layers: 'all' }),
        mountain({ line: L.now([0.5, 0], [1, 0.5]), moving: P.now(0.98, 0.01), layers: 'all' }),
      ],
      say: bi(
        'Поднимите оба нижних угла передних клапанов к вершине треугольника, переверните фигуру и так же поднимите углы с другой стороны. Получится ромб, поставленный на угол.',
        'Fold both bottom corners of the front flaps up to the apex of the triangle, turn the model over and fold up the corners on the other side in the same way. You get a diamond standing on a corner.',
      ),
      check: bi('Ромб одинаков с обеих сторон, а его верхний угол совпадает с вершиной треугольника.', 'The diamond is the same on both sides, and its top corner is the apex of the triangle.'),
    },
    {
      do: [
        mountain({ line: L.now([SIDE, 0], [SIDE, 1]), moving: P.now(0.26, 0.25), layers: 'all' }),
        mountain({ line: L.now([1 - SIDE, 0], [1 - SIDE, 1]), moving: P.now(0.74, 0.25), layers: 'all' }),
      ],
      say: bi(
        'Отогните назад левый и правый углы ромба всеми слоями по вертикальным линиям, примерно на треть ширины от каждого угла. Ромб станет высоким шестиугольником, как корпус фонарика.',
        'Fold the left and right corners of the diamond behind through all the layers along vertical lines, about a third of the width in from each corner. The diamond becomes a tall hexagon, like the body of a lantern.',
      ),
      check: bi('Бока стали прямыми и вертикальными, а сверху и снизу остались острые углы.', 'The sides are straight and vertical, and sharp corners are left at the top and the bottom.'),
    },
    {
      do: [
        mountain({ line: L.now([0, CAP_TOP], [1, CAP_TOP]), moving: P.now(0.5, 0.49), layers: 'all' }),
        mountain({ line: L.now([0, CAP_BOTTOM], [1, CAP_BOTTOM]), moving: P.now(0.5, 0.01), layers: 'all' }),
      ],
      say: bi(
        'Отогните назад самые кончики верхнего и нижнего углов. Получатся две узкие плоские площадки, которые станут крышкой и донцем фонарика.',
        'Fold the very tips of the top and bottom corners behind. You get two narrow flat ends, which become the lid and the base of the lantern.',
      ),
      check: bi('Сверху и снизу у фонарика короткие прямые края одинаковой ширины.', 'The lantern has short straight edges of the same width at the top and the bottom.'),
    },
    {
      do: [
        pleat({ lineA: L.now([0.5 - RIB, 0], [0.5 - RIB, 1]), lineB: L.now([0.5 - RIB - PLEAT, 0], [0.5 - RIB - PLEAT, 1]), moving: P.now(0.36, 0.25), layers: 'all' }),
        pleat({ lineA: L.now([0.5 + RIB, 0], [0.5 + RIB, 1]), lineB: L.now([0.5 + RIB + PLEAT, 0], [0.5 + RIB + PLEAT, 1]), moving: P.now(0.64, 0.25), layers: 'all' }),
      ],
      say: bi(
        'По обе стороны от середины сложите через все слои по узкой вертикальной складке-молнии, направив бока к середине. Эти складки станут рёбрами фонарика, а над корпусом и под ним выступят узкие крышка и донце.',
        'On both sides of the middle, make a narrow vertical pleat through all the layers, sides towards the middle. The pleats become the ribs of the lantern, and the narrow lid and base stick out above and below the body.',
      ),
      check: bi(
        'Получился высокий красный фонарик: широкий корпус с двумя рёбрами, а сверху и снизу узкие крышка и донце.',
        'The result is a tall red lantern: a wide body with two ribs, and a narrow lid and base at the top and the bottom.',
      ),
    },
  ],
  // Checked against the gate render: the body runs from x = 0.37 to 0.63, the lid and the base
  // (x = 0.44 to 0.56) stick out to y = 0.45 and 0.05.
  expect: { flat: { silhouette: [[0.55, 0.45], [0.45, 0.45], [0.44, 0.44], [0.44, 0.4], [0.37, 0.33], [0.37, 0.17], [0.44, 0.1], [0.44, 0.06], [0.45, 0.05], [0.55, 0.05], [0.56, 0.06], [0.56, 0.1], [0.63, 0.17], [0.63, 0.33], [0.56, 0.4], [0.56, 0.44]], tol: 0.01 } },
};

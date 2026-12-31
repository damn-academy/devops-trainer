import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, use, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const swallowtail: ModelDef = {
  id: 'origami.model.swallowtail',
  title: bi("Махаон", "Swallowtail"),
  blurb: bi("Жёлтый махаон с широкими передними крыльями и длинными задними крыльями-хвостами, направленными вниз.", "A yellow swallowtail: wide forewings and long tailed hindwings pointing down."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'insects', tags: ["insect", "spring"], occasions: [],
    sheets: 1, bases: ['origami.base.waterbomb'], techniques: ["origami.valley"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.yellow', back: 'paper.white', kinds: ["kami"] },
  difficulty: 1,
  minutes: 8,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «двойной треугольник». Передние клапаны поднимают к вершине и поворачивают наружу вокруг середины нижнего края, и они становятся задними крыльями с длинными хвостами, а углы самой базовой формы остаются передними крыльями. Когда фигуру поворачивают вершиной вниз, вершина становится брюшком. Задние крылья повёрнуты на 30°, и при таком угле их хвосты свисают вниз, как у махаона. Традиционная бабочка из той же базовой формы складывается иначе: в ней вершину загибают за нижний край и складывают фигуру пополам. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В базе 45 моделей со словом «swallowtail» в названии, традиционных среди них нет.", "Designed for the course and folded from the waterbomb base. The front flaps are folded up to the top point and swung outwards about the middle of the bottom edge, so they become the hindwings with long tails, while the corners of the base itself stay as the forewings. When the figure is turned point down, the point becomes the abdomen. The hindwings are swung through 30°, and at this angle their tails hang down as on a swallowtail. The traditional butterfly from the same base folds differently: its top point is folded over the bottom edge and the figure is folded in half. Before publication the model was checked against Gilad Aharoni's origami database (giladorigami.com). The database lists 45 models with \\"),
  steps: [
    use('origami.base.waterbomb'),
    {
      do: [
        valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') }),
        valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') }),
      ],
      say: bi("Положите базовую форму «двойной треугольник» вершиной вверх. Согните нижние углы верхнего слоя, левый и правый, вверх к вершине.", "Lay the waterbomb base with its point at the top. Fold the bottom corners of the top layer, left and right, up to the point."),
      check: bi("На треугольнике лежит ромб из двух клапанов, а нижние углы задних слоёв остались на месте.", "A diamond of two flaps lies on the triangle, and the bottom corners of the back layers have stayed where they were."),
    },
    {
      do: [valley({ line: L.now([0.25, 0.25], [0.3794, 0.733]), moving: P.corner('bl') })],
      say: bi("Поверните правый клапан ромба наружу. Для этого согните его по линии из середины нижнего края вверх и вправо так, чтобы кончик клапана повернулся на 30 градусов и вышел за правую сторону треугольника. Этот клапан станет задним крылом.", "Swing the right flap of the diamond outwards: fold it along a line from the middle of the bottom edge up and to the right, so that its tip turns through 30 degrees and comes out past the right side of the triangle. This flap becomes a hindwing."),
      check: bi("Кончик правого клапана выступает за правую сторону треугольника.", "The tip of the right flap sticks out past the right side of the triangle."),
    },
    {
      do: [valley({ line: L.now([0.25, 0.25], [0.1206, 0.733]), moving: P.corner('br') })],
      say: bi("Так же поверните наружу левый клапан, симметрично правому.", "Swing the left flap out in the same way, symmetrically to the right one."),
      check: bi("Оба задних крыла выступают по бокам одинаково.", "Both hindwings stick out at the sides by the same amount."),
    },
    {
      do: [rotate({ deg: 180 })],
      say: bi("Поверните фигуру вершиной вниз. Углы базовой формы стали широкими передними крыльями, развёрнутые клапаны свисают вниз длинными хвостами задних крыльев, а вершина стала брюшком. Махаон готов.", "Turn the figure point down. The corners of the base have become the wide forewings, the swung flaps hang down as the long tails of the hindwings, and the point has become the abdomen. The swallowtail is finished."),
      check: bi("Широкие передние крылья оказались наверху, задние крылья расходятся вниз, а между ними посередине виден острый кончик брюшка.", "The wide forewings are at the top, the hindwings spread downwards, and the sharp tip of the abdomen sits between them in the middle."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.25, 0.25], [0.3556, 0.3556], [0.5, 0.317], [0.433, 0.433], [0.75, 0.75], [-0.25, 0.75], [0.067, 0.433], [0, 0.317], [0.1444, 0.3556]], tol: 0.01 },
  },
};

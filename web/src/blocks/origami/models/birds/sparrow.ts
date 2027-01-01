// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const sparrow: ModelDef = {
  id: 'origami.model.sparrow',
  title: bi("Воробей", "Sparrow"),
  blurb: bi("Маленький воробей складывается из воздушного змея, а три обратные складки дают ему голову, клюв и задорно поднятый хвост.", "A small bird from the kite base: three reverse folds make the head, the beak and a cocky raised tail."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "small", "simple"], occasions: ["children"],
    sheets: 1, bases: ["origami.base.kite"], techniques: ["origami.mountain", "origami.inside-reverse"],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.brown', back: 'paper.cream', kinds: ["kami"] },
  difficulty: 1,
  minutes: 6,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей». Змея складывают пополам, а голову, клюв и хвост делают тремя обратными складками на его концах. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В базе 105 моделей со словом «sparrow» в названии, из них 3 традиционные.", "Designed for the course and folded from the kite base. The kite is folded in half, and the head, the beak and the tail are three reverse folds at its ends. Before publication the model was checked against Gilad Aharoni's origami database (giladorigami.com). The database lists 105 models with \"sparrow\" in the title, 3 of them traditional."),
  steps: [
    use('origami.base.kite'),
    {
      do: [
        mountain({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' }),
      ],
      say: bi("Сложите воздушного змея пополам горой вдоль длинной диагонали, то есть отогните одну половину назад, чтобы цветные клапаны остались снаружи.", "Mountain-fold the kite in half along its long diagonal, that is, fold one half back, so that the coloured flaps stay outside."),
      check: bi("Получился узкий треугольник с острым углом слева, а цветные клапаны видны с обеих сторон.", "You have a narrow triangle with the sharp corner on the left, and the coloured flaps show on both sides."),
      mistakes: [
        {
          do: [valley({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' })],
          why: bi("Если сложить змея долиной, то есть одну половину поверх другой, цветные клапаны окажутся внутри, и спинка воробья выйдет белой. Разверните лист и сложите его горой.", "Folded as a valley, the kite hides its coloured flaps inside and the sparrow's back comes out white. Unfold it and fold it as a mountain."),
        },
      ],
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.33), P.on(L.through(P.corner('tr'), P.on(L.through(P.corner('br'), P.corner('tr')), Math.SQRT2 - 1)), 0.514059)), moving: P.corner('tr') }),
      ],
      say: bi("Вогните правый угол внутрь обратной складкой, чтобы он встал почти вертикально. Из этого угла получится голова.", "Inside-reverse fold the right corner so it stands almost upright. This corner becomes the head."),
      check: bi("Над правым концом спинки поднимается короткий острый угол, зажатый между двумя слоями тела.", "A short sharp point rises above the right end of the back, held between the two layers of the body."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.12), P.on(L.through(P.corner('tr'), P.on(L.through(P.corner('br'), P.corner('tr')), Math.SQRT2 - 1)), 0.785104)), moving: P.corner('tr') }),
      ],
      say: bi("Вогните кончик головы внутрь обратной складкой, чтобы он смотрел вперёд. Так получится клюв.", "Inside-reverse fold the tip of the head so it points forward. This makes the beak."),
      check: bi("Клюв направлен вправо, а голова стала короче и округлее.", "The beak points to the right, and the head is now shorter and rounder."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.35), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), Math.SQRT2 - 1)), 0.231508)), moving: P.corner('bl') }),
      ],
      say: bi("Вогните левый острый угол внутрь обратной складкой, чтобы хвост поднялся вверх под углом.", "Inside-reverse fold the sharp left corner so the tail rises at an angle."),
      check: bi("Хвост торчит вверх и назад, а линия сгиба проходит поперёк тела у его левого конца. Воробей готов.", "The tail sticks up and back, and the crease runs across the body near its left end. The sparrow is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.30686, -0.14309], [0.23151, 0.09589], [0.35, 0.35], [0.70711, 0.70711], [0.73824, 0.67597], [1, 0.69887], [1.02587, 0.55216], [1, 0.5401], [1, 0.41421], [0.33139, 0.13727]], tol: 0.01 },
  },
};

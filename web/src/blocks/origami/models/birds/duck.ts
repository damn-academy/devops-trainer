// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const duck: ModelDef = {
  id: 'origami.model.duck',
  title: bi("Утка", "Duck"),
  blurb: bi("Утка плывёт по воде, у неё прямая шея, плоский клюв и короткий хвост.", "A duck on the water: a straight neck, a flat bill and a short tail."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "water", "simple"], occasions: ["children"],
    sheets: 1, bases: ["origami.base.kite"], techniques: ["origami.mountain", "origami.inside-reverse", "origami.outside-reverse"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.green', back: 'paper.white', kinds: ["kami"] },
  difficulty: 1,
  minutes: 8,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей». Змея складывают пополам, а шею, голову и хвост делают обратными складками на его концах. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В базе 331 модель со словом «duck» в названии, из них 23 традиционные.", "Designed for the course and folded from the kite base. The kite is folded in half, and the neck, the head and the tail are reverse folds at its ends. Before publication the model was checked against Gilad Aharoni's origami database (giladorigami.com). The database lists 331 models with \"duck\" in the title, 23 of them traditional."),
  steps: [
    use('origami.base.kite'),
    {
      do: [
        mountain({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' }),
      ],
      say: bi("Сложите воздушного змея пополам горой вдоль длинной диагонали, то есть отогните одну половину назад, чтобы цветные клапаны остались снаружи.", "Mountain-fold the kite in half along its long diagonal, that is, fold one half back, so that the coloured flaps stay outside."),
      check: bi("Получился узкий треугольник, а цветные клапаны видны с обеих сторон.", "You have a narrow triangle, and the coloured flaps show on both sides."),
      mistakes: [
        {
          do: [valley({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' })],
          why: bi("Если сложить змея долиной, то есть одну половину поверх другой, цветные клапаны окажутся внутри, и спинка птицы выйдет белой. Разверните лист и сложите его горой.", "If the kite is valley-folded, one half over the top of the other, the coloured flaps end up inside and the bird's back comes out white. Unfold it and fold it as a mountain."),
        },
      ],
    },
    {
      do: [
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.38), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('tl'), P.corner('tr')), 0.414214)), 0.389546)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните острый правый угол наружной обратной складкой, чтобы он встал вертикально. Так получится шея.", "Outside-reverse fold the sharp right corner so it stands upright. This makes the neck."),
      check: bi("Шея стоит вертикально у правого конца тела и обёрнута снаружи двумя слоями.", "The neck stands upright at the right end of the body, wrapped outside by two layers."),
    },
    {
      do: [
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.14), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.143517)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните верхушку шеи наружной обратной складкой, чтобы она смотрела вперёд. Так получатся голова и плоский клюв.", "Outside-reverse fold the top of the neck so it points forward. This makes the head and the flat bill."),
      check: bi("Голова смотрит вправо, а клюв лежит горизонтально.", "The head faces right, and the bill lies horizontally."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.2), P.on(L.through(P.on(L.through(P.corner('tl'), P.corner('tr')), 0.414214), P.corner('tr')), 0.855698)), moving: P.corner('tr') }),
      ],
      say: bi("Вогните левый угол внутрь обратной складкой, чтобы короткий хвост приподнялся.", "Inside-reverse fold the left corner so the short tail lifts a little."),
      check: bi("Хвост приподнят над водой, а дно тела осталось прямым. Утка готова.", "The tail lifts above the water, and the bottom of the body stays straight. The duck is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.5796, 0.10143], [0.38955, 0.16136], [0.38, 0.38], [0.8, 0.8], [1, 0.91547], [1.07321, 0.8732], [1, 0.85359], [1, 0.41421], [0.55761, 0.23097], [0.64, 0.16183], [0.64352, 0.08128], [0.5, 0.02183]], tol: 0.01 },
  },
};

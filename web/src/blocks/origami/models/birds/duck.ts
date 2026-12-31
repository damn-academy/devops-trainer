// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const duck: ModelDef = {
  id: 'origami.model.duck',
  title: bi("Утка", "Duck"),
  blurb: bi("Утка на воде: прямая шея, плоский клюв и короткий хвост.", "A duck on the water: a straight neck, a flat bill and a short tail."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "water", "simple"], occasions: ["children"],
    sheets: 1, bases: ["origami.base.kite"], techniques: ["origami.mountain", "origami.inside-reverse", "origami.outside-reverse"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.green', back: 'paper.white', kinds: ["kami"] },
  difficulty: 1,
  minutes: 8,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей»: шея, голова и хвост получаются обратными складками у концов сложенного пополам змея. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 331 модель со словом «duck» в названии, из них 23 традиционные. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the kite base: the neck, the head and the tail come from reverse folds at the ends of the kite folded in half. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 331 models with \"duck\" in the title, 23 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
  steps: [
    use('origami.base.kite'),
    {
      do: [
        mountain({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' }),
      ],
      say: bi("Сложите воздушного змея пополам горой вдоль длинной диагонали, чтобы цветные клапаны остались снаружи.", "Mountain-fold the kite in half along its long diagonal so the coloured flaps stay outside."),
      check: bi("Получился узкий треугольник, а цветные клапаны видны с обеих сторон.", "You have a narrow triangle, and the coloured flaps show on both sides."),
      mistakes: [
        {
          do: [valley({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' })],
          why: bi("Сложенный долиной змей прячет цветные клапаны внутрь, и спинка выйдет белой. Разверните лист и сложите его горой.", "Folded as a valley, the kite hides its coloured flaps inside and the back comes out white. Unfold it and fold it as a mountain."),
        },
      ],
    },
    {
      do: [
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.38), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('tl'), P.corner('tr')), 0.414214)), 0.389546)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните острый правый угол наружу обратной складкой, чтобы он встал вертикально: это шея.", "Outside-reverse fold the sharp right corner so it stands upright: this is the neck."),
      check: bi("Шея стоит вертикально у правого конца тела и обёрнута снаружи двумя слоями.", "The neck stands upright at the right end of the body, wrapped outside by two layers."),
    },
    {
      do: [
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.14), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.143517)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните верхушку шеи наружу обратной складкой, чтобы она смотрела вперёд: получились голова и плоский клюв.", "Outside-reverse fold the top of the neck so it points forward: this makes the head and the flat bill."),
      check: bi("Голова смотрит вправо, клюв лежит горизонтально.", "The head faces right, and the bill lies horizontally."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.2), P.on(L.through(P.on(L.through(P.corner('tl'), P.corner('tr')), 0.414214), P.corner('tr')), 0.855698)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните левый угол внутрь обратной складкой, чтобы короткий хвост приподнялся.", "Inside-reverse fold the left corner so the short tail lifts a little."),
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

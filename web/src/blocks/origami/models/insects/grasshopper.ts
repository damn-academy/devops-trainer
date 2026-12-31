// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const grasshopper: ModelDef = {
  id: 'origami.model.grasshopper',
  title: bi("Кузнечик", "Grasshopper"),
  blurb: bi("Кузнечик с опущенной головой и задними ногами, сложенными для прыжка.", "A grasshopper with its head down and its hind legs folded for a jump."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'insects', tags: ["insect", "summer"], occasions: [],
    sheets: 1, bases: ["origami.base.kite"], techniques: ["origami.mountain", "origami.inside-reverse", "origami.outside-reverse"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.green', back: 'paper.white', kinds: ["kami"] },
  difficulty: 2,
  minutes: 8,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей»: задние ноги и голова получаются двумя обратными складками у концов сложенного пополам змея. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 110 моделей со словом «grasshopper» в названии, из них 8 традиционных. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the kite base: the hind legs and the head come from two reverse folds at the ends of the kite folded in half. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 110 models with \"grasshopper\" in the title, 8 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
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
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.6), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.396872)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните острый правый угол внутрь обратной складкой, чтобы он поднялся вверх: это сложенные задние ноги.", "Inside-reverse fold the sharp right corner so it rises up: these are the folded hind legs."),
      check: bi("Правый конец поднят вверх и вправо.", "The right end points up and to the right."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.15), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('tl'), P.corner('tr')), 0.414214)), 0.755286)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните левый угол внутрь обратной складкой, чтобы он опустился вниз: это голова.", "Inside-reverse fold the left corner so it points down: this is the head."),
      check: bi("Голова опущена вниз и влево. Кузнечик готов.", "The head points down and to the left. The grasshopper is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.39687, 0.16439], [0.59718, 0.59395], [0.76035, 1.04226], [0.85, 0.85], [0.80716, 0.60705], [1, 0.41421], [0.56809, 0.23531], [0.52605, -0.2453]], tol: 0.01 },
  },
};

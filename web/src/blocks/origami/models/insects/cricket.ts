// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const cricket: ModelDef = {
  id: 'origami.model.cricket',
  title: bi("Сверчок", "Cricket"),
  blurb: bi("Сверчок с поднятой головой и опущенным кончиком брюшка.", "A cricket with its head raised and the tip of its abdomen lowered."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'insects', tags: ["insect", "night"], occasions: [],
    sheets: 1, bases: ["origami.base.kite"], techniques: ["origami.mountain", "origami.inside-reverse", "origami.outside-reverse"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.brown', back: 'paper.white', kinds: ["kami"] },
  difficulty: 2,
  minutes: 8,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей»: голова и кончик брюшка получаются двумя обратными складками у концов сложенного пополам змея. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 26 моделей со словом «cricket» в названии, из них 1 традиционная. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the kite base: the head and the tip of the abdomen come from two reverse folds at the ends of the kite folded in half. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 26 models with \"cricket\" in the title, 1 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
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
        outsideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.18), P.on(L.through(P.on(L.through(P.corner('tl'), P.corner('tr')), 0.414214), P.corner('tr')), 0.775056)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните левый угол наружу обратной складкой, чтобы он поднялся вверх и влево: это голова.", "Outside-reverse fold the left corner so it rises up and to the left: this is the head."),
      check: bi("Голова поднята над левым концом тела.", "The head is raised above the left end of the body."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.75), P.on(L.through(P.corner('bl'), P.corner('tr')), 0.835868)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните острый правый угол внутрь обратной складкой, чтобы он опустился вниз.", "Inside-reverse fold the sharp right corner so it points down."),
      check: bi("Кончик брюшка опущен вниз и вправо. Сверчок готов.", "The tip of the abdomen points down and to the right. The cricket is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.84168, 0.81419], [0.75, 0.75], [-0.21129, 0.30175], [0.51997, 1.09977], [0.94661, 0.94448], [0.86855, 0.83301], [1, 0.86823], [1.06588, 0.75412]], tol: 0.01 },
  },
};

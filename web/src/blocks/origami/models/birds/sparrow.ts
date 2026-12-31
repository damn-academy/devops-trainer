// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const sparrow: ModelDef = {
  id: 'origami.model.sparrow',
  title: bi("Воробей", "Sparrow"),
  blurb: bi("Маленькая птица из воздушного змея: три обратные складки дают голову, клюв и задорно поднятый хвост.", "A small bird from the kite base: three reverse folds make the head, the beak and a cocky raised tail."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "small", "simple"], occasions: ["children"],
    sheets: 1, bases: ["origami.base.kite"], techniques: ["origami.mountain", "origami.outside-reverse", "origami.inside-reverse"],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.brown', back: 'paper.cream', kinds: ["kami"] },
  difficulty: 1,
  minutes: 6,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей»: голова, клюв и хвост получаются тремя обратными складками у концов сложенного пополам змея. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 105 моделей со словом «sparrow» в названии, из них 3 традиционные. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the kite base: the head, the beak and the tail come from three reverse folds at the ends of the kite folded in half. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 105 models with \"sparrow\" in the title, 3 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
  steps: [
    use('origami.base.kite'),
    {
      do: [
        mountain({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' }),
      ],
      say: bi("Сложите воздушного змея пополам горой вдоль длинной диагонали, чтобы цветные клапаны остались снаружи.", "Mountain-fold the kite in half along its long diagonal so the coloured flaps stay outside."),
      check: bi("Получился узкий треугольник с острым углом слева, а цветные клапаны видны с обеих сторон.", "You have a narrow triangle with the sharp corner on the left, and the coloured flaps show on both sides."),
      mistakes: [
        {
          do: [valley({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' })],
          why: bi("Сложенный долиной змей прячет цветные клапаны внутрь, и спинка воробья выйдет белой. Разверните лист и сложите его горой.", "Folded as a valley, the kite hides its coloured flaps inside and the sparrow's back comes out white. Unfold it and fold it as a mountain."),
        },
      ],
    },
    {
      do: [
        outsideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.33), P.on(L.through(P.corner('tr'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.514059)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните правый угол наружу обратной складкой, чтобы он встал почти вертикально: из него выйдет голова.", "Outside-reverse fold the right corner so it stands almost upright: it will become the head."),
      check: bi("Над правым концом спинки поднимается короткий острый угол, обёрнутый снаружи двумя слоями.", "A short sharp point rises above the right end of the back, wrapped outside by two layers."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.12), P.on(L.through(P.corner('tr'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.785104)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните кончик головы внутрь обратной складкой, чтобы он смотрел вперёд: это клюв.", "Inside-reverse fold the tip of the head so it points forward: this is the beak."),
      check: bi("Клюв направлен вправо, а голова стала короче и округлее.", "The beak points to the right, and the head is now shorter and rounder."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.35), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.231508)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните левый острый угол внутрь обратной складкой, чтобы хвост поднялся вверх под углом.", "Inside-reverse fold the sharp left corner so the tail rises at an angle."),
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

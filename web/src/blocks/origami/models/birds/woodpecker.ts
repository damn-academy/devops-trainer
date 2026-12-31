// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const woodpecker: ModelDef = {
  id: 'origami.model.woodpecker',
  title: bi("Дятел", "Woodpecker"),
  blurb: bi("Дятел с длинным прямым клювом и хвостом, на который он опирается о ствол.", "A woodpecker with a long straight beak and the tail it props against the trunk."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "forest"], occasions: [],
    sheets: 1, bases: ["origami.base.kite"], techniques: ["origami.mountain", "origami.inside-reverse", "origami.outside-reverse"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.red', kinds: ["kami"] },
  difficulty: 2,
  minutes: 10,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей»: шея, голова и хвост получаются обратными складками у концов сложенного пополам змея. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 54 модели со словом «woodpecker» в названии, традиционных среди них нет. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the kite base: the neck, the head and the tail come from reverse folds at the ends of the kite folded in half. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 54 models with \"woodpecker\" in the title, none of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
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
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.42), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('tl'), P.corner('tr')), 0.414214)), 0.3732)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните острый правый угол наружу обратной складкой, чтобы он поднялся вверх и вперёд: это шея.", "Outside-reverse fold the sharp right corner so it rises up and forward: this is the neck."),
      check: bi("Шея смотрит вправо и вверх.", "The neck points up and to the right."),
    },
    {
      do: [
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.22), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.550914)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните верхнюю часть шеи наружу обратной складкой, чтобы она смотрела прямо вперёд: это голова и длинный клюв.", "Outside-reverse fold the upper part of the neck so it points straight forward: this is the head and the long beak."),
      check: bi("Длинный клюв направлен вправо горизонтально.", "The long beak points horizontally to the right."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.17), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('tl'), P.corner('tr')), 0.414214)), 0.549006)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните левый угол внутрь обратной складкой, чтобы хвост опустился вниз и назад.", "Inside-reverse fold the left corner so the tail drops down and back."),
      check: bi("Хвост смотрит влево и вниз: на него дятел опирается, когда долбит кору.", "The tail points down and to the left: the woodpecker leans on it while it drills the bark."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.45526, 0.07939], [0.3732, 0.15458], [0.42, 0.42], [0.47191, 0.47191], [0.40222, 0.69296], [0.85095, 1.0695], [0.83, 0.83], [0.75184, 0.66238], [1, 0.41421], [0.51615, 0.2138], [0.53953, 0.16366], [0.51502, 0.02463], [0.31954, -0.05634]], tol: 0.01 },
  },
};

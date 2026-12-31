// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, use } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const chick: ModelDef = {
  id: 'origami.model.chick',
  title: bi("Цыплёнок", "Chick"),
  blurb: bi("Пухлый цыплёнок из «водяной бомбочки»: голова с клювиком и короткий хвост.", "A plump chick from the waterbomb base: a head with a tiny beak and a short tail."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "simple", "farm"], occasions: ["children"],
    sheets: 1, bases: ["origami.base.waterbomb"], techniques: ["origami.mountain", "origami.outside-reverse", "origami.inside-reverse"],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.yellow', back: 'paper.white', kinds: ["kami"] },
  difficulty: 1,
  minutes: 6,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «водяная бомбочка»: голова и хвост получаются двумя обратными складками у концов сложенного пополам треугольника. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 180 моделей со словом «chick» в названии, из них 3 традиционные. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the waterbomb base: the head and the tail come from two reverse folds at the ends of the triangle folded in half. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 180 models with \"chick\" in the title, 3 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
  steps: [
    use('origami.base.waterbomb'),
    {
      do: [
        mountain({ line: O1(P.center(), P.mid('bottom')), moving: P.corner('bl'), layers: 'all' }),
      ],
      say: bi("Сложите «водяную бомбочку» пополам горой по вертикальной средней линии, левую половину назад.", "Mountain-fold the waterbomb base in half along its vertical centre line, the left half going behind."),
      check: bi("Получился прямоугольный треугольник: прямой угол внизу слева, острый угол со всеми углами листа справа.", "You have a right triangle: the right angle at the bottom left, and the sharp corner with all the corners of the sheet on the right."),
    },
    {
      do: [
        outsideReverse({ line: O1(P.on(L.through(P.center(), P.mid('bottom')), 0.45), P.on(L.through(P.center(), P.corner('tr')), 0.138631)), moving: P.center() }),
      ],
      say: bi("Выверните верхний угол наружу обратной складкой, чтобы он наклонился вправо: это голова с клювом.", "Outside-reverse fold the top corner so it tilts to the right: this is the head with the beak."),
      check: bi("Голова обёрнута снаружи двумя слоями, а клюв смотрит вправо.", "The head is wrapped outside by two layers, and the beak points to the right."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.mid('bottom'), P.corner('br')), 0.7), P.on(L.through(P.center(), P.corner('tr')), 0.890192)), moving: P.corner('br') }),
      ],
      say: bi("Выверните правый острый угол внутрь обратной складкой, чтобы получился короткий поднятый хвост.", "Inside-reverse fold the sharp right corner to make a short raised tail."),
      check: bi("Хвост приподнят вверх справа. Цыплёнок готов.", "The tail lifts up on the right. The chick is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.5, 0.275], [0.56932, 0.43068], [0.66721, 0.42555], [0.6184, 0.3816], [0.9049, 0.0951], [0.925, 0.1299], [0.9451, 0.0549], [1, -0], [0.5, -0]], tol: 0.01 },
  },
};
